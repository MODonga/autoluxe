<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\TwoFactor\Totp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, AuditLogger $audit): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'phone', 'password']));
        $user->refresh();
        $audit->log('auth.register', $user);

        return $this->tokenResponse($user, 201);
    }

    public function login(LoginRequest $request, AuditLogger $audit): JsonResponse
    {
        // Two counters, because either one alone is bypassable: per email+IP stops one host
        // hammering one account, per account stops a botnet spraying the same account from many IPs.
        $account = strtolower((string) $request->email);
        $key = 'login:'.$account.'|'.$request->ip();
        $accountKey = 'login-account:'.$account;

        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);
            Log::warning('auth.login.locked', ['route' => 'auth/login', 'reason' => 'email_ip', 'ip' => $request->ip(), 'retry_after' => $seconds]);

            throw ValidationException::withMessages(['email' => "Too many attempts. Try again in {$seconds} seconds."])->status(429);
        }
        if (RateLimiter::tooManyAttempts($accountKey, 25)) {
            $seconds = RateLimiter::availableIn($accountKey);
            Log::warning('auth.login.locked', ['route' => 'auth/login', 'reason' => 'account', 'ip' => $request->ip(), 'retry_after' => $seconds]);

            throw ValidationException::withMessages(['email' => "Too many attempts on this account. Try again in {$seconds} seconds."])->status(429);
        }

        $user = User::where('email', strtolower($request->email))->first();
        // Always run a hash check, even for unknown emails, to avoid a timing side-channel for user enumeration.
        $hash = $user !== null ? $user->password : Cache::rememberForever('auth.dummy_hash', fn () => Hash::make(Str::random(32)));
        $ok = Hash::check($request->password, $hash) && $user;

        if (! $ok) {
            RateLimiter::hit($key, 300);
            RateLimiter::hit($accountKey, 900);
            // No email in the log: an identifier that is not needed to trace a lockout is personal data.
            Log::warning('auth.login.failed', [
                'route' => 'auth/login',
                'user_id' => $user?->id,
                'email_sha256' => substr(hash('sha256', $account), 0, 16),
                'ip' => $request->ip(),
            ]);

            throw ValidationException::withMessages(['email' => 'These credentials do not match our records.']);
        }

        RateLimiter::clear($key);
        RateLimiter::clear($accountKey);

        // A deployment can require every admin to carry a second factor. Until it is enrolled,
        // the password alone is not enough; the artisan command below is how an admin enrols.
        if ($user->isAdmin() && config('shop.require_admin_2fa') && ! $user->hasTwoFactorEnabled()) {
            $audit->log('auth.login_blocked_2fa_setup_required', $user);
            throw ValidationException::withMessages([
                'email' => 'This admin account must set up two-factor authentication before signing in. Run: php artisan admin:2fa '.$user->email,
            ])->status(403);
        }

        // Password accepted, but an enrolled admin still needs the second factor.
        if ($user->hasTwoFactorEnabled()) {
            $audit->log('auth.login_password_ok_2fa_challenge', $user);

            return response()->json([
                'two_factor_required' => true,
                'challenge' => $this->challengeToken($user),
                'expires_in' => 300,
            ]);
        }

        $audit->log('auth.login', $user);

        return $this->tokenResponse($user);
    }

    /** Second step of an admin sign-in: a current authenticator code, or a recovery code. */
    public function twoFactorChallenge(Request $request, AuditLogger $audit, Totp $totp): JsonResponse
    {
        $data = $request->validate([
            'challenge' => ['required', 'string'],
            'code' => ['nullable', 'string', 'max:20', 'required_without:recovery_code'],
            'recovery_code' => ['nullable', 'string', 'max:20', 'required_without:code'],
        ]);

        try {
            $payload = json_decode(Crypt::decryptString($data['challenge']), true, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            throw ValidationException::withMessages(['challenge' => 'This sign-in attempt is no longer valid. Enter your password again.']);
        }

        if (! is_array($payload) || ($payload['exp'] ?? 0) < now()->getTimestamp()) {
            throw ValidationException::withMessages(['challenge' => 'This sign-in attempt expired. Enter your password again.']);
        }

        $user = User::find($payload['uid'] ?? 0);
        if (! $user instanceof User || ! $user->hasTwoFactorEnabled()) {
            throw ValidationException::withMessages(['challenge' => 'This sign-in attempt is no longer valid. Enter your password again.']);
        }

        // Five tries per sign-in attempt, on top of the per-IP login throttle.
        $attempts = '2fa:'.($payload['jti'] ?? 'unknown');
        if (RateLimiter::tooManyAttempts($attempts, 5)) {
            throw ValidationException::withMessages(['code' => 'Too many attempts. Enter your password again.']);
        }

        $ok = isset($data['code'])
            ? $user->verifyTwoFactorCode($totp, $data['code'])
            : $user->useRecoveryCode($data['recovery_code']);

        if (! $ok) {
            RateLimiter::hit($attempts, 600);
            Log::warning('auth.2fa.failed', ['route' => 'auth/two-factor', 'user_id' => $user->id, 'ip' => $request->ip()]);
            $audit->log('auth.2fa_failed', $user);
            throw ValidationException::withMessages(['code' => 'That code is not valid.']);
        }

        RateLimiter::clear($attempts);
        $audit->log('auth.login_2fa', $user);

        return $this->tokenResponse($user);
    }

    /** Short-lived, encrypted ticket that ties the second step to the password check just done. */
    private function challengeToken(User $user): string
    {
        return Crypt::encryptString(json_encode([
            'uid' => $user->id,
            'exp' => now()->addMinutes(5)->getTimestamp(),
            'jti' => Str::random(16),
        ], JSON_THROW_ON_ERROR));
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->userPayload($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    private function tokenResponse(User $user, int $status = 200): JsonResponse
    {
        $token = $user->createToken('web', [$user->isAdmin() ? 'admin' : 'customer'], now()->addDays(7))->plainTextToken;

        return response()->json(['token' => $token, 'user' => $this->userPayload($user)], $status);
    }

    /** @return array<string, mixed> */
    private function userPayload(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'phone' => $u->phone,
            'role' => $u->role,
            'two_factor_enabled' => $u->hasTwoFactorEnabled(),
        ];
    }
}
