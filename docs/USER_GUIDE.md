# User Guide

Local demo accounts exist only when `APP_ENV` is `local` or `testing`; they are listed in the README under *Run it → Option B*. A deployed instance has no demo account: create your own admin with `php artisan admin:create you@example.com`, then `php artisan admin:2fa you@example.com` to add the authenticator app.
Sandbox test cards: `4242 4242 4242 4242` succeeds; declines use the decline cards listed in docs/TESTING.md.

## Customer
1. **Browse** the home page and pick a body type, or open Cars for filters (brand, type, price, year, sort). ![home](screens/01-home.png) ![listing](screens/02-listing.png)
2. **Car detail**: gallery, specs, finance calculator, test-drive booking, inquiry form, favorite button. ![detail](screens/03-detail.png)
3. **Reserve**: log in, press Reserve, review the price breakdown (7% tax, $495 doc fee, 10% deposit, min $500). ![checkout](screens/04-checkout.png)
4. **Pay** within the 30-minute hold using the sandbox card form. ![pay](screens/05-pay.png) ![paid](screens/06-paid.png)
5. **Compare** up to three cars side by side from the header's Compare link, or from *Compare with another car* on any car page: price and twelve specification rows, with the lowest price marked. The URL carries the selection, so it can be shared.
6. **Orders, favorites, test drives** are in the account menu. ![orders](screens/07-orders.png)

## Admin
Log in as admin and open Admin: dashboard, inventory (add car, edit price in the row, remove), orders (mark delivered or refund), inquiries. ![admin](screens/08-admin.png) ![orders](screens/09-admin-orders.png) ![inventory](screens/10-admin-cars.png)

Editing a price happens in the row itself: the price turns into a field with Save and Cancel, out-of-range values are refused with the reason under the field, and Escape cancels. ![price edit](screens/17-admin-price-edit.png)

### Two-factor authentication
Admin → Security turns on a second step at sign-in: scan the QR with any authenticator app (Google Authenticator, Authy, 1Password), confirm one code, and save the ten recovery codes shown once. From then on the password is followed by a 6-digit code, and each code works once. Turning it off needs the password plus a current code or a recovery code. ![setup](screens/13-admin-2fa-setup.png) ![recovery codes](screens/14-admin-2fa-recovery.png) ![on](screens/15-admin-2fa-on.png)

## Mobile
The layout is responsive, with a filter toggle on the car list. ![mobile](screens/12-mobile-listing.png)
