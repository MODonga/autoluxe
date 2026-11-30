<?php
return [
    'currency' => 'USD',
    'tax_bps' => (int) env('SHOP_TAX_BPS', 700),                 // 7.00%
    'documentation_fee_cents' => (int) env('SHOP_DOC_FEE_CENTS', 49500),
    'deposit_bps' => (int) env('SHOP_DEPOSIT_BPS', 1000),         // 10% of total
    'min_deposit_cents' => (int) env('SHOP_MIN_DEPOSIT_CENTS', 50000),
    'hold_minutes' => (int) env('SHOP_HOLD_MINUTES', 30),         // unpaid reservation hold
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
];
