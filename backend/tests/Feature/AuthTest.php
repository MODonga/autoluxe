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
}
