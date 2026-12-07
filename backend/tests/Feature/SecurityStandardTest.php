<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/**
 * One test per item of docs/SECURITY-STANDARD.md that needed a code change.
 * Each test fails on the code as it was before the audit, so it is the proof of the fix.
 */
class SecurityStandardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // The array cache store lives for the whole PHP process, so limiter counters would
        // otherwise carry over from one test to the next.
        RateLimiter::clear('api:127.0.0.1');
    }

    /** SEC-04 / HDR-06: an API error never carries the exception class, a path or a trace. */
    public function test_api_errors_leak_no_internals_even_with_debug_on(): void
    {
        config(['app.debug' => true]);

        $notFound = $this->getJson('/api/v1/does-not-exist');
        $notFound->assertStatus(404);
        $this->assertSame(['message', 'code'], array_keys($notFound->json()));
        $this->assertSame('Not found.', $notFound->json('message'));

        $body = $notFound->getContent();
        foreach (['exception', 'trace', 'vendor/', 'NotFoundHttpException', base_path()] as $needle) {
            $this->assertStringNotContainsStringIgnoringCase($needle, $body, "404 body leaked: {$needle}");
        }

        // A 405 goes through the same renderer and keeps the same shape.
        $this->putJson('/api/v1/cars')->assertStatus(405)->assertJsonStructure(['message', 'code']);
    }

    /** INPUT-07: an oversized body is refused with 413 before anything parses it. */
    public function test_an_oversized_body_is_rejected_with_413(): void
    {
        $max = (int) config('shop.max_request_bytes');

        $res = $this->withServerVariables(['CONTENT_LENGTH' => (string) ($max + 1)])
            ->postJson('/api/v1/inquiries', ['name' => 'A', 'email' => 'a@b.test', 'message' => 'Is this car still available?']);

        $res->assertStatus(413)->assertJson(['code' => 'payload_too_large']);

        // A body under the limit is unaffected (the server variable above is sticky in tests).
        $this->withServerVariables(['CONTENT_LENGTH' => '0']);
        $this->postJson('/api/v1/inquiries', ['name' => 'A', 'email' => 'a@b.test', 'message' => 'Is this car still available?'])
            ->assertStatus(201);
    }

    /** AUTH-02: a botnet rotating IPs still cannot spray one account. */
    public function test_login_is_rate_limited_per_account_across_ips(): void
    {
        User::factory()->create(['email' => 'victim@autoluxe.test']);

        for ($i = 1; $i <= 25; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.1.0.{$i}"])
                ->postJson('/api/v1/auth/login', ['email' => 'victim@autoluxe.test', 'password' => 'wrong'])
                ->assertStatus(422);
        }

        // 26th attempt from yet another IP: the account counter, not the IP counter, stops it.
        $this->withServerVariables(['REMOTE_ADDR' => '10.1.0.200'])
            ->postJson('/api/v1/auth/login', ['email' => 'victim@autoluxe.test', 'password' => 'wrong'])
            ->assertStatus(429);
    }

    /** API-01: the public catalog is behind the shared API budget. */
    public function test_public_api_routes_are_rate_limited(): void
    {
        $limit = 300;
        RateLimiter::clear('api:127.0.0.1');

        $sawLimit = false;
        for ($i = 0; $i <= $limit + 2; $i++) {
            $res = $this->getJson('/api/v1/cars?per_page=1');
            if ($res->status() === 429) {
                $sawLimit = true;
                $this->assertNotSame('', (string) $res->headers->get('retry-after'), '429 without Retry-After');
                break;
            }
            $this->assertSame(200, $res->status());
        }

        $this->assertTrue($sawLimit, 'the public catalog answered every request: no rate limit applied');
    }

    /** AUTH-05: a token dies at its configured age instead of living forever. */
    public function test_bearer_tokens_expire(): void
    {
        $this->assertGreaterThan(0, (int) config('sanctum.expiration'), 'sanctum.expiration is unbounded');

        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/auth/me')->assertOk();

        $this->travel(8)->days();
        // The guard caches the resolved user for the process; a real request starts clean.
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    /** AUTH-08: the seeder ships no account with a known password outside local/testing. */
    public function test_demo_accounts_are_not_seeded_in_production(): void
    {
        $this->app['env'] = 'production';

        (new DatabaseSeeder())->run();

        $this->assertSame(0, User::where('email', 'admin@autoluxe.test')->count());
        $this->assertSame(0, User::where('email', 'customer@autoluxe.test')->count());
    }

    /** LOG-01: a failed sign-in is logged with actor, route and IP, and without the email. */
    public function test_failed_login_is_logged_without_personal_data(): void
    {
        User::factory()->create(['email' => 'someone@autoluxe.test']);
        Log::spy();

        $this->postJson('/api/v1/auth/login', ['email' => 'someone@autoluxe.test', 'password' => 'wrong'])
            ->assertStatus(422);

        Log::shouldHaveReceived('warning')->withArgs(function (string $message, array $context) {
            return $message === 'auth.login.failed'
                && isset($context['ip'], $context['route'], $context['email_sha256'])
                && ! isset($context['email'])
                && ! str_contains(json_encode($context) ?: '', 'someone@autoluxe.test');
        })->once();
    }

    /** LOG-01: an authorization denial leaves a searchable line as well as the 403. */
    public function test_admin_denial_is_logged(): void
    {
        $customer = User::factory()->create();
        Log::spy();

        $this->actingAs($customer, 'sanctum')->getJson('/api/v1/admin/dashboard')->assertStatus(403);

        Log::shouldHaveReceived('warning')->withArgs(function (string $message, array $context) use ($customer) {
            return $message === 'authz.denied' && ($context['user_id'] ?? null) === $customer->id;
        })->once();
    }
}
