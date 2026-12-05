# Limitations and next steps

Stated plainly so nothing surprises you:
- **Payments are sandbox only.** No real money moves. Real card entry must use a provider such as Stripe so card numbers never reach your server.
- **No emails or SMS** are sent (order confirmations, test-drive confirmation, inquiry replies). Add a mail provider and queued notifications.
- **Car photos are representative, not of the exact car.** One real photo per model (80 models, Wikimedia Commons, Creative Commons or public domain, attribution shown on the site). Colour, trim and model year can differ from the listing, so each car page says so. Some photos show foreign licence plates. A production dealer would upload its own photos of each vehicle (`car_images` + CDN).
- **No email verification, password reset, or admin MFA.**
- **Admin can create cars but editing cars is API-only** (the admin UI has create, list, order actions, inquiries).
- **No load or throughput testing.** Correctness under a concurrent booking is proven: 12 parallel reservations of one car on MySQL 8.4.6 gave one order and eleven rejections. Traffic volume, response times and tuning under real load are untested.
- Tax (7%), documentation fee ($495) and deposit (10%, min $500) are placeholders in `config/shop.php`.
- English and USD only, as requested.
