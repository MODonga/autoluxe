<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private array $good = ['name' => 'Jane', 'email' => 'Jane@Example.com', 'password' => 'Str0ngPassword', 'password_confirmation' => 'Str0ngPassword'];

    public function test_register_returns_token_and_normalises_email(): void
    {
        $this->postJson('/api/v1/auth/register', $this->good)->assertCreated()->assertJsonPath('user.email', 'jane@example.com')->assertJsonStructure(['token']);
    }

    public function test_weak_password_is_rejected(): void
    {
        $this->postJson('/api/v1/auth/register', ['password' => 'short', 'password_confirmation' => 'short'] + $this->good)->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_cannot_register_as_admin_via_mass_assignment(): void
    {
        $this->postJson('/api/v1/auth/register', $this->good + ['role' => 'admin'])->assertCreated()->assertJsonPath('user.role', 'customer');
    }

    public function test_login_is_throttled_after_five_failures(): void
    {
        $this->postJson('/api/v1/auth/register', $this->good);
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', ['email' => 'jane@example.com', 'password' => 'wrong'])->assertStatus(422);
        }
        $this->postJson('/api/v1/auth/login', ['email' => 'jane@example.com', 'password' => 'Str0ngPassword'])->assertStatus(429);
    }

    public function test_unknown_email_and_wrong_password_give_the_same_error(): void
    {
        $this->postJson('/api/v1/auth/register', $this->good);
        $a = $this->postJson('/api/v1/auth/login', ['email' => 'nobody@example.com', 'password' => 'x'])->json('errors.email.0');
        $b = $this->postJson('/api/v1/auth/login', ['email' => 'jane@example.com', 'password' => 'x'])->json('errors.email.0');
        $this->assertSame($a, $b);
    }

    public function test_admin_routes_forbidden_for_customers_and_guests(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/v1/admin/dashboard')->assertOk();
    }

    public function test_admin_can_create_edit_and_soft_delete_a_car(): void
    {
        $brand = \App\Models\Brand::create(['name' => 'Audi', 'slug' => 'audi']);
        $this->actingAs($this->admin(), 'sanctum');
        $payload = ['brand_id' => $brand->id, 'model' => 'A4', 'year' => 2024, 'body_type' => 'sedan', 'fuel_type' => 'petrol',
            'transmission' => 'automatic', 'condition' => 'new', 'mileage' => 0, 'price' => 45000.5, 'color' => 'Blue',
            'vin' => '1HGCM82633A004352', 'description' => 'x', 'published' => true];
        $r = $this->postJson('/api/v1/admin/cars', $payload)->assertCreated()->assertJsonPath('data.status', 'available')->assertJsonPath('data.price_cents', 4500050);
        $slug = $r->json('data.slug');
        $this->postJson('/api/v1/admin/cars', $payload)->assertStatus(422)->assertJsonValidationErrors('vin'); // duplicate VIN
        $this->postJson('/api/v1/admin/cars', ['price' => -5] + $payload)->assertStatus(422);
        $this->getJson('/api/v1/cars/'.$slug)->assertOk();
        $id = $r->json('data.id');
        $this->putJson("/api/v1/admin/cars/{$id}", ['price' => 40000])->assertOk()->assertJsonPath('data.price_cents', 4000000);
        $this->deleteJson("/api/v1/admin/cars/{$id}")->assertNoContent();
        $this->getJson('/api/v1/cars/'.$slug)->assertNotFound();
    }

    public function test_admin_price_edit_accepts_a_valid_price_and_refuses_the_rest(): void
    {
        $brand = \App\Models\Brand::create(['name' => 'Audi', 'slug' => 'audi']);
        $this->actingAs($this->admin(), 'sanctum');
        $id = $this->postJson('/api/v1/admin/cars', ['brand_id' => $brand->id, 'model' => 'A4', 'year' => 2024, 'body_type' => 'sedan',
            'fuel_type' => 'petrol', 'transmission' => 'automatic', 'condition' => 'new', 'mileage' => 0, 'price' => 45000, 'color' => 'Blue',
            'vin' => '1HGCM82633A004352', 'description' => 'x'])->assertCreated()->json('data.id');

        // Dollars in, integer cents stored: the half dollar survives the round trip.
        $this->putJson("/api/v1/admin/cars/{$id}", ['price' => 21500.5])->assertOk()->assertJsonPath('data.price_cents', 2150050);

        // Below the floor, above the ceiling and not a number are all refused, and the price does not move.
        foreach ([499.99, 5000001, 'free'] as $bad) {
            $this->putJson("/api/v1/admin/cars/{$id}", ['price' => $bad])->assertStatus(422)->assertJsonValidationErrors('price');
        }
        $this->assertSame(2150050, (int) \App\Models\Car::withTrashed()->find($id)->price_cents);
    }

    public function test_customer_cannot_create_cars(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/v1/admin/cars', [])->assertForbidden();
    }
}
