<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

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
        // Throttle per email+IP so one attacker cannot lock out a victim from everywhere.
        $key = 'login:'.strtolower($request->email).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);
            throw ValidationException::withMessages(['email' => "Too many attempts. Try again in {$seconds} seconds."])->status(429);
        }

        $user = User::where('email', strtolower($request->email))->first();
        // Always run a hash check, even for unknown emails, to avoid a timing side-channel for user enumeration.
        $hash = $user?->password ?? Cache::rememberForever('auth.dummy_hash', fn () => Hash::make(Str::random(32)));
        $ok = Hash::check($request->password, $hash) && $user;

        if (! $ok) {
            RateLimiter::hit($key, 300);
            throw ValidationException::withMessages(['email' => 'These credentials do not match our records.']);
        }

        RateLimiter::clear($key);
        $audit->log('auth.login', $user);

        return $this->tokenResponse($user);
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

    private function userPayload(User $u): array
    {
        return ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone, 'role' => $u->role];
    }
}
