<?php
namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Car */
class CarResource extends JsonResource
{
    /** @return array<int|string, mixed> */
    public function toArray(Request $request): array
    {
        $isDetail = $request->routeIs('cars.show', 'admin.cars.*');

        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'title' => $this->title,
            'brand' => $this->brand->name,
            'brand_slug' => $this->brand->slug,
            'model' => $this->model,
            'trim' => $this->trim,
            'year' => $this->year,
            'body_type' => $this->body_type->value,
            'fuel_type' => $this->fuel_type,
            'transmission' => $this->transmission,
            'drivetrain' => $this->drivetrain,
            'condition' => $this->condition,
            'mileage' => $this->mileage,
            'price_cents' => $this->price_cents,
            'currency' => $this->currency,
            'color' => $this->color,
            'color_hex' => $this->color_hex,
            'horsepower' => $this->horsepower,
            'engine_liters' => $this->engine_liters,
            'range_miles' => $this->range_miles,
            'status' => $this->status->value,
            'featured' => $this->featured,
            'is_favorite' => (bool) ($this->is_favorite ?? false),
            $this->mergeWhen($isDetail, fn () => [
                'description' => $this->description,
                'features' => $this->features ?? [],
                'vin' => $this->vin,
                'views' => $this->views,
                'published_at' => $this->published_at?->toIso8601String(),
            ]),
        ];
    }
}
