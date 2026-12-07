<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

/**
 * The supported way to create the first admin on a real deployment.
 *
 * The demo accounts the seeder creates exist only in local and testing, so a deployed
 * instance starts with no privileged account at all. This command creates one, or promotes
 * an account that already registered, and never takes a password from the command line
 * unless it is passed explicitly for automation.
 */
class CreateAdminCommand extends Command
{
    protected $signature = 'admin:create
        {email : Email of the admin account}
        {--name= : Display name, defaults to "Store Admin"}
        {--password= : Non-interactive password, for automation only}';

    protected $description = 'Create an admin account, or promote an existing account to admin';

    public function handle(): int
    {
        $email = strtolower((string) $this->argument('email'));

        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            $this->error('That is not a valid email address.');

            return self::FAILURE;
        }

        $existing = User::where('email', $email)->first();
        if ($existing instanceof User && $existing->isAdmin()) {
            $this->warn("{$email} is already an admin.");
            $this->line("Next: php artisan admin:2fa {$email} to add the authenticator app.");

            return self::SUCCESS;
        }

        $password = (string) ($this->option('password') ?? '');
        if ($password === '') {
            $password = (string) $this->secret('Password (at least 10 characters, upper and lower case, one number)');
            $repeat = (string) $this->secret('Repeat the password');
            if ($password !== $repeat) {
                $this->error('The two passwords do not match.');

                return self::FAILURE;
            }
        }

        $validator = Validator::make(['password' => $password], [
            'password' => ['required', Password::min(10)->letters()->mixedCase()->numbers()],
        ]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        if ($existing instanceof User) {
            // The password cast hashes the value; role is not fillable, so it is forced here.
            $existing->forceFill(['role' => 'admin', 'password' => $password])->save();
            $this->info("Existing account promoted to admin: {$email}");
            $user = $existing;
        } else {
            $user = new User();
            $user->forceFill([
                'name' => (string) ($this->option('name') ?: 'Store Admin'),
                'email' => $email,
                'password' => $password,
                'role' => 'admin',
            ])->save();
            $this->info("Admin account created: {$email}");
        }

        $this->line("Next: php artisan admin:2fa {$user->email} to add the authenticator app.");

        return self::SUCCESS;
    }
}
