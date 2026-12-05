<?php

namespace App\Models;

use App\Enums\Role;
use App\Services\TwoFactor\Totp;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\HasApiTokens;

// 'role' is deliberately NOT fillable: prevents mass-assignment privilege escalation.
// The two-factor columns are not fillable either; they are written through the methods below.
#[Fillable(['name', 'email', 'password', 'phone'])]
#[Hidden(['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public function orders(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function favorites(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === Role::Admin->value;
    }

    /** Two-factor authentication applies to admin accounts only. */
    public function hasTwoFactorEnabled(): bool
    {
        return $this->isAdmin() && $this->two_factor_secret !== null && $this->two_factor_confirmed_at !== null;
    }

    /** Creates a fresh, unconfirmed secret and returns it so it can be shown once. */
    public function startTwoFactorSetup(Totp $totp): string
    {
        $secret = $totp->generateSecret();
        $this->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_confirmed_at' => null,
            'two_factor_last_step' => null,
            'two_factor_recovery_codes' => null,
        ])->save();

        return $secret;
    }

    /**
     * Confirms the pending secret with a current code and switches two-factor on.
     *
     * @return string[]|null plain recovery codes (shown once), or null when the code did not match
     */
    public function confirmTwoFactor(Totp $totp, string $code): ?array
    {
        if ($this->two_factor_secret === null || $this->two_factor_confirmed_at !== null) {
            return null;
        }

        $step = $totp->verify($this->two_factor_secret, $code);
        if ($step === null) {
            return null;
        }

        $codes = $this->newRecoveryCodes();
        // The code that confirmed enrolment is not marked as used, so the admin can sign in
        // straight away with the same code; from then on every sign-in code is single-use.
        $this->forceFill([
            'two_factor_confirmed_at' => now(),
            'two_factor_last_step' => null,
            'two_factor_recovery_codes' => array_map(fn (string $c) => Hash::make($this->normaliseRecoveryCode($c)), $codes),
        ])->save();

        return $codes;
    }

    /**
     * A code is accepted once: a step at or before the last used step is a replay.
     * $singleUse is false for actions that already require the password as well (turning
     * two-factor off), so a code just used to sign in is not refused for the next 30 seconds.
     */
    public function verifyTwoFactorCode(Totp $totp, string $code, bool $singleUse = true): bool
    {
        if ($this->two_factor_secret === null) {
            return false;
        }

        $step = $totp->verify($this->two_factor_secret, $code, (int) config('shop.two_factor_window', 1));
        if ($step === null) {
            return false;
        }
        if ($singleUse) {
            if ($this->two_factor_last_step !== null && $step <= (int) $this->two_factor_last_step) {
                return false;
            }
            $this->forceFill(['two_factor_last_step' => $step])->save();
        }

        return true;
    }

    /** Recovery codes are stored hashed and removed as they are used. */
    public function useRecoveryCode(string $code): bool
    {
        $normalised = $this->normaliseRecoveryCode($code);
        if ($normalised === '') {
            return false;
        }

        $codes = $this->two_factor_recovery_codes ?? [];
        foreach ($codes as $index => $hash) {
            if (Hash::check($normalised, $hash)) {
                unset($codes[$index]);
                $this->forceFill(['two_factor_recovery_codes' => array_values($codes)])->save();

                return true;
            }
        }

        return false;
    }

    public function disableTwoFactor(): void
    {
        $this->forceFill([
            'two_factor_secret' => null,
            'two_factor_confirmed_at' => null,
            'two_factor_last_step' => null,
            'two_factor_recovery_codes' => null,
        ])->save();
    }

    public function recoveryCodesLeft(): int
    {
        return count($this->two_factor_recovery_codes ?? []);
    }

    private function normaliseRecoveryCode(string $code): string
    {
        return strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');
    }

    /** @return string[] */
    private function newRecoveryCodes(int $count = 10): array
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I: easier to read off paper
        $codes = [];
        for ($i = 0; $i < $count; $i++) {
            $raw = '';
            for ($j = 0; $j < 10; $j++) {
                $raw .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
            $codes[] = substr($raw, 0, 5).'-'.substr($raw, 5);
        }

        return $codes;
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_secret' => 'encrypted',
            'two_factor_confirmed_at' => 'datetime',
            'two_factor_last_step' => 'integer',
            'two_factor_recovery_codes' => 'encrypted:array',
        ];
    }
}
