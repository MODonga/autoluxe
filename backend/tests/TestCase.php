<?php

namespace Tests;

use App\Enums\BodyType;
use App\Models\Brand;
use App\Models\Car;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Str;

abstract class TestCase extends BaseTestCase
{
    protected function makeCar(array $o = []): Car
    {
        $brand = Brand::firstOrCreate(['slug' => 'toyota'], ['name' => 'Toyota', 'country' => 'Japan']);
        $vin = strtoupper(Str::random(17));
        $vin = preg_replace('/[IOQ]/', 'A', $vin);

        return Car::create($o + [
            'brand_id' => $brand->id, 'slug' => 'car-'.Str::lower(Str::random(8)), 'model' => 'Camry', 'trim' => 'SE',
            'year' => 2024, 'body_type' => BodyType::Sedan, 'fuel_type' => 'hybrid', 'transmission' => 'automatic',
            'condition' => 'used', 'mileage' => 10000, 'price_cents' => 3000000, 'color' => 'White', 'color_hex' => '#ffffff',
            'vin' => $vin, 'status' => 'available', 'description' => 'Test car', 'published_at' => now()->subDay(),
        ]);
    }

    protected function admin(): User
    {
        return User::unguarded(fn () => User::factory()->create(['role' => 'admin']));
    }

    protected function billing(int $carId): array
    {
        return ['car_id' => $carId, 'billing_name' => 'Jane Doe', 'billing_address' => '1 Main St',
            'billing_city' => 'Austin', 'billing_postal' => '73301', 'billing_country' => 'us'];
    }

    protected function card(string $number = '4242424242424242'): array
    {
        return ['card_number' => $number, 'exp_month' => 12, 'exp_year' => now()->year + 2, 'cvc' => '123'];
    }
}
