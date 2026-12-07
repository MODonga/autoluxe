<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CreateAdminCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_admin_with_a_hashed_password(): void
    {
        $this->artisan('admin:create', ['email' => 'owner@autoluxe.test', '--password' => 'OwnerPass2026'])
            ->assertSuccessful();

        $user = User::where('email', 'owner@autoluxe.test')->firstOrFail();
        $this->assertSame('admin', $user->role);
        $this->assertTrue(Hash::check('OwnerPass2026', $user->password));
        $this->assertNotSame('OwnerPass2026', $user->password);
    }

    public function test_it_promotes_an_existing_account_instead_of_creating_a_second_one(): void
    {
        $customer = User::factory()->create(['email' => 'promote@autoluxe.test', 'role' => 'customer']);

        $this->artisan('admin:create', ['email' => 'promote@autoluxe.test', '--password' => 'PromotePass2026'])
            ->assertSuccessful();

        $this->assertSame(1, User::where('email', 'promote@autoluxe.test')->count());
        $this->assertSame('admin', $customer->fresh()->role);
    }

    public function test_it_refuses_a_weak_password(): void
    {
        $this->artisan('admin:create', ['email' => 'weak@autoluxe.test', '--password' => 'short'])
            ->assertFailed();

        $this->assertSame(0, User::where('email', 'weak@autoluxe.test')->count());
    }
}
