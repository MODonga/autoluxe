<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\TwoFactor\Totp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class TwoFactorController extends Controller
{
    public function __construct(private Totp $totp) {}

    public function status(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json([
            'enabled' => $user->hasTwoFactorEnabled(),
            'confirmed_at' => $user->two_factor_confirmed_at
                ? \Illuminate\Support\Carbon::parse($user->two_factor_confirmed_at)->toIso8601String()
                : null,
            'recovery_codes_left' => $user->recoveryCodesLeft(),
            'required' => (bool) config('shop.require_admin_2fa'),
        ]);
    }

    /** Starts enrolment: returns the secret and the otpauth:// URI for the authenticator app. */
    public function setup(Request $request, AuditLogger $audit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if ($user->hasTwoFactorEnabled()) {
            return response()->json(['message' => 'Two-factor authentication is already on.'], 409);
        }

        $secret = $user->startTwoFactorSetup($this->totp);
        $audit->log('auth.2fa_setup_started', $user);

        return response()->json([
            'secret' => $secret,
            'otpauth_uri' => $this->totp->provisioningUri(
                (string) config('shop.two_factor_issuer', 'AutoLuxe'),
                $user->email,
                $secret,
            ),
        ]);
    }

    public function confirm(Request $request, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:12']]);
        /** @var User $user */
        $user = $request->user();

        if ($user->hasTwoFactorEnabled()) {
            return response()->json(['message' => 'Two-factor authentication is already on.'], 409);
        }
        if ($user->two_factor_secret === null) {
            throw ValidationException::withMessages(['code' => 'Start the setup first.']);
        }

        $codes = $user->confirmTwoFactor($this->totp, $data['code']);
        if ($codes === null) {
            $audit->log('auth.2fa_confirm_failed', $user);
            throw ValidationException::withMessages(['code' => 'That code is not valid. Check your phone clock and try the current code.']);
        }

        $audit->log('auth.2fa_enabled', $user);

        return response()->json([
            'message' => 'Two-factor authentication is on. Store the recovery codes somewhere safe; they are shown only once.',
            'recovery_codes' => $codes,
        ]);
    }

    public function disable(Request $request, AuditLogger $audit): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string'],
            'code' => ['required', 'string', 'max:20'],
        ]);
        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => 'That password is not correct.']);
        }

        // Accept a current code or one of the recovery codes. The password above is the
        // other half of the check, so a code already used to sign in is accepted here too.
        if (! $user->verifyTwoFactorCode($this->totp, $data['code'], singleUse: false) && ! $user->useRecoveryCode($data['code'])) {
            $audit->log('auth.2fa_disable_failed', $user);
            throw ValidationException::withMessages(['code' => 'That code is not valid.']);
        }

        $user->disableTwoFactor();
        $audit->log('auth.2fa_disabled', $user);

        return response()->json(['message' => 'Two-factor authentication is off.']);
    }
}
