<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CarResource;
use App\Models\Car;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $cars = $request->user()->favorites()->with('car.brand')->latest()->paginate(24);

        return CarResource::collection($cars->through(fn ($f) => tap($f->car, fn ($c) => $c->is_favorite = true)));
    }

    public function toggle(Request $request, Car $car): JsonResponse
    {
        $user = $request->user();
        $deleted = $user->favorites()->where('car_id', $car->id)->delete();
        if (! $deleted) {
            $user->favorites()->firstOrCreate(['car_id' => $car->id]);
        }

        return response()->json(['is_favorite' => ! $deleted]);
    }
}
