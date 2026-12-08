// Signs in through the real form.
//
// A cold runner can serve the page before React has hydrated. Typing into a controlled input at that
// moment is undone by the hydration render, the click then submits an empty form, the client-side
// validation stops the submit and nothing navigates. So: wait for the form, type, click, and retry.
// Every miss prints the page text, so a genuine login failure is still visible in the log.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function signIn(page, base, { email, password, next = '/', attempts = 3 } = {}) {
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
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }),
        page.click('button.btn-primary'),
      ]);
      return true;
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

module.exports = { signIn };
