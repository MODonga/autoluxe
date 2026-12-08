const puppeteer = require('puppeteer-core');
const { signIn } = require('./lib/signin');
const BASE = 'http://127.0.0.1:3000';
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  const problems = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push('console.' + m.type() + ': ' + m.text()); });
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`); });
  const shotDir = require('node:path').join(__dirname, '..', 'docs', 'screens');
  require('node:fs').mkdirSync(shotDir, { recursive: true });
  const shot = async (n) => page.screenshot({ path: require('node:path').join(shotDir, `${n}.png`) });
  const go = async (u) => { await page.goto(BASE + u, { waitUntil: 'networkidle0' }); };
  // A submit button stays disabled until the form has hydrated (so the browser can never submit it
  // natively and leak the fields into the URL), so a click has to wait for it to become enabled.
  const waitEnabled = async (sel) => page.waitForFunction(
    (s) => { const el = document.querySelector(s); return !!el && !el.disabled; }, { timeout: 20000 }, sel);
  const log = (...a) => console.log(...a);

  await go('/'); await new Promise(r => setTimeout(r, 1500)); await shot('01-home'); await page.evaluate(() => { const h = [...document.querySelectorAll('h2,h3')].find((el) => /shapes on the lot/i.test(el.textContent || '')); (h || document.body).scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); }); await new Promise(r => setTimeout(r, 1200)); await shot('01b-home-types'); await page.evaluate(() => window.scrollTo(0, 0)); log('home ok');
  await go('/cars?body_type=suv'); await new Promise(r => setTimeout(r, 800)); await shot('02-listing');
  const cards = await page.$$eval('a[href^="/cars/"]', a => a.length); log('listing cards', cards);
  await page.click('a[href^="/cars/"]'); await page.waitForNavigation({ waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 800)); await shot('03-detail');
  const carUrl = page.url(); log('detail', carUrl);

  // login
  await signIn(page, BASE, { email: 'customer@autoluxe.test', password: 'Customer#Pass2026', next: new URL(carUrl).pathname });
  log('after login', page.url());
  const slug = new URL(carUrl).pathname.split('/').pop();
  await go('/checkout/' + slug);
  await page.type('#billing_address', '12 Market Street'); await page.type('#billing_city', 'Austin'); await page.type('#billing_postal', '73301');
  await shot('04-checkout');
  await waitEnabled('form button[type=submit]');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('form button[type=submit]')]);
  log('order page', page.url());
  await new Promise(r => setTimeout(r, 800)); await shot('05-pay');
  // decline then success
  await page.type('#cn', '4000000000000002'); await page.type('#ex', '12/30'); await page.type('#cv', '123');
  await waitEnabled('button.btn-primary'); await page.click('button.btn-primary'); await new Promise(r => setTimeout(r, 1200));
  const err = await page.$eval('[role=alert]', e => e.textContent).catch(() => null); log('decline msg:', err);
  await page.focus('#cn'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type('#cn', '4242424242424242');
  await waitEnabled('button.btn-primary'); await page.click('button.btn-primary'); await new Promise(r => setTimeout(r, 2000));
  const txt = await page.$eval('body', b => b.innerText); log('paid?', /Deposit received/.test(txt)); await shot('06-paid');
  await go('/orders'); await shot('07-orders');
  await go('/favorites'); log('favorites ok');
  // favorite toggle
  await go('/cars/' + slug); await page.click('button[aria-label*="favorites"]'); await new Promise(r => setTimeout(r, 800));
  log('fav pressed', await page.$eval('button[aria-label*="favorites"]', b => b.getAttribute('aria-pressed')));
  // not found & guest admin
  await go('/cars/nope'); log('404 text', /404/.test(await page.$eval('body', b => b.innerText)));
  await go('/admin'); log('customer on /admin ->', /404/.test(await page.$eval('body', b => b.innerText)) ? '404 (good)' : 'LEAK');
  // logout, admin login
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' })); 
  await signIn(page, BASE, { email: 'admin@autoluxe.test', password: 'Admin#Pass2026', next: '/admin' });
  await new Promise(r => setTimeout(r, 500)); await shot('08-admin'); log('admin', page.url());
  await go('/admin/orders'); await shot('09-admin-orders');
  await go('/admin/cars'); await shot('10-admin-cars');
  await page.setViewport({ width: 390, height: 844 }); await go('/'); await shot('11-mobile-home'); await go('/cars'); await shot('12-mobile-listing');
  // The decline-then-pay scenario deliberately gets a 402 from the sandbox gateway and the browser
  // logs the failed resource. Those two are expected; anything else is a real problem and fails
  // the suite, which is what docs/TESTING.md promises.
  const expected = (p) => /402/.test(p) && /\/pay|Payment Required/.test(p);
  const real = [...new Set(problems)].filter((p) => !expected(p));
  if (real.length) { console.log('PROBLEMS:', JSON.stringify(real, null, 1)); process.exitCode = 1; }
  else console.log('PROBLEMS: []');
  await browser.close();
})().catch(e => { console.error('E2E FAIL', e); process.exit(1); });
