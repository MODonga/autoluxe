// UI quality pass: walks every page at 1280 and 390 and reports the machine-checkable items of
// the 14-point checklist. Items that need a human eye (hierarchy, spacing rhythm, copy) are left
// to the reviewer; everything here is measured, not guessed.
// Usage: node e2e/ui-quality.js [--shots DIR]
const puppeteer = require('puppeteer-core');
const { signIn } = require('./lib/signin');
const fs = require('fs');

const BASE = 'http://127.0.0.1:3000';
const API = 'http://127.0.0.1:8000/api/v1';
const CHROME = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : '/usr/bin/google-chrome-stable');
const shotArg = process.argv.indexOf('--shots');
const SHOTS = shotArg > -1 ? process.argv[shotArg + 1] : '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const AXE = require('path').join(__dirname, '..', 'frontend', 'node_modules', 'axe-core', 'axe.min.js');

const CUSTOMER = { email: 'customer@autoluxe.test', password: 'Customer#Pass2026' };
const ADMIN = { email: 'admin@autoluxe.test', password: 'Admin#Pass2026' };

// In-page measurement. Returns raw numbers only; the thresholds live below so they are readable.
async function measure(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const lum = (c) => {
      const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      const a = m[4] === undefined ? 1 : Number(m[4]);
      if (a === 0) return null;
      const f = (v) => { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(Number(m[1])) + 0.7152 * f(Number(m[2])) + 0.0722 * f(Number(m[3]));
    };
    const bgOf = (el) => {
      let n = el;
      while (n && n !== document.documentElement) {
        const c = getComputedStyle(n).backgroundColor;
        if (c && !/rgba\(0, 0, 0, 0\)/.test(c) && !/transparent/.test(c)) return c;
        n = n.parentElement;
      }
      return getComputedStyle(body).backgroundColor;
    };

    // contrast over visible text nodes, sampled to keep it fast
    const texts = [...document.querySelectorAll('p,h1,h2,h3,h4,span,a,button,label,li,td,th,small')]
      .filter((e) => e.offsetParent !== null && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1))
      .slice(0, 220);
    let contrastChecked = 0, contrastLow = [];
    for (const el of texts) {
      const cs = getComputedStyle(el);
      const fg = lum(cs.color), bg = lum(bgOf(el));
      if (fg === null || bg === null) continue;
      const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      contrastChecked++;
      if (ratio < (large ? 3 : 4.5)) contrastLow.push({ text: el.textContent.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, size, weight });
    }

    // focus ring: focus the first three focusable elements and read what changes
    const focusables = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')]
      .filter((e) => e.offsetParent !== null);
    const focusRings = focusables.slice(0, 3).map((el) => {
      el.focus();
      const cs = getComputedStyle(el);
      return { outline: cs.outlineStyle + ' ' + cs.outlineWidth, shadow: cs.boxShadow === 'none' ? 'none' : 'set' };
    });

    const imgs = [...document.images];
    const fonts = new Set();
    ['body', 'h1', 'p', 'button'].forEach((sel) => { const e = document.querySelector(sel); if (e) fonts.add(getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim()); });

    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => ({ tag: h.tagName, text: h.textContent.trim().slice(0, 60) }));
    const skips = [];
    for (let i = 1; i < headings.length; i++) {
      const a = Number(headings[i - 1].tag[1]), b = Number(headings[i].tag[1]);
      if (b - a > 1) skips.push(headings[i - 1].tag + ' -> ' + headings[i].tag);
    }

    return {
      overflow: Math.max(0, doc.scrollWidth - window.innerWidth),
      h1: document.querySelectorAll('h1').length,
      title: (document.title || '').trim().length,
      metaDescription: (document.querySelector('meta[name="description"]')?.content || '').trim().length,
      imgs: imgs.length,
      imgsNoAlt: imgs.filter((i) => !i.hasAttribute('alt')).length,
      imgsNoDims: imgs.filter((i) => !(i.getAttribute('width') && i.getAttribute('height'))).length,
      fonts: [...fonts],
      contrastChecked, contrastLow: contrastLow.slice(0, 6), contrastLowCount: contrastLow.length,
      focusRings,
      focusable: focusables.length,
      headingSkips: skips.slice(0, 4),
      lang: doc.getAttribute('lang') || '',
      inputsWithoutLabel: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')]
        .filter((e) => e.offsetParent !== null && e.tabIndex !== -1 && e.getAttribute('aria-hidden') !== 'true')
        .filter((e) => !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !(e.id && document.querySelector(`label[for="${e.id}"]`)) && !e.closest('label')).length,
      buttonsWithoutText: [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.textContent.trim() && !b.getAttribute('aria-label')).length,
    };
  });
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 4\d\d/.test(m.text())) problems.push('console: ' + m.text()); });

  const go = async (u) => { for (let i = 0; ; i++) { try { return await page.goto(BASE + u, { waitUntil: 'networkidle0' }); } catch (e) { if (i >= 2) throw e; await sleep(500); } } };
  const login = async (who, next = '/') => {
    const ok = await signIn(page, BASE, { email: who.email, password: who.password, next });
    if (!ok) throw new Error('could not sign in as ' + who.email);
    await sleep(800);
  };

  const slug = await fetch(`${API}/cars?per_page=1`).then((r) => r.json()).then((d) => d.data[0].slug);
  const rows = [];
  let session = null;
  const only = (() => { const i = process.argv.indexOf('--only'); return i > -1 ? process.argv[i + 1].split(',') : null; })();
  // /favorites only means something with a saved car in it: on an empty page there is no card under
  // the h1, so a heading skip or a card-level contrast problem goes unseen. Save one as the customer
  // through the UI before the walk, and only when that page is in scope.
  if (!only || only.includes("favorites")) {
    await login(CUSTOMER, "/favorites");
    await go("/cars");
    await page.evaluate(() => { const b = document.querySelector("[data-car]"); if (b) b.click(); });
    await sleep(1500);
  }

  const capture = async (name, path, auth) => {
    if (only && !only.includes(name)) return;
    for (const width of [1280, 390]) {
      await page.setViewport({ width, height: width === 390 ? 844 : 900, deviceScaleFactor: 1 });
      if (auth !== session) {
        if (auth) await login(auth === 'admin' ? ADMIN : CUSTOMER, path);
        session = auth;
      }
      await go(path);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(350);
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(250);
      const m = await measure(page);
      // axe: the WCAG 2.1 A and AA rules, on the real rendered page.
      await page.addScriptTag({ path: AXE });
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
      });
      m.axe = axe;
      m.axeNodes = axe.reduce((n, v) => n + v.nodes, 0);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}-${width}.png`, fullPage: false }); }
      rows.push({ page: name, path, width, ...m });
    }
  };

  await capture('home', '/', null);
  await capture('cars', '/cars', null);
  await capture('car-detail', '/cars/' + slug, null);
  const slug2 = await fetch(`${API}/cars?per_page=2`).then((r) => r.json()).then((d) => d.data[1].slug);
  await capture('compare', '/compare?cars=' + slug + ',' + slug2, null);
  await capture('compare-empty', '/compare', null);
  await capture('login', '/login', null);
  await capture('register', '/register', null);
  await capture('contact', '/contact', null);
  await capture('photo-credits', '/photo-credits', null);
  await capture('checkout', '/checkout/' + slug, 'customer');
  await capture('favorites', '/favorites', 'customer');
  await capture('orders', '/orders', 'customer');
  await capture('test-drives', '/test-drives', 'customer');
  await capture('admin', '/admin', 'admin');
  await capture('admin-cars', '/admin/cars', 'admin');
  await capture('admin-orders', '/admin/orders', 'admin');
  await capture('admin-inquiries', '/admin/inquiries', 'admin');
  await capture('admin-security', '/admin/security', 'admin');

  // a 404 page is a page too
  if (!only || only.includes('not-found')) for (const width of [1280, 390]) {
    await page.setViewport({ width, height: width === 390 ? 844 : 900 });
    await go('/does-not-exist');
    const m = await measure(page);
    await page.addScriptTag({ path: AXE });
    m.axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
    });
    m.axeNodes = m.axe.reduce((n, v) => n + v.nodes, 0);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/not-found-${width}.png` });
    rows.push({ page: 'not-found', path: '/does-not-exist', width, ...m });
  }

  // checklist verdicts, one line per page and width
  const verdicts = rows.map((r) => {
    const v = {};
    v['2 typography'] = r.fonts.length <= 2;
    v['5 responsive'] = r.overflow <= 1;
    v['11 focus'] = r.focusRings.length > 0 && r.focusRings.every((f) => !/none/.test(f.outline.split(' ')[0]) || f.shadow === 'set');
    v['11 labels'] = r.inputsWithoutLabel === 0 && r.buttonsWithoutText === 0;
    v['11 contrast'] = r.contrastLowCount === 0;
    v['11 alt'] = r.imgsNoAlt === 0;
    v['12 img dims'] = r.imgsNoDims === 0;
    v['13 seo'] = r.h1 === 1 && r.title > 10 && r.metaDescription > 40;
    v['13 headings'] = r.headingSkips.length === 0 && r.lang === 'en';
    v['11 axe'] = (r.axeNodes ?? 0) === 0;
    return { ...r, verdicts: v, failed: Object.entries(v).filter(([, ok]) => !ok).map(([k]) => k) };
  });

  fs.writeFileSync('/tmp/ui-quality.json', JSON.stringify(verdicts, null, 1));
  for (const r of verdicts) {
    const axeList = r.axe ?? [];
    const axeDetail = axeList.length ? ' [' + axeList.map((a) => a.id + 'x' + a.nodes).join(' ') + ']' : '';
    console.log(`${r.failed.length ? 'FAIL' : 'PASS'} ${r.page} @${r.width}${r.failed.length ? ' :: ' + r.failed.join(', ') : ''}${axeDetail}`);
  }
  console.log('pages:', new Set(verdicts.map((r) => r.page)).size, 'checks:', verdicts.length * 10, 'failed checks:', verdicts.reduce((n, r) => n + r.failed.length, 0));
  console.log('browser problems:', problems.length ? problems.slice(0, 5).join(' | ') : 'none');
  const failed = verdicts.reduce((n, r) => n + r.failed.length, 0);
  if (failed > 0 || problems.length > 0) process.exitCode = 1;
  await browser.close();
})();
