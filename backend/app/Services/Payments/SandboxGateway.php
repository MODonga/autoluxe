<?php
namespace App\Services\Payments;

/**
 * Sandbox gateway: behaves like a payment provider's test mode.
 * In production, swap for a Stripe/Adyen implementation of PaymentGateway
 * that receives a provider token (PCI: raw card numbers must never reach your server).
 */
class SandboxGateway implements PaymentGateway
{
    /** @param array<string, string> $card */
    public function charge(int $amountCents, string $currency, array $card, string $reference): ChargeResult
    {
        $number = preg_replace('/\D/', '', (string) ($card['number'] ?? ''));
        $last4 = substr($number, -4);
        $brand = match (true) {
            str_starts_with($number, '4') => 'visa',
            str_starts_with($number, '5') => 'mastercard',
            str_starts_with($number, '3') => 'amex',
            default => 'card',
        };

        if (! $this->luhn($number)) {
            return new ChargeResult(false, $brand, $last4, 'Invalid card number.');
        }

        return match ($number) {
            '4000000000000002' => new ChargeResult(false, $brand, $last4, 'Your card was declined.'),
            '4000000000009995' => new ChargeResult(false, $brand, $last4, 'Insufficient funds.'),
            default => new ChargeResult(true, $brand, $last4),
        };
    }

    private function luhn(string $n): bool
    {
        if (strlen($n) < 13 || strlen($n) > 19) {
            return false;
        }
        $sum = 0;
        $alt = false;
        for ($i = strlen($n) - 1; $i >= 0; $i--) {
            $d = (int) $n[$i];
            if ($alt) {
                $d *= 2;
                if ($d > 9) {
                    $d -= 9;
                }
            }
            $sum += $d;
            $alt = ! $alt;
        }

        return $sum % 10 === 0;
    }
}
