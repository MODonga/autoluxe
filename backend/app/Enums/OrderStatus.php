<?php
namespace App\Enums;

/** Order state machine. Every transition must be listed here, nothing else is allowed. */
enum OrderStatus: string
{
    case PendingPayment = 'pending_payment';
    case Paid = 'paid';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
    case Expired = 'expired';
    case Refunded = 'refunded';

    /** @return list<self> */
    public function allowedNext(): array
    {
        return match ($this) {
            self::PendingPayment => [self::Paid, self::Cancelled, self::Expired],
            self::Paid => [self::Completed, self::Refunded],
            self::Completed, self::Cancelled, self::Expired, self::Refunded => [],
        };
    }

    public function canTransitionTo(self $to): bool
    {
        return in_array($to, $this->allowedNext(), true);
    }
}
