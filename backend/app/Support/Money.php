<?php
namespace App\Support;

/** All money is integer cents. Floats never touch a price. */
final class Money
{
    public static function format(int $cents, string $currency = 'USD'): string
    {
        return '$'.number_format($cents / 100, 2);
    }

    /** Percentage with basis points (700 = 7.00%), rounded half-up, integer math only. */
    public static function percent(int $cents, int $basisPoints): int
    {
        return intdiv($cents * $basisPoints + 5000, 10000);
    }
}
