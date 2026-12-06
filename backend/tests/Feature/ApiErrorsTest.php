<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiErrorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_unauthenticated_call_without_an_accept_header_gets_json_401(): void
    {
        // A plain client (curl, a script) sends no Accept header. This must not become a 500
        // or a redirect to a login page: the API only speaks JSON.
        foreach (['/api/v1/orders', '/api/v1/auth/me', '/api/v1/admin/dashboard', '/api/v1/admin/2fa'] as $path) {
            $res = $this->withHeaders(['Accept' => 'text/html'])->get($path);
            $res->assertStatus(401);
            $this->assertStringContainsString('application/json', (string) $res->headers->get('content-type'), $path);
            $this->assertSame('Unauthenticated.', $res->json('message'), $path);
        }
    }

    public function test_an_unknown_api_path_returns_json_404(): void
    {
        $res = $this->withHeaders(['Accept' => 'text/html'])->get('/api/v1/does-not-exist');
        $res->assertStatus(404);
        $this->assertStringContainsString('application/json', (string) $res->headers->get('content-type'));
    }

    public function test_a_customer_hitting_an_admin_route_gets_json_403(): void
    {
        $customer = \App\Models\User::factory()->create();

        $res = $this->actingAs($customer, 'sanctum')->get('/api/v1/admin/2fa');
        $res->assertStatus(403);
        $this->assertStringContainsString('application/json', (string) $res->headers->get('content-type'));
    }
}
