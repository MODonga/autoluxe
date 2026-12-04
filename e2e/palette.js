const puppeteer = require('puppeteer-core');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 60-30-10: --bg is the 60% canvas, --surface the 30% support, --accent the 10%
// reserved for the primary call to action. Prices, badges and the header CTA are neutral.
const P = {
  a: {
    name: '1-graphite-coral',
    bg: '#0E1013', surface: '#16191E', surface2: '#1E222A', line: '#2A2F38',
    fg: '#F2F3F5', muted: '#9AA1AC', accent: '#F0603F', accent2: '#FF7A5A',
    on: '#14100E', glass: 'rgba(22,25,30,.78)', glow: 'rgba(240,96,63,.13)', photo: '0 50px 90px -30px rgba(0,0,0,.95)',
  },
  b: {
    name: '2-navy-amber',
    bg: '#172438', surface: '#1E2E45', surface2: '#26374F', line: '#33465F',
    fg: '#F3F5F8', muted: '#A3B0C2', accent: '#F2B33D', accent2: '#FFC65C',
    on: '#20180A', glass: 'rgba(30,46,69,.78)', glow: 'rgba(242,179,61,.12)', photo: '0 50px 90px -30px rgba(0,0,0,.75)',
  },
  c: {
    name: '3-bone-forest',
    bg: '#F4F3EF', surface: '#FFFFFF', surface2: '#EDECE6', line: '#DAD7CE',
    fg: '#14171B', muted: '#5A626D', accent: '#1E6B52', accent2: '#17553F',
    on: '#FFFFFF', glass: 'rgba(255,255,255,.85)', glow: 'rgba(30,107,82,.09)', photo: '0 30px 60px -32px rgba(20,23,27,.38)',
  },
};

const css = (p) => `
:root{--bg:${p.bg};--surface:${p.surface};--surface-2:${p.surface2};--line:${p.line};--fg:${p.fg};--muted:${p.muted};--accent:${p.accent};--accent-2:${p.accent2};}
body{background:var(--bg);color:var(--fg);}
.card{background:linear-gradient(180deg,var(--surface),var(--bg));border-color:var(--line);}
.glass{background:${p.glass};border-color:var(--line);}
.gold-text{color:var(--fg) !important;}
.bg-accent{background:var(--surface-2) !important;color:var(--fg) !important;}
.btn-primary{background:var(--accent);color:${p.on};box-shadow:0 12px 24px -18px rgba(0,0,0,.6);}
.btn-primary:hover{background:${p.accent2};color:${p.on};}
.btn-ghost{background:transparent;border-color:var(--line);color:var(--fg);}
.btn-ghost:hover{background:var(--surface-2);border-color:var(--muted);}
header .btn-primary{background:transparent;color:var(--fg);box-shadow:inset 0 0 0 1px var(--line);}
header .btn-primary:hover{background:var(--surface-2);color:var(--fg);}
::selection{background:var(--accent);color:${p.on};}
:focus-visible{outline-color:var(--accent);}
img.rounded-lg{box-shadow:${p.photo} !important;}
section > div.pointer-events-none{background:radial-gradient(85% 55% at 50% -15%, ${p.glow}, transparent 72%) !important;}
`;

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--hide-scrollbars'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle0' });
  await sleep(2200);
  for (const key of Object.keys(P)) {
    const p = P[key];
    const handle = await page.addStyleTag({ content: css(p) });
    await sleep(350);
    await page.screenshot({ path: `/downloads/opt-${p.name}.png` });
    await handle.evaluate((n) => n.remove());
    await sleep(150);
  }
  await browser.close();
  console.log('SHOTS_DONE');
})();
