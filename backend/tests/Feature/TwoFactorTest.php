<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\TwoFactor\Totp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    private function adminUser(): User
    {
        return User::unguarded(fn () => User::factory()->create([
            'role' => 'admin',
            'email' => 'admin@example.test',
            'password' => 'AdminPass#2026',
        ]));
    }

    /** @return array{0: string, 1: string[]} secret and plain recovery codes */
    private function enrol(User $admin): array
    {
        $totp = new Totp();
        $secret = $admin->startTwoFactorSetup($totp);
        $codes = $admin->confirmTwoFactor($totp, $totp->codeAt($secret, time()));
        $this->assertNotNull($codes, 'enrolment should succeed with a current code');

        return [$secret, $codes];
    }

    private function currentCode(string $secret): string
    {
        return (new Totp())->codeAt($secret, time());
    }

    private function challenge(string $email = 'admin@example.test', string $password = 'AdminPass#2026'): string
    {
        $res = $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => $password]);
        $res->assertOk()->assertJsonPath('two_factor_required', true);
        $this->assertArrayNotHasKey('token', $res->json());

        return $res->json('challenge');
    }

    public function test_an_admin_can_enrol_and_gets_ten_recovery_codes(): void
    {
        $admin = $this->adminUser();

        $setup = $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/2fa/setup')->assertOk();
        $secret = $setup->json('secret');
        $this->assertMatchesRegularExpression('/^[A-Z2-7]{32}$/', $secret);
        $this->assertStringStartsWith('otpauth://totp/', $setup->json('otpauth_uri'));

        $confirm = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/2fa/confirm', ['code' => $this->currentCode($secret)])
            ->assertOk();

        $codes = $confirm->json('recovery_codes');
        $this->assertCount(10, $codes);
        $this->assertMatchesRegularExpression('/^[A-Z2-9]{5}-[A-Z2-9]{5}$/', $codes[0]);

        $admin->refresh();
        $this->assertTrue($admin->hasTwoFactorEnabled());

        // The secret is encrypted at rest, never stored in the clear.
        $raw = DB::table('users')->where('id', $admin->id)->value('two_factor_secret');
        $this->assertNotSame($secret, $raw);
        $this->assertStringNotContainsString($secret, (string) $raw);
    }

    public function test_a_wrong_code_does_not_enable_two_factor(): void
    {
        $admin = $this->adminUser();
        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/2fa/setup')->assertOk();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/2fa/confirm', ['code' => '000000'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('code');

        $this->assertFalse($admin->fresh()->hasTwoFactorEnabled());
    }

    public function test_setup_is_refused_when_two_factor_is_already_on(): void
    {
        $admin = $this->adminUser();
        $this->enrol($admin);

        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/2fa/setup')->assertStatus(409);
    }

    public function test_status_reports_the_state(): void
    {
        $admin = $this->adminUser();

        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/2fa')
            ->assertOk()->assertJsonPath('enabled', false)->assertJsonPath('recovery_codes_left', 0);

        [, $codes] = $this->enrol($admin);

        $this->actingAs($admin->fresh(), 'sanctum')->getJson('/api/v1/admin/2fa')
            ->assertOk()->assertJsonPath('enabled', true)->assertJsonPath('recovery_codes_left', count($codes));
    }

    public function test_login_returns_a_challenge_instead_of_a_token(): void
    {
        $admin = $this->adminUser();
        $this->enrol($admin);

        $this->challenge();
    }

    public function test_a_current_code_completes_the_sign_in(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);
        $challenge = $this->challenge();

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $challenge, 'code' => $this->currentCode($secret)])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'email', 'role', 'two_factor_enabled']])
            ->assertJsonPath('user.two_factor_enabled', true);
    }

    public function test_a_sign_in_code_cannot_be_reused(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);
        $code = $this->currentCode($secret);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'code' => $code])->assertOk();

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'code' => $code])
            ->assertStatus(422)
            ->assertJsonValidationErrors('code');
    }

    public function test_a_recovery_code_signs_in_once(): void
    {
        $admin = $this->adminUser();
        [, $codes] = $this->enrol($admin);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'recovery_code' => $codes[0]])
            ->assertOk()
            ->assertJsonStructure(['token']);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'recovery_code' => $codes[0]])
            ->assertStatus(422);

        // Nine left after one was spent.
        $this->assertSame(9, $admin->fresh()->recoveryCodesLeft());
    }

    public function test_five_wrong_codes_lock_the_attempt(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);
        $challenge = $this->challenge();

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/two-factor', ['challenge' => $challenge, 'code' => '000000'])->assertStatus(422);
        }

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $challenge, 'code' => $this->currentCode($secret)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('code');
    }

    public function test_a_tampered_challenge_is_rejected(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => 'not-a-real-challenge', 'code' => $this->currentCode($secret)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('challenge');
    }

    public function test_an_expired_challenge_is_rejected(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);
        $challenge = $this->challenge();

        $this->travel(6)->minutes();

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $challenge, 'code' => $this->currentCode($secret)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('challenge');
    }

    public function test_disabling_needs_the_password_and_a_code(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/v1/admin/2fa', ['password' => 'AdminPass#2026', 'code' => $this->currentCode($secret)])
            ->assertOk();

        $this->assertFalse($admin->fresh()->hasTwoFactorEnabled());
        // Signing in now only needs the password again.
        $this->postJson('/api/v1/auth/login', ['email' => 'admin@example.test', 'password' => 'AdminPass#2026'])
            ->assertOk()->assertJsonStructure(['token']);
    }

    public function test_the_code_used_to_sign_in_can_also_turn_two_factor_off(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);
        $code = $this->currentCode($secret);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'code' => $code])->assertOk();

        // Same 30-second window, same code: the password plus this code is still enough to switch it off.
        $this->actingAs($admin->fresh(), 'sanctum')
            ->deleteJson('/api/v1/admin/2fa', ['password' => 'AdminPass#2026', 'code' => $code])
            ->assertOk();

        $this->assertFalse($admin->fresh()->hasTwoFactorEnabled());
    }

    public function test_disabling_with_the_wrong_password_is_refused(): void
    {
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/v1/admin/2fa', ['password' => 'wrong-password', 'code' => $this->currentCode($secret)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');

        $this->assertTrue($admin->fresh()->hasTwoFactorEnabled());
    }

    public function test_a_customer_cannot_touch_the_admin_two_factor_endpoints(): void
    {
        $customer = User::factory()->create(['email' => 'shopper@example.test', 'password' => 'ShopperPass#2026']);

        $this->actingAs($customer, 'sanctum')->getJson('/api/v1/admin/2fa')->assertStatus(403);
        $this->actingAs($customer, 'sanctum')->postJson('/api/v1/admin/2fa/setup')->assertStatus(403);
        $this->actingAs($customer, 'sanctum')->deleteJson('/api/v1/admin/2fa', ['password' => 'ShopperPass#2026', 'code' => '123456'])->assertStatus(403);
    }

    public function test_a_customer_is_never_asked_for_a_second_factor(): void
    {
        $customer = User::factory()->create(['email' => 'shopper@example.test', 'password' => 'ShopperPass#2026']);
        $customer->forceFill(['two_factor_secret' => (new Totp())->generateSecret(), 'two_factor_confirmed_at' => now()])->save();

        $this->assertFalse($customer->hasTwoFactorEnabled());

        $this->postJson('/api/v1/auth/login', ['email' => 'shopper@example.test', 'password' => 'ShopperPass#2026'])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }

    public function test_required_mode_blocks_an_admin_who_has_not_enrolled(): void
    {
        config(['shop.require_admin_2fa' => true]);
        $this->adminUser();

        $this->postJson('/api/v1/auth/login', ['email' => 'admin@example.test', 'password' => 'AdminPass#2026'])
            ->assertStatus(403)
            ->assertJsonValidationErrors('email');
    }

    public function test_required_mode_still_lets_an_enrolled_admin_in(): void
    {
        config(['shop.require_admin_2fa' => true]);
        $admin = $this->adminUser();
        [$secret] = $this->enrol($admin);

        $this->postJson('/api/v1/auth/two-factor', ['challenge' => $this->challenge(), 'code' => $this->currentCode($secret)])
            ->assertOk()
            ->assertJsonStructure(['token']);
    }
}
