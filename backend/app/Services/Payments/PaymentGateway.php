<?php
namespace App\Services\Payments;

interface PaymentGateway
{
    public function charge(int $amountCents, string $currency, array $card, string $reference): ChargeResult;
}
