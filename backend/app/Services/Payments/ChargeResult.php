<?php
namespace App\Services\Payments;

final class ChargeResult
{
    public function __construct(
        public readonly bool $succeeded,
        public readonly ?string $brand = null,
        public readonly ?string $last4 = null,
        public readonly ?string $failureReason = null,
    ) {}
}
