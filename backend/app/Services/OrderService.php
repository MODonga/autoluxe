<?php
namespace App\Services;

use App\Enums\CarStatus;
use App\Enums\OrderStatus;
use App\Exceptions\BusinessRuleException;
use App\Models\Car;
use App\Models\Order;
use App\Models\OrderEvent;
use App\Models\Payment;
use App\Models\User;
use App\Services\Payments\PaymentGateway;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderService
{
    public function __construct(
        private PricingService $pricing,
        private PaymentGateway $gateway,
        private AuditLogger $audit,
    ) {}

    /**
     * Reserve a car. The car row is locked FOR UPDATE inside a transaction so two
     * buyers can never reserve the same car (the classic double-sell race).
     * Idempotent: the same key from the same user returns the original order.
     */
    /** @param array<string, string> $billing */
    public function place(User $user, int $carId, array $billing, ?string $idempotencyKey): Order
    {
        if ($idempotencyKey) {
            $existing = Order::where('user_id', $user->id)->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        try {
            return DB::transaction(function () use ($user, $carId, $billing, $idempotencyKey) {
                $car = Car::published()->whereKey($carId)->lockForUpdate()->first();
                if (! $car) {
                    throw new BusinessRuleException('This car is not available.', 'car_unavailable', 404);
                }
                if ($car->status !== CarStatus::Available) {
                    throw new BusinessRuleException('Sorry, this car has just been reserved or sold.', 'car_unavailable');
                }

                $quote = $this->pricing->quote($car);
                $order = Order::create($quote + [
                    'number' => $this->makeNumber(),
                    'user_id' => $user->id,
                    'car_id' => $car->id,
                    'status' => OrderStatus::PendingPayment,
                    'currency' => $car->currency,
                    'idempotency_key' => $idempotencyKey,
                    'expires_at' => now()->addMinutes(config('shop.hold_minutes')),
                ] + $billing);

                $car->update(['status' => CarStatus::Reserved]);
                $this->recordEvent($order, null, OrderStatus::PendingPayment, $user->id, 'Order placed');
                $this->audit->log('order.placed', $order, ['car_id' => $car->id]);

                return $order;
            });
        } catch (UniqueConstraintViolationException) {
            // Concurrent duplicate submit with the same idempotency key.
            return Order::where('user_id', $user->id)->where('idempotency_key', $idempotencyKey)->firstOrFail();
        }
    }

    /** Charge the deposit. Locks the order so a double click cannot charge twice. */
    /** @param array<string, string> $card */
    public function pay(Order $order, array $card): Order
    {
        $declined = null;
        $expired = false;
        $result = DB::transaction(function () use ($order, $card, &$declined, &$expired) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($order->status === OrderStatus::Paid) {
                return $order; // idempotent: already paid
            }
            if ($order->status !== OrderStatus::PendingPayment) {
                throw new BusinessRuleException('This order can no longer be paid.', 'order_not_payable');
            }
            if ($order->expires_at && $order->expires_at->isPast()) {
                $this->expire($order);
                $expired = true; // throw AFTER commit, or the rollback would undo the expiry

                return $order;
            }

            $reference = 'pay_'.Str::lower(Str::random(24));
            $result = $this->gateway->charge($order->deposit_cents, $order->currency, $card, $reference);

            Payment::create([
                'order_id' => $order->id,
                'provider' => 'sandbox',
                'reference' => $reference,
                'amount_cents' => $order->deposit_cents,
                'currency' => $order->currency,
                'status' => $result->succeeded ? 'succeeded' : 'failed',
                'card_brand' => $result->brand,
                'card_last4' => $result->last4,
                'failure_reason' => $result->failureReason,
            ]);

            if (! $result->succeeded) {
                // Commit the failed payment record (audit trail), keep the order open for retry.
                $declined = $result->failureReason ?? 'Payment failed.';

                return $order;
            }

            $actor = auth()->id();
            $this->transition($order, OrderStatus::Paid, $actor === null ? null : (int) $actor, 'Deposit paid');
            $order->update(['paid_at' => now(), 'expires_at' => null]);

            return $order;
        });

        if ($expired) {
            throw new BusinessRuleException('Your reservation hold has expired. Please start again.', 'order_expired', 410);
        }
        if ($declined !== null) {
            throw new PaymentDeclined($declined);
        }

        return $result;
    }

    public function cancel(Order $order, ?int $actorId, string $note = 'Cancelled'): Order
    {
        return DB::transaction(function () use ($order, $actorId, $note) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            if ($order->status !== OrderStatus::PendingPayment) {
                throw new BusinessRuleException('Only unpaid orders can be cancelled by the customer. Contact support for refunds.', 'order_not_cancellable');
            }
            $this->transition($order, OrderStatus::Cancelled, $actorId, $note);
            $order->update(['cancelled_at' => now()]);
            $this->releaseCar($order);

            return $order;
        });
    }

    public function expire(Order $order): void
    {
        if ($order->status !== OrderStatus::PendingPayment) {
            return;
        }
        $this->transition($order, OrderStatus::Expired, null, 'Hold expired');
        $this->releaseCar($order);
    }

    /** Admin: complete delivery (car becomes sold) or refund (car back on sale). */
    public function adminTransition(Order $order, OrderStatus $to, int $actorId): Order
    {
        return DB::transaction(function () use ($order, $to, $actorId) {
            $order = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            $this->transition($order, $to, $actorId, 'Updated by admin');
            if ($to === OrderStatus::Completed) {
                Car::whereKey($order->car_id)->update(['status' => CarStatus::Sold]);
            }
            if ($to === OrderStatus::Refunded) {
                $this->releaseCar($order);
            }
            $this->audit->log('order.'.$to->value, $order);

            return $order;
        });
    }

    private function transition(Order $order, OrderStatus $to, ?int $actorId, ?string $note): void
    {
        $from = $order->status;
        if (! $from->canTransitionTo($to)) {
            throw new BusinessRuleException("Cannot change order from {$from->value} to {$to->value}.", 'invalid_transition', 422);
        }
        $order->update(['status' => $to]);
        $this->recordEvent($order, $from, $to, $actorId, $note);
    }

    private function recordEvent(Order $order, ?OrderStatus $from, OrderStatus $to, ?int $actorId, ?string $note): void
    {
        OrderEvent::create([
            'order_id' => $order->id,
            'actor_id' => $actorId,
            'from_status' => $from?->value,
            'to_status' => $to->value,
            'note' => $note,
        ]);
    }

    private function releaseCar(Order $order): void
    {
        Car::withTrashed()->whereKey($order->car_id)->update(['status' => CarStatus::Available]);
    }

    private function makeNumber(): string
    {
        // Not sequential: sequential ids let competitors count your sales (and enable enumeration).
        do {
            $n = 'AL-'.strtoupper(Str::random(8));
        } while (Order::where('number', $n)->exists());

        return $n;
    }
}
