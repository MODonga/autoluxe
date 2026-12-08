const puppeteer = require('puppeteer-core');
const fs = require('fs');
const BASE = 'http://127.0.0.1:3000';
// Screenshots go into the repo, and the directory is created if it is missing: a fresh
// checkout or a CI runner has no /downloads.
const SHOTS = `${__dirname}/../docs/screens`;
fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  const problems = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push('console.' + m.type() + ': ' + m.text()); });
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('response', r => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.url()}`); });
  const shot = async n => page.screenshot({ path: `${SHOTS}/${n}.png` });
  const go = async (u) => { await page.goto(BASE + u, { waitUntil: 'networkidle0' }); };
  const log = (...a) => console.log(...a);

  await go('/'); await new Promise(r => setTimeout(r, 1500)); await shot('01-home'); await page.evaluate(() => window.scrollTo(0, 650)); await new Promise(r => setTimeout(r, 1200)); await shot('01b-home-types'); await page.evaluate(() => window.scrollTo(0, 0)); log('home ok');
  await go('/cars?body_type=suv'); await new Promise(r => setTimeout(r, 800)); await shot('02-listing');
  const cards = await page.$$eval('a[href^="/cars/"]', a => a.length); log('listing cards', cards);
  await page.click('a[href^="/cars/"]'); await page.waitForNavigation({ waitUntil: 'networkidle0' }); await new Promise(r => setTimeout(r, 800)); await shot('03-detail');
  const carUrl = page.url(); log('detail', carUrl);

  // login
  await go('/login?next=' + encodeURIComponent(new URL(carUrl).pathname));
  await page.type('#email', 'customer@autoluxe.test'); await page.type('#password', 'Customer#Pass2026');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('button.btn-primary')]);
  log('after login', page.url());
  const slug = new URL(carUrl).pathname.split('/').pop();
  await go('/checkout/' + slug);
  await page.type('#billing_address', '12 Market Street'); await page.type('#billing_city', 'Austin'); await page.type('#billing_postal', '73301');
  await shot('04-checkout');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('form button[type=submit]')]);
  log('order page', page.url());
  await new Promise(r => setTimeout(r, 800)); await shot('05-pay');
  // decline then success
  await page.type('#cn', '4000000000000002'); await page.type('#ex', '12/30'); await page.type('#cv', '123');
  await page.click('button.btn-primary'); await new Promise(r => setTimeout(r, 1200));
  const err = await page.$eval('[role=alert]', e => e.textContent).catch(() => null); log('decline msg:', err);
  await page.focus('#cn'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type('#cn', '4242424242424242');
  await page.click('button.btn-primary'); await new Promise(r => setTimeout(r, 2000));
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
  await go('/login?next=/admin'); await page.type('#email', 'admin@autoluxe.test'); await page.type('#password', 'Admin#Pass2026');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('button.btn-primary')]);
  await new Promise(r => setTimeout(r, 500)); await shot('08-admin'); log('admin', page.url());
  await go('/admin/orders'); await shot('09-admin-orders');
  await go('/admin/cars'); await shot('10-admin-cars');
  await page.setViewport({ width: 390, height: 844 }); await go('/'); await shot('11-mobile-home'); await go('/cars'); await shot('12-mobile-listing');
  console.log('PROBLEMS:', JSON.stringify([...new Set(problems)], null, 1));
  await browser.close();
})().catch(e => { console.error('E2E FAIL', e); process.exit(1); });
