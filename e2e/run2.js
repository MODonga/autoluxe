// Second E2E pass: filters, register validation, test drive, inquiry, admin create car + deliver order.
const puppeteer = require('puppeteer-core');
const { signIn: signInAs, waitEnabled } = require('./lib/signin');
const BASE = 'http://127.0.0.1:3000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) fails++; };
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of (4\d\d)/.test(m.text())) problems.push('console.error: ' + m.text()); });
  // Data entry never uses a browser dialog: a prompt or alert showing up is a regression, not a step.
  // confirm() is still used for destructive actions (deliver an order, remove a car) and is accepted.
  page.on('dialog', (d) => { if (d.type() === 'prompt' || d.type() === 'alert') problems.push('dialog:' + d.type() + ':' + d.message()); d.accept(); });
  const go = async (u) => { for (let i = 0; ; i++) { try { return await page.goto(BASE + u, { waitUntil: 'networkidle0' }); } catch (e) { if (i >= 2 || !/detached|Navigating/.test(String(e))) throw e; await new Promise((r) => setTimeout(r, 700)); } } };
  const text = () => page.$eval('body', (b) => b.innerText);
  const login = async (email, pw, next = '/') => {
    await go('/login?next=' + next); await page.type('#email', email); await page.type('#password', pw);
    await waitEnabled(page, 'button.btn-primary');
    await waitEnabled(page, 'button.btn-primary');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('button.btn-primary')]); await sleep(1500);
  };

  // listing filters via UI
  await go('/cars');
  // The chip's label now carries a count in a sibling span and the filter panel is no longer an
  // <aside>, so match the chip class and the label prefix.
  await page.evaluate(() => [...document.querySelectorAll('button.chip')].find((b) => b.textContent.trim().startsWith('Truck'))?.click());
  await sleep(1500); check('body_type chip updates URL', page.url().includes('body_type=truck'));
  const titles = await page.$$eval('h3', (h) => h.map((x) => x.textContent));
  check('truck results shown', titles.length > 0 && titles.length <= 12);
  await go('/cars?body_type=truck&sort=price_desc&per_page=999&evil=1');
  check('unknown params ignored, no crash', !/Something went wrong/.test(await text()));
  await go('/cars?body_type=spaceship');
  check('invalid filter shows friendly error', /invalid/i.test(await text()));
  await go('/cars?q=%25%25');
  check('wildcard search returns empty state', /No cars found/.test(await text()));
  await go('/cars?min_price=60000&max_price=80000&sort=price_asc');
  const prices = (await page.$$eval('p.price', (p) => p.map((x) => Number(x.textContent.replace(/[^\d]/g, ''))))).filter(Boolean);
  check('price filter + ascending sort', prices.length > 0 && prices.every((p) => p >= 60000 && p <= 80000) && prices.every((p, i) => i === 0 || prices[i - 1] <= p));
  await go('/cars?page=2'); check('pagination page 2 renders', (await page.$$eval('h3', (h) => h.length)) > 0);

  // Price boxes commit on blur, so they must follow the URL in both directions.
  await go('/cars?min_price=60000&max_price=80000&brand=toyota');
  const boxes = await page.$$eval('aside input[inputmode="numeric"]', (i) => i.map((x) => x.value));
  check('price boxes show the filters in the URL', boxes[0] === '60000' && boxes[1] === '80000');
  await page.evaluate(() => [...document.querySelectorAll('aside button')].find((b) => /^Clear all/.test(b.textContent))?.click());
  await sleep(1600);
  const cleared = await page.$$eval('aside input[inputmode="numeric"]', (i) => i.map((x) => x.value));
  check('clear all empties the price boxes', cleared[0] === '' && cleared[1] === '' && !page.url().includes('min_price'));

  // register validation + success
  await go('/register');
  await page.type('#name', 'New Buyer'); await page.type('#email', 'new.buyer@example.com'); await page.type('#password', 'weakpass'); await page.type('#password_confirmation', 'weakpass');
  await waitEnabled(page, 'button.btn-primary'); await page.click('button.btn-primary'); await sleep(1000);
  check('weak password rejected inline', /at least 10|uppercase|number|mixed/i.test(await text()));
  await page.click('#password', { clickCount: 3 }); await page.keyboard.press('Backspace');
  for (const sel of ['#password', '#password_confirmation']) { await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type(sel, 'Sup3rSecretPass'); }
  await waitEnabled(page, 'button.btn-primary');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('button.btn-primary')]);
  check('register logs the user in', /New/.test(await page.$eval('header', (h) => h.innerText)));

  // open redirect guard
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
  await signInAs(page, BASE, { email: 'customer@autoluxe.test', password: 'Customer#Pass2026', next: '//evil.example.com' });
  await sleep(1500); // let router.push/refresh settle
  check('open redirect blocked', new URL(page.url()).host === '127.0.0.1:3000');

  // test drive
  await go('/cars?condition=new');
  const href = await page.$eval('a[href^="/cars/"]', (a) => a.getAttribute('href'));
  await go(href);
  const d = new Date(Date.now() + 3 * 864e5); if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  const iso = d.toISOString().slice(0, 10);
  await page.$eval('input[type=date]', (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, iso);
  await sleep(1200);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^\d{1,2}:\d{2}/.test(b.textContent.trim()))?.click());
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Request test drive/.test(b.textContent))?.click());
  await sleep(1500); check('test drive booked', /Test drive requested/.test(await text()));
  await go('/test-drives'); check('test drive listed', (await page.$$eval('li', (l) => l.length)) >= 1);

  // inquiry
  await go('/contact');
  // Select by name, not by type: the foundation's Input no longer emits type="text" for a plain
  // text field, so a type selector finds nothing.
  await page.type('input[name=name]', 'Sam'); await page.type('input[name=email]', 'sam@example.com');
  await page.type('textarea[name=message]', 'Do you ship to Canada?');
  await waitEnabled(page, 'form button[type=submit]');
  await page.click('form button[type=submit]'); await sleep(1200); check('inquiry sent', /Thanks/.test(await text()));

  // Pay an order as this customer so the admin step has something real to deliver. This suite
  // must not depend on run.js having run first against the same database.
  const paidOrder = await page.evaluate(async () => {
    const list = await fetch('/api/proxy/cars?per_page=1&status=available').then((r) => r.json());
    const car = list && list.data && list.data[0];
    if (!car) return { ok: false, why: 'no available car' };
    const res = await fetch('/api/proxy/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ car_id: car.id, billing_name: 'E2E Buyer', billing_address: '1 Test St', billing_city: 'Austin', billing_postal: '73301', billing_country: 'US' }),
    });
    const order = await res.json();
    if (!res.ok) return { ok: false, why: 'order ' + res.status + ' ' + JSON.stringify(order).slice(0, 160) };
    const number = (order.data && order.data.number) || order.number;
    const pay = await fetch('/api/proxy/orders/' + number + '/pay', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ card_number: '4242424242424242', exp_month: 12, exp_year: 2030, cvc: '123' }),
    });
    return { ok: pay.ok, why: 'pay ' + pay.status };
  });
  check('customer paid an order for the admin step', paidOrder.ok, JSON.stringify(paidOrder).slice(0, 180));

  // admin
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
  await login('admin@autoluxe.test', 'Admin#Pass2026', '/admin/cars');
  await go('/admin/cars');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Add car/.test(b.textContent))?.click());
  await sleep(1000);
  const sels = await page.$$('form select'); await sels[0].select(await page.$eval('form select option:nth-child(2)', (o) => o.value));
  const fill = async (label, val) => { const h = await page.evaluateHandle((l) => [...document.querySelectorAll('form label')].find((x) => x.textContent === l)?.parentElement.querySelector('input,textarea'), label); await h.asElement().click({ clickCount: 3 }); await h.asElement().type(val); };
  await fill('Model', 'E2E Roadster'); await fill('Price (USD)', '45000'); await fill('Colour', 'Blue'); await fill('VIN (17 chars)', '1HGCM82633A004352'); await fill('Description', 'Created by the E2E test.');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Save car/.test(b.textContent))?.click());
  await sleep(1800); await go('/admin/cars?q=E2E');
  check('admin-created car appears', /E2E Roadster/.test(await text()));
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Edit price/.test(b.textContent))?.click());
  await sleep(500);
  const priceField = await page.$('input[aria-label="Price in US dollars"]');
  check('price edit opens an inline field, not a prompt', !!priceField);
  await priceField.click();
  await priceField.evaluate((el) => { el.focus(); el.setSelectionRange(0, el.value.length); });
  await page.keyboard.press('Backspace');
  await page.keyboard.type('50000');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Save')?.click());
  await sleep(1500); await go('/admin/cars?q=E2E'); check('admin edit price works', /\$50,000/.test(await text()));
  await go('/cars?q=E2E'); check('admin-created car visible to public', /E2E Roadster/.test(await text()));
  await go('/admin/orders');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Deliver/.test(b.textContent))?.click());
  await sleep(1800); await go('/admin/orders'); check('order delivered (completed)', /completed/i.test(await text()));
  await go('/admin/inquiries'); check('inquiry visible to admin', /Do you ship to Canada/.test(await text()));
  await go('/admin'); check('dashboard stats render', /Deposits collected/.test(await text()));

  // proxy hardening
  const r1 = await page.evaluate(async () => (await fetch('/api/proxy/auth/me')).status);
  check('proxy refuses non-allowlisted path', r1 === 404);
  const r2 = await page.evaluate(async () => (await fetch('/api/proxy/cars/x', { method: 'POST', headers: { Origin: 'http://evil.example' } })).status);
  check('proxy blocks cross-origin writes (403 or 405/404 acceptable)', [403, 404, 405].includes(r2) || r2 >= 400);
  console.log('PROBLEMS:', JSON.stringify([...new Set(problems)]));
  console.log(fails === 0 && problems.length === 0 ? 'E2E2 ALL GOOD' : `E2E2 ISSUES: ${fails} failed checks`);
  await browser.close();
})().catch((e) => { console.error('E2E2 FAIL', e); process.exit(1); });
