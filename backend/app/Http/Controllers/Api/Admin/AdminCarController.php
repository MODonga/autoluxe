<?php
namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CarRequest;
use App\Http\Resources\CarResource;
use App\Models\Car;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class AdminCarController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return CarResource::collection(
            Car::with('brand')->withTrashed()->filter($request->only(['q', 'status', 'body_type']))->latest('id')->paginate(25)
        );
    }

    public function store(CarRequest $request, AuditLogger $audit): CarResource
    {
        $car = Car::create($this->payload($request) + ['slug' => $this->slug($request)]);
        $car->refresh(); // load DB defaults (status etc.) that were not in the insert
        Cache::forget('facets.v2');
        $audit->log('car.created', $car);

        return new CarResource($car->load('brand'));
    }

    public function update(CarRequest $request, Car $car, AuditLogger $audit): CarResource
    {
        $before = $car->price_cents;
        $car->update($this->payload($request));
        Cache::forget('facets.v2');
        $audit->log('car.updated', $car, $before !== $car->price_cents ? ['price_from' => $before, 'price_to' => $car->price_cents] : []);

        return new CarResource($car->load('brand'));
    }

    public function destroy(Car $car, AuditLogger $audit): Response
    {
        // Soft delete: orders keep referencing the car for history and accounting.
        abort_if($car->status->value === 'reserved', 409, 'This car has an active order.');
        $car->delete();
        Cache::forget('facets.v2');
        $audit->log('car.deleted', $car);

        return response()->noContent();
    }

    /** @return array<string, mixed> */
    private function payload(CarRequest $request): array
    {
        $d = $request->validated();
        if (isset($d['price'])) {
            $d['price_cents'] = (int) round($d['price'] * 100);
        }
        if (array_key_exists('published', $d)) {
            $d['published_at'] = $d['published'] ? now() : null;
        }
        unset($d['price'], $d['published']);

        return $d;
    }

    private function slug(CarRequest $request): string
    {
        $base = Str::slug($request->year.' '.$request->model.' '.$request->input('trim', ''));

        return $base.'-'.Str::lower(Str::random(5));
    }
}
