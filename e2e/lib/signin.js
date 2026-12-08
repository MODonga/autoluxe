// Signs in through the real form.
//
// A cold runner can serve the page before React has hydrated. Typing into a controlled input at that
// moment is undone by the hydration render, the click then submits an empty form, the client-side
// validation stops the submit and nothing navigates. So: wait for the form, type, click, and retry.
// Every miss prints the page text, so a genuine login failure is still visible in the log.
// `until` names a screen that counts as a successful stop, for suites where the password alone
// is supposed to land on the two-step challenge rather than on the page behind it.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function signIn(page, base, { email, password, next = '/', attempts = 3, until = null } = {}) {
  const misses = [];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    await page.goto(`${base}/login?next=${next}`, { waitUntil: 'networkidle0' });
    await page
      .waitForFunction(() => {
        const b = document.querySelector('button.btn-primary');
        return !!b && !b.disabled;
      }, { timeout: 20000 })
      .catch(() => {});
    await sleep(600);
    for (const sel of ['#email', '#password']) {
      await page.click(sel, { clickCount: 3 }).catch(() => {});
      await page.keyboard.press('Backspace').catch(() => {});
    }
    await page.type('#email', email);
    await page.type('#password', password);
    try {
      // A successful sign-in either navigates or stops on a screen the caller expected, such as
      // the two-step challenge. Without `until`, only navigation counts. The first true answer
      // wins; false only when every candidate has come back false.
      const candidates = [
        page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }).then(() => true).catch(() => false),
      ];
      if (until) {
        candidates.push(page.waitForFunction(until, { timeout: 20000 }).then(() => true).catch(() => false));
      }
      const firstTrue = new Promise((resolve) => {
        let remaining = candidates.length;
        for (const c of candidates) {
          c.then((v) => { if (v) resolve(true); else if (--remaining === 0) resolve(false); });
        }
      });
      await page.click('button.btn-primary');
      if (await firstTrue) return true;
      throw new Error('no navigation and no expected screen');
    } catch (e) {
      const text = await page
        .evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200))
        .catch(() => '');
      misses.push(`${String(e).split('\n')[0]} | page says: ${text}`);
      await sleep(1200);
    }
  }
  console.log(`sign-in did not navigate after ${attempts} attempts: ${misses.join(' || ')}`);
  return false;
}

// A submit button stays disabled until its form has hydrated, so a click has to wait for it.
async function waitEnabled(page, selector, timeout = 20000) {
  await page.waitForFunction(
    (s) => { const el = document.querySelector(s); return !!el && !el.disabled; },
    { timeout },
    selector,
  );
}

module.exports = { signIn, waitEnabled };
