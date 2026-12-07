<?php
return [
    'currency' => 'USD',
    'tax_bps' => (int) env('SHOP_TAX_BPS', 700),                 // 7.00%
    'documentation_fee_cents' => (int) env('SHOP_DOC_FEE_CENTS', 49500),
    'deposit_bps' => (int) env('SHOP_DEPOSIT_BPS', 1000),         // 10% of total
    'min_deposit_cents' => (int) env('SHOP_MIN_DEPOSIT_CENTS', 50000),
    'hold_minutes' => (int) env('SHOP_HOLD_MINUTES', 30),         // unpaid reservation hold
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),

    // Largest request body the API accepts, in bytes. Anything bigger answers 413 JSON.
    'max_request_bytes' => (int) env('SHOP_MAX_REQUEST_BYTES', 1048576),

    // Two-factor authentication for admin accounts.
    'two_factor_issuer' => env('SHOP_2FA_ISSUER', 'AutoLuxe'),   // name shown in the authenticator app
    'two_factor_window' => (int) env('SHOP_2FA_WINDOW', 1),      // steps of clock drift allowed either way
    'require_admin_2fa' => (bool) env('SHOP_REQUIRE_ADMIN_2FA', false), // true: admins cannot sign in until enrolled
];
