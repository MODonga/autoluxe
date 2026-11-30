<?php
namespace App\Services;

use App\Models\Car;
use App\Support\Money;

class PricingService
{
    /** @return array{price_cents:int,tax_cents:int,fees_cents:int,total_cents:int,deposit_cents:int} */
    public function quote(Car $car): array
    {
        $price = (int) $car->price_cents;
        $tax = Money::percent($price, (int) config('shop.tax_bps'));
        $fees = (int) config('shop.documentation_fee_cents');
        $total = $price + $tax + $fees;
        $deposit = min($total, max((int) config('shop.min_deposit_cents'), Money::percent($total, (int) config('shop.deposit_bps'))));

        return [
            'price_cents' => $price,
            'tax_cents' => $tax,
            'fees_cents' => $fees,
            'total_cents' => $total,
            'deposit_cents' => $deposit,
        ];
    }

    /** Standard amortised monthly payment, integer cents. APR in basis points. */
    public function monthlyPayment(int $principalCents, int $aprBps, int $months): int
    {
        if ($months < 1 || $principalCents <= 0) {
            return 0;
        }
        if ($aprBps === 0) {
            return intdiv($principalCents + $months - 1, $months);
        }
        $r = $aprBps / 10000 / 12;
        $payment = $principalCents * $r / (1 - (1 + $r) ** -$months);

        return (int) round($payment);
    }
}
