// UI-01 / UI-05 / UI-03: every route renders something real with no console error,
// no horizontal overflow at 320/390/768/1280, and a visible focus ring on the first controls.
const puppeteer = require('puppeteer-core');
const BASE = 'http://127.0.0.1:3000';
const API = 'http://127.0.0.1:8000/api/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, extra = '') => { console.log(ok ? 'PASS' : 'FAIL', name, extra); if (!ok) fails++; };

(async () => {
  const slug = await fetch(`${API}/cars?per_page=1`).then((r) => r.json()).then((d) => d.data[0].slug);
  const CHROME = process.env.CHROME_PATH || (require('fs').existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/google-chrome-stable');
  const browser = await puppeteer.launch({ executablePath: CHROME, args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 900 });
  let problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of (4\d\d)/.test(m.text())) problems.push('console.error: ' + m.text()); });
  page.on('dialog', (d) => d.accept());
  const go = async (u) => { for (let i = 0; ; i++) { try { return await page.goto(BASE + u, { waitUntil: 'networkidle0' }); } catch (e) { if (i >= 2 || !/detached|Navigating/.test(String(e))) throw e; await sleep(700); } } };

  const publicRoutes = ['/', '/cars', `/cars/${slug}`, '/login', '/register', '/contact', '/photo-credits', '/does-not-exist'];
  for (const r of publicRoutes) {
    problems = [];
    const res = await go(r);
    const body = await page.$eval('body', (b) => b.innerText.trim());
    check(`renders ${r}`, body.length > 40 && problems.length === 0, problems.join(' | '));
    if (r === '/does-not-exist') check('404 page is a real page, not a blank', res.status() === 404 && body.length > 40);
  }

  // sign in as admin so the private routes render their real states.
  // A slow runner can click before hydration finishes, so the click is retried and the page text is
  // printed when it does not navigate: a real login failure stays visible, a slow start does not fail the run.
  const login = async (email, password, next) => {
    for (let attempt = 1; ; attempt++) {
      await go('/login?next=' + next);
      // Enabled, not merely present: the submit stays disabled until the form has hydrated.
      await page.waitForFunction(() => { const b = document.querySelector('button.btn-primary'); return !!b && !b.disabled; }, { timeout: 20000 });
      await sleep(600);
      await page.type('#email', email);
      await page.type('#password', password);
      try {
        await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }), page.click('button.btn-primary')]);
        return;
      } catch (e) {
        const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)).catch(() => '');
        console.log(`login attempt ${attempt} did not navigate: ${String(e).split('\n')[0]} | page says: ${text}`);
        if (attempt >= 3) throw e;
        await sleep(1500);
      }
    }
  };
  await login('admin@autoluxe.test', 'Admin#Pass2026', '/admin');
  await sleep(1200);

  for (const r of ['/admin', '/admin/cars', '/admin/orders', '/admin/inquiries', '/admin/security', '/favorites', '/orders', '/test-drives']) {
    problems = [];
    await go(r);
    const body = await page.$eval('body', (b) => b.innerText.trim());
    check(`renders ${r}`, body.length > 40 && problems.length === 0, problems.join(' | '));
  }

  // UI-05: no horizontal overflow
  for (const w of [320, 390, 768, 1280]) {
    await page.setViewport({ width: w, height: 800 });
    for (const r of ['/', '/cars', `/cars/${slug}`, '/login']) {
      await go(r);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(`no overflow at ${w}px ${r}`, overflow <= 1, `overflow=${overflow}`);
    }
  }

  // UI-03: the focus ring is visible on the first controls of the sign-in form
  await page.setViewport({ width: 1366, height: 900 });
  await go('/login');
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    const style = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const s = getComputedStyle(el);
      return { tag: el.tagName, outline: s.outlineStyle + ' ' + s.outlineWidth, shadow: s.boxShadow, border: s.borderColor };
    });
    const visible = style && (style.shadow !== 'none' || (style.outline.includes('solid') && !style.outline.includes('0px')));
    check(`focus ring visible on tab ${i + 1}`, Boolean(visible), JSON.stringify(style));
  }

  await browser.close();
  console.log(fails === 0 ? 'UI AUDIT ALL GOOD' : `UI AUDIT FAILURES: ${fails}`);
  process.exit(fails === 0 ? 0 : 1);
})();
