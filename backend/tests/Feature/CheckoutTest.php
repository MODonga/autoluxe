<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_purchase_flow(): void
    {
        $car = $this->makeCar();
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum');

        $order = $this->postJson('/api/v1/orders', $this->billing($car->id))->assertCreated()
            ->assertJsonPath('data.status', 'pending_payment')->assertJsonPath('data.total_cents', 3259500)->assertJsonPath('data.deposit_cents', 325950);
        $this->assertSame('reserved', $car->fresh()->status->value);

        $n = $order->json('data.number');
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertOk()->assertJsonPath('data.status', 'paid');

        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum')->postJson("/api/v1/admin/orders/{$n}/transition", ['status' => 'completed'])->assertOk();
        $this->assertSame('sold', $car->fresh()->status->value);
    }

    public function test_second_buyer_cannot_take_a_reserved_car(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/v1/orders', $this->billing($car->id))->assertCreated();
        $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/v1/orders', $this->billing($car->id))->assertStatus(409)->assertJsonPath('code', 'car_unavailable');
        $this->assertSame(1, Order::count());
    }

    public function test_idempotency_key_prevents_duplicate_orders(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $h = ['Idempotency-Key' => 'abc12345-key'];
        $a = $this->postJson('/api/v1/orders', $this->billing($car->id), $h)->assertCreated();
        $b = $this->postJson('/api/v1/orders', $this->billing($car->id), $h)->assertOk();
        $this->assertSame($a->json('data.number'), $b->json('data.number'));
        $this->assertSame(1, Order::count());
    }

    public function test_cannot_read_or_pay_someone_elses_order(): void
    {
        $car = $this->makeCar();
        $owner = User::factory()->create();
        $n = $this->actingAs($owner, 'sanctum')->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->getJson("/api/v1/orders/{$n}")->assertForbidden();
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertForbidden();
        $this->postJson("/api/v1/orders/{$n}/cancel")->assertForbidden();
    }

    public function test_declined_card_keeps_order_open_and_records_failed_payment(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');

        $this->postJson("/api/v1/orders/{$n}/pay", $this->card('4000000000000002'))->assertStatus(402)->assertJsonPath('code', 'payment_declined');
        $order = Order::where('number', $n)->first();
        $this->assertSame('pending_payment', $order->status->value);
        $this->assertSame('failed', $order->payments()->first()->status);

        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertOk()->assertJsonPath('data.status', 'paid');
    }

    public function test_double_pay_does_not_charge_twice(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertOk();
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertOk();
        $this->assertSame(1, Order::where('number', $n)->first()->payments()->where('status', 'succeeded')->count());
    }

    public function test_expired_hold_releases_the_car(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        Order::where('number', $n)->update(['expires_at' => now()->subMinute()]);

        $this->artisan('orders:expire')->assertSuccessful();
        $this->assertSame('available', $car->fresh()->status->value);
        $this->assertSame('expired', Order::where('number', $n)->first()->status->value);
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card())->assertStatus(409);
    }

    public function test_price_change_after_order_does_not_alter_the_order(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        $car->update(['price_cents' => 9900000]);
        $this->getJson("/api/v1/orders/{$n}")->assertJsonPath('data.price_cents', 3000000);
    }

    public function test_invalid_card_is_rejected_by_luhn_and_validation(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card('4242424242424241'))->assertStatus(402);
        $this->postJson("/api/v1/orders/{$n}/pay", ['card_number' => '1'])->assertStatus(422);
    }

    public function test_paid_order_cannot_be_cancelled_by_customer(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $n = $this->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        $this->postJson("/api/v1/orders/{$n}/pay", $this->card());
        $this->postJson("/api/v1/orders/{$n}/cancel")->assertStatus(409);
    }

    public function test_invalid_admin_transition_is_blocked(): void
    {
        $car = $this->makeCar();
        $n = $this->actingAs(User::factory()->create(), 'sanctum')->postJson('/api/v1/orders', $this->billing($car->id))->json('data.number');
        $this->actingAs($this->admin(), 'sanctum')->postJson("/api/v1/admin/orders/{$n}/transition", ['status' => 'completed'])->assertStatus(422);
    }

    public function test_test_drive_booking_rejects_double_booking_and_off_hours(): void
    {
        $car = $this->makeCar();
        $this->actingAs(User::factory()->create(), 'sanctum');
        $day = now()->addDays(3);
        while ($day->isSunday()) { $day->addDay(); }
        $slot = $day->copy()->setTimezone(config('app.timezone'))->setTime(11, 0)->toIso8601String();
        $this->postJson('/api/v1/test-drives', ['car_id' => $car->id, 'scheduled_at' => $slot])->assertCreated();
        $this->postJson('/api/v1/test-drives', ['car_id' => $car->id, 'scheduled_at' => $slot])->assertStatus(409);
        $night = $day->copy()->setTimezone(config('app.timezone'))->setTime(22, 0)->toIso8601String();
        $this->postJson('/api/v1/test-drives', ['car_id' => $car->id, 'scheduled_at' => $night])->assertStatus(422);
    }

    public function test_inquiry_honeypot_blocks_bots(): void
    {
        $p = ['name' => 'A', 'email' => 'a@b.co', 'message' => 'Is this car available?'];
        $this->postJson('/api/v1/inquiries', $p)->assertCreated();
        $this->postJson('/api/v1/inquiries', $p + ['website' => 'http://spam'])->assertStatus(422);
    }
}
