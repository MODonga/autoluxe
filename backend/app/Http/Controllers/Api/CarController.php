<?php
namespace App\Http\Controllers\Api;

use App\Enums\BodyType;
use App\Http\Controllers\Controller;
use App\Http\Resources\CarResource;
use App\Models\Brand;
use App\Models\Car;
use App\Models\User;
use App\Services\PricingService;
use Illuminate\Support\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class CarController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $f = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
            'brand' => ['nullable', 'string', 'max:80'],
            'body_type' => ['nullable', 'string', 'in:'.implode(',', array_column(BodyType::cases(), 'value'))],
            'fuel_type' => ['nullable', 'in:petrol,diesel,hybrid,electric'],
            'transmission' => ['nullable', 'in:automatic,manual'],
            'condition' => ['nullable', 'in:new,used'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'min_year' => ['nullable', 'integer', 'min:1990'],
            'max_year' => ['nullable', 'integer'],
            'max_mileage' => ['nullable', 'integer', 'min:0'],
            'featured' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'in:newest,price_asc,price_desc,year_desc,mileage_asc'],
            'per_page' => ['nullable', 'integer', 'between:1,48'], // cap page size: unbounded per_page = free DoS
        ]);

        $cars = Car::published()
            ->with('brand')
            ->where('status', '!=', 'sold')
            ->filter($f)
            ->sortBy($f['sort'] ?? null)
            ->paginate($f['per_page'] ?? 12)
            ->withQueryString();

        $this->markFavorites($request, $cars->getCollection());

        return CarResource::collection($cars);
    }

    public function show(Request $request, Car $car): CarResource
    {
        abort_unless($car->published_at && $car->published_at->isPast(), 404);
        $car->load('brand');
        // Atomic increment, no read-modify-write race.
        Car::whereKey($car->id)->increment('views');
        $this->markFavorites($request, collect([$car]));

        return new CarResource($car);
    }

    public function related(Car $car): AnonymousResourceCollection
    {
        $related = Car::published()->with('brand')
            ->where('status', 'available')
            ->where('id', '!=', $car->id)
            ->where(fn ($q) => $q->where('body_type', $car->body_type)->orWhere('brand_id', $car->brand_id))
            ->orderByRaw('ABS(CAST(price_cents AS SIGNED) - ?)', [$car->price_cents])
            ->limit(4)->get();

        return CarResource::collection($related);
    }

    /** Facets for filter UI; cached because they are identical for every visitor. */
    public function facets(): JsonResponse
    {
        // Cache plain arrays only: Laravel refuses to unserialize objects from cache by default.
        $data = Cache::remember('facets.v2', 300, function () {
            $base = Car::published()->where('status', '!=', 'sold');

            return [
                'brands' => Brand::whereHas('cars', fn ($q) => $q->published())->orderBy('name')->get(['name', 'slug'])->toArray(),
                'body_types' => (clone $base)->select('body_type', DB::raw('count(*) as count'))->groupBy('body_type')->orderBy('body_type')->get()
                    ->map(fn (Car $r) => ['value' => $r->body_type->value, 'label' => $r->body_type->label(), 'count' => $r->count])->all(),
                'fuel_types' => (clone $base)->select('fuel_type', DB::raw('count(*) as count'))->groupBy('fuel_type')->get()->map(fn (Car $r) => ['fuel_type' => $r->fuel_type, 'count' => $r->count])->all(),
                'price_range' => [
                    'min' => (int) floor((clone $base)->min('price_cents') / 100),
                    'max' => (int) ceil((clone $base)->max('price_cents') / 100),
                ],
            ];
        });

        return response()->json($data);
    }

    public function finance(Request $request, Car $car, PricingService $pricing): JsonResponse
    {
        $v = $request->validate([
            'down_payment' => ['required', 'integer', 'min:0'],
            'months' => ['required', 'integer', 'in:24,36,48,60,72'],
            'apr' => ['required', 'numeric', 'between:0,25'],
        ]);
        $quote = $pricing->quote($car);
        $principal = max(0, $quote['total_cents'] - $v['down_payment'] * 100);
        $monthly = $pricing->monthlyPayment($principal, (int) round($v['apr'] * 100), $v['months']);

        return response()->json([
            'principal_cents' => $principal,
            'monthly_cents' => $monthly,
            'total_interest_cents' => max(0, $monthly * $v['months'] - $principal),
        ]);
    }

    /** @param Collection<int, Car> $cars */
    private function markFavorites(Request $request, Collection $cars): void
    {
        /** @var User|null $user */
        $user = auth('sanctum')->user();
        if (! $user || $cars->isEmpty()) {
            return;
        }
        $ids = DB::table('favorites')->where('user_id', $user->id)->whereIn('car_id', $cars->pluck('id'))->pluck('car_id')->flip();
        $cars->each(fn ($c) => $c->is_favorite = $ids->has($c->id));
    }
}
