// Browser check for admin two-factor authentication: enrol, sign in with a code, refuse a
// wrong code, turn it off with password + code, then sign in with the password alone again.
const puppeteer = require('puppeteer-core');
const { signIn: signInAs } = require('./lib/signin');
const crypto = require('crypto');

const BASE = 'http://127.0.0.1:3000';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(s) {
  let bits = '';
  for (const ch of s.replace(/=+$/, '').toUpperCase()) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('bad base32');
    bits += i.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function totp(secret, at = Date.now()) {
  const counter = Math.floor(at / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest();
  const off = h[19] & 0x0f;
  const code = (((h[off] & 0x7f) << 24) | ((h[off + 1] & 0xff) << 16) | ((h[off + 2] & 0xff) << 8) | (h[off + 3] & 0xff)) % 1e6;
  return String(code).padStart(6, '0');
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1366, height: 950 });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));

  const authLog = [];
  page.on('response', async (r) => {
    if (r.url().includes('/api/auth/')) authLog.push(r.request().method() + ' ' + r.url().replace(BASE, '') + ' -> ' + r.status());
  });
  const path = () => new URL(page.url()).pathname;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const shotDir = require('node:path').join(__dirname, '..', 'docs', 'screens');
  require('node:fs').mkdirSync(shotDir, { recursive: true });
  const shot = async (n) => page.screenshot({ path: require('node:path').join(shotDir, `${n}.png`) });
  const log = (...a) => console.log(...a);
  const check = (ok, msg) => { if (!ok) process.exitCode = 1; log((ok ? 'PASS ' : 'FAIL ') + msg); };
  const clickText = (text) => page.evaluate((t) => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(t));
    if (!b) throw new Error('no button: ' + t);
    b.click();
  }, text);
  // After enrolment the password alone is supposed to stop on the two-step screen, so that stop is
  // an expected outcome, not a failed sign-in. Without this the helper retried it three times.
  const atTwoStep = () => /Two-step verification/i.test(document.body.innerText);
  const signIn = async () => {
    await signInAs(page, BASE, { email: 'admin@autoluxe.test', password: 'Admin#Pass2026', next: '/admin', until: atTwoStep });
    await sleep(600);
  };

  // 1. password-only sign-in while two-factor is off
  await signIn();
  check(path() === '/admin', 'admin signs in with the password while two-factor is off');

  // 2. enrol from the security page
  await page.goto(BASE + '/admin/security', { waitUntil: 'networkidle0' });
  await clickText('Turn on two-factor');
  await page.waitForSelector('[data-testid="setup-secret"]', { timeout: 15000 });
  const secret = (await page.$eval('[data-testid="setup-secret"]', (el) => el.textContent.trim()));
  check(/^[A-Z2-7]{32}$/.test(secret), 'setup shows a base32 setup key');
  const qrOk = await page.$eval('img[alt^="QR code"]', (el) => el.complete && el.naturalWidth > 100).catch(() => false);
  check(qrOk, 'QR code image renders');
  await shot('13-admin-2fa-setup');

  // 3. confirm with a code from the authenticator algorithm
  await page.type('#code', totp(secret));
  await clickText('Turn on two-factor');
  await page.waitForSelector('[data-testid="recovery-codes"]', { timeout: 15000 });
  const codes = await page.$$eval('[data-testid="recovery-codes"] li', (els) => els.map((e) => e.textContent.trim()));
  check(codes.length === 10, 'ten recovery codes are shown once');
  await shot('14-admin-2fa-recovery');
  await clickText('I have saved them');
  await sleep(500);
  const onText = await page.$eval('body', (b) => b.innerText);
  check(/On since/.test(onText), 'security page reports two-factor on');
  await shot('15-admin-2fa-on');

  // 4. password alone now stops at the code step
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
  await signIn();
  const heading = await page.$eval('h1', (h) => h.textContent);
  check(/Two-step verification/.test(heading), 'password alone stops at the two-step screen');
  check(path() === '/login', 'no session exists before the code');

  // 5. a wrong code is refused, on its own sign-in attempt
  await page.type('#code', '000000');
  await clickText('Verify and sign in');
  await page.waitForFunction(() => /not valid/i.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
  const afterWrong = await page.$eval('body', (b) => b.innerText);
  check(/not valid/i.test(afterWrong), 'a wrong code is refused');
  check(path() === '/login', 'a wrong code creates no session');
  check((await page.cookies()).length === 0, 'a wrong code sets no session cookie');

  // 6. a fresh attempt with a current code signs in
  await signIn();
  await page.type('#code', totp(secret));
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), clickText('Verify and sign in')]);
  await sleep(700);
  check(path() === '/admin', 'a current code completes the sign-in');
  check((await page.cookies()).length === 1, 'the session cookie is set only after the code');

  // 7. turn it off with password + code
  await page.goto(BASE + '/admin/security', { waitUntil: 'networkidle0' });
  check(path() === '/admin/security', 'security page loads for the signed-in admin');
  await page.type('#password', 'Admin#Pass2026');
  await page.type('#code', totp(secret));
  await clickText('Turn off two-factor');
  await page.waitForFunction(() => document.body.innerText.includes('Two-factor authentication is off'), { timeout: 15000 }).catch(() => {});
  const offText = await page.$eval('body', (b) => b.innerText);
  check(/Two-factor authentication is off/.test(offText), 'password plus code turns two-factor off');
  await shot('16-admin-2fa-off');

  // 8. password-only sign-in works again
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST' }));
  await signIn();
  check(path() === '/admin', 'sign-in is back to password only');

  log('auth calls:', JSON.stringify(authLog, null, 1));
  // The 422 from the deliberate wrong-code step is expected; everything else is a problem.
  const unique = [...new Set(problems)].filter((p) => !/422/.test(p));
  log('PROBLEMS:', JSON.stringify(unique, null, 1));
  if (unique.length) process.exitCode = 1;
  log(process.exitCode ? 'TWOFA FAILURES' : 'TWOFA ALL GOOD');
  await browser.close();
})().catch((e) => { console.error('TWOFA FAIL', e); process.exit(1); });
