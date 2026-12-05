<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\TwoFactor\Totp;
use Illuminate\Console\Command;

class AdminTwoFactorCommand extends Command
{
    protected $signature = 'admin:2fa {email : Email of the admin account} {--disable : Turn two-factor authentication off for this account}';

    protected $description = 'Enrol an admin in two-factor authentication from the console, or turn it off';

    public function handle(Totp $totp): int
    {
        $user = User::where('email', strtolower((string) $this->argument('email')))->first();
        if (! $user instanceof User || ! $user->isAdmin()) {
            $this->error('No admin account with that email address.');

            return self::FAILURE;
        }

        if ($this->option('disable')) {
            if (! $this->confirm("Turn two-factor authentication off for {$user->email}?")) {
                return self::SUCCESS;
            }
            $user->disableTwoFactor();
            $this->info('Two-factor authentication is off.');

            return self::SUCCESS;
        }

        if ($user->hasTwoFactorEnabled()) {
            $this->warn('Two-factor authentication is already on for this account.');

            return self::SUCCESS;
        }

        $secret = $user->startTwoFactorSetup($totp);
        $uri = $totp->provisioningUri((string) config('shop.two_factor_issuer', 'AutoLuxe'), $user->email, $secret);

        $this->line('Add this account to your authenticator app:');
        $this->line('  Setup key: '.$secret);
        $this->line('  URI:       '.$uri);

        $code = (string) $this->ask('Enter the 6-digit code the app shows');
        $codes = $user->confirmTwoFactor($totp, $code);
        if ($codes === null) {
            $this->error('That code did not match. Run the command again.');

            return self::FAILURE;
        }

        $this->info('Two-factor authentication is on. Recovery codes, shown once:');
        foreach ($codes as $recoveryCode) {
            $this->line('  '.$recoveryCode);
        }

        return self::SUCCESS;
    }
}
