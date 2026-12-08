<?php

namespace App\Services\TwoFactor;

use InvalidArgumentException;

/**
 * Time-based one-time passwords (RFC 6238) and HOTP (RFC 4226), implemented here so the
 * project needs no extra dependency. Base32 secret, SHA-1, 6 digits, 30-second step:
 * the defaults every authenticator app (Google Authenticator, Authy, 1Password, Microsoft) accepts.
 */
class Totp
{
    private const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    public function __construct(private int $digits = 6, private int $period = 30) {}

    /** 160-bit secret, the size RFC 4226 recommends for HMAC-SHA1. */
    public function generateSecret(int $bytes = 20): string
    {
        if ($bytes < 1) {
            throw new InvalidArgumentException('Secret length must be at least one byte.');
        }

        return $this->base32Encode(random_bytes($bytes));
    }

    public function base32Encode(string $raw): string
    {
        $bits = '';
        foreach (str_split($raw) as $byte) {
            $bits .= str_pad(decbin(ord($byte)), 8, '0', STR_PAD_LEFT);
        }

        $out = '';
        foreach (str_split($bits, 5) as $chunk) {
            $out .= self::ALPHABET[(int) bindec(str_pad($chunk, 5, '0', STR_PAD_RIGHT))];
        }

        return $out;
    }

    public function base32Decode(string $base32): string
    {
        $clean = strtoupper(preg_replace('/[\s=-]+/', '', $base32) ?? '');
        if ($clean === '') {
            throw new InvalidArgumentException('Empty two-factor secret.');
        }

        $bits = '';
        foreach (str_split($clean) as $char) {
            $index = strpos(self::ALPHABET, $char);
            if ($index === false) {
                throw new InvalidArgumentException('Two-factor secret is not valid base32.');
            }
            $bits .= str_pad(decbin($index), 5, '0', STR_PAD_LEFT);
        }

        $out = '';
        foreach (str_split($bits, 8) as $byte) {
            if (strlen($byte) === 8) {
                $out .= chr((int) bindec($byte));
            }
        }

        return $out;
    }

    public function hotp(string $secret, int $counter): string
    {
        $hash = hash_hmac('sha1', pack('J', $counter), $this->base32Decode($secret), true);
        $offset = ord($hash[19]) & 0x0F;
        $value = ((ord($hash[$offset]) & 0x7F) << 24)
            | ((ord($hash[$offset + 1]) & 0xFF) << 16)
            | ((ord($hash[$offset + 2]) & 0xFF) << 8)
            | (ord($hash[$offset + 3]) & 0xFF);

        return str_pad((string) ($value % (10 ** $this->digits)), $this->digits, '0', STR_PAD_LEFT);
    }

    public function codeAt(string $secret, int $timestamp): string
    {
        return $this->hotp($secret, intdiv($timestamp, $this->period));
    }

    public function currentStep(?int $timestamp = null): int
    {
        return intdiv($timestamp ?? time(), $this->period);
    }

    /**
     * Returns the time step the code belongs to, or null when it does not match.
     * $window allows one step of clock drift in each direction, the usual tolerance.
     */
    public function verify(string $secret, string $code, int $window = 1, ?int $timestamp = null): ?int
    {
        $digitsOnly = preg_replace('/\D/', '', $code) ?? '';
        if (strlen($digitsOnly) !== $this->digits) {
            return null;
        }

        $now = $this->currentStep($timestamp);
        for ($offset = -$window; $offset <= $window; $offset++) {
            $step = $now + $offset;
            if ($step < 0) {
                continue;
            }
            if (hash_equals($this->hotp($secret, $step), $digitsOnly)) {
                return $step;
            }
        }

        return null;
    }

    public function provisioningUri(string $issuer, string $account, string $secret): string
    {
        $label = rawurlencode($issuer).':'.rawurlencode($account);
        $query = http_build_query([
            'secret' => $secret,
            'issuer' => $issuer,
            'algorithm' => 'SHA1',
            'digits' => $this->digits,
            'period' => $this->period,
        ]);

        return "otpauth://totp/{$label}?{$query}";
    }
}
