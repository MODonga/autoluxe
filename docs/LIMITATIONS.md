# Limitations and next steps

Stated plainly so nothing surprises you:
- **Payments are sandbox only.** No real money moves. Real card entry must use a provider such as Stripe so card numbers never reach your server.
- **No emails or SMS** are sent (order confirmations, test-drive confirmation, inquiry replies). Add a mail provider and queued notifications.
- **Car images are generated illustrations**, not photos. Add an image upload (`car_images`) and CDN for production.
- **No email verification, password reset, or admin MFA.**
- **Admin can create cars but editing cars is API-only** (the admin UI has create, list, order actions, inquiries).
- Concurrency tested on SQLite only (see TESTING.md); validate on MySQL under load.
- Tax (7%), documentation fee ($495) and deposit (10%, min $500) are placeholders in `config/shop.php`.
- English and USD only, as requested.
