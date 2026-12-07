<?php
namespace App\Services\Payments;

interface PaymentGateway
{
    /** @param array<string, string> $card */
    public function charge(int $amountCents, string $currency, array $card, string $reference): ChargeResult;
}
