const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--hide-scrollbars'],
  });
  const page = await browser.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
  await sleep(2200);
  await page.screenshot({ path: '/downloads/light-home-desktop.png' });
  const href = await page.$eval('a[href^="/cars/"]', (a) => a.getAttribute('href')).catch(() => null);

  await page.goto('http://localhost:3000/cars', { waitUntil: 'networkidle0' });
  await sleep(1500);
  await page.screenshot({ path: '/downloads/light-listing-desktop.png' });

  if (href) {
    await page.goto('http://localhost:3000' + href, { waitUntil: 'networkidle0' });
    await sleep(1800);
    await page.screenshot({ path: '/downloads/light-detail-desktop.png' });
  }

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
  await sleep(1800);
  await page.screenshot({ path: '/downloads/light-home-mobile.png' });
  if (href) {
    await page.goto('http://localhost:3000' + href, { waitUntil: 'networkidle0' });
    await sleep(1600);
    await page.screenshot({ path: '/downloads/light-detail-mobile.png' });
  }

  console.log('SLUG', href);
  console.log('CONSOLE_ERRORS', JSON.stringify(errs));
  await browser.close();
})();
