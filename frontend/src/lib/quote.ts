/**
 * The money rules of a reservation, in integer cents.
 *
 * SOURCE OF TRUTH: `backend/config/shop.php` (SHOP_TAX_BPS, SHOP_DOC_FEE_CENTS,
 * SHOP_DEPOSIT_BPS, SHOP_MIN_DEPOSIT_CENTS), applied by
 * `App\Services\PricingService::quote()` with the half-up rounding of
 * `App\Support\Money::percent()`. This file repeats that arithmetic only
 * because the API publishes no quote.
 *
 * DELETE THIS FILE as soon as the API grows a quote endpoint (recorded as
 * `GET /cars/{slug}/quote`, returning `PricingService::quote($car)`). Until
 * then, if any SHOP_* value changes in a deployment, change it here too, or the
 * summary on the billing step will disagree with the order the server creates
 * on submit.
 */
export const TAX_BPS = 700; // 7.00%
export const DOCUMENTATION_FEE_CENTS = 49_500; // $495.00
export const DEPOSIT_BPS = 1_000; // 10% of the total
export const MIN_DEPOSIT_CENTS = 50_000; // $500.00 floor

export type Quote = {
  price_cents: number;
  tax_cents: number;
  fees_cents: number;
  total_cents: number;
  deposit_cents: number;
  balance_cents: number;
};

/** Basis points of an amount, rounded half up. Mirrors App\Support\Money::percent. */
function percent(cents: number, basisPoints: number): number {
  return Math.floor((cents * basisPoints + 5000) / 10000);
}

/** What the buyer owes for a car, at the configured rates. */
export function quoteFor(priceCents: number): Quote {
  const price_cents = Math.round(priceCents);
  const tax_cents = percent(price_cents, TAX_BPS);
  const fees_cents = DOCUMENTATION_FEE_CENTS;
  const total_cents = price_cents + tax_cents + fees_cents;
  const deposit_cents = Math.min(total_cents, Math.max(MIN_DEPOSIT_CENTS, percent(total_cents, DEPOSIT_BPS)));

  return { price_cents, tax_cents, fees_cents, total_cents, deposit_cents, balance_cents: total_cents - deposit_cents };
}
