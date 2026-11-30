<?php

namespace Tests\Feature;

use App\Enums\BodyType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_filters_and_sorting(): void
    {
        $this->makeCar(['price_cents' => 2000000, 'body_type' => BodyType::Suv]);
        $this->makeCar(['price_cents' => 9000000, 'body_type' => BodyType::Coupe]);
        $this->makeCar(['price_cents' => 4000000, 'body_type' => BodyType::Suv]);

        $r = $this->getJson('/api/v1/cars?body_type=suv&sort=price_desc')->assertOk();
        $this->assertSame([4000000, 2000000], array_column($r->json('data'), 'price_cents'));
        $this->getJson('/api/v1/cars?min_price=50000')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_unpublished_and_sold_cars_are_hidden(): void
    {
        $hidden = $this->makeCar(['published_at' => null]);
        $this->makeCar(['status' => 'sold']);
        $this->makeCar();
        $this->getJson('/api/v1/cars')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/cars/'.$hidden->slug)->assertNotFound();
    }

    public function test_invalid_filter_values_and_page_size_are_rejected(): void
    {
        $this->getJson('/api/v1/cars?per_page=100000')->assertStatus(422);
        $this->getJson('/api/v1/cars?body_type=spaceship')->assertStatus(422);
    }

    public function test_search_treats_like_wildcards_literally(): void
    {
        $this->makeCar();
        $this->getJson('/api/v1/cars?q=%25')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_sql_injection_attempt_is_harmless(): void
    {
        $this->makeCar();
        $this->getJson('/api/v1/cars?q='.urlencode("' OR 1=1 --"))->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_finance_calculator_math(): void
    {
        $car = $this->makeCar(['price_cents' => 3000000]);
        $r = $this->getJson("/api/v1/cars/{$car->slug}/finance?down_payment=5000&months=60&apr=0")->assertOk();
        // total = 30000 + 7% tax 2100 + 495 fee = 32595; minus 5000 down = 27595 / 60
        $this->assertSame(2759500, $r->json('principal_cents'));
        $this->assertSame(45992, $r->json('monthly_cents'));
    }

    public function test_view_counter_increments(): void
    {
        $car = $this->makeCar();
        $this->getJson('/api/v1/cars/'.$car->slug)->assertOk();
        $this->assertSame(1, $car->fresh()->views);
    }

    public function test_facets_endpoint_returns_plain_arrays_even_when_served_from_cache(): void
    {
        $this->makeCar();
        $this->getJson('/api/v1/cars/facets')->assertOk();
        $r = $this->getJson('/api/v1/cars/facets')->assertOk(); // second call hits the cache
        $this->assertIsList($r->json('brands'));
        $this->assertIsList($r->json('body_types'));
        $this->assertSame('sedan', $r->json('body_types.0.value'));
    }
}
