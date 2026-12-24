// Contact sheet of chosen moments:
//   node tools/shots.mjs <phone|desktop|landscape> <sheet.jpg> <t> [t...]
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const [size, out, ...times] = process.argv.slice(2);
const viewport = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 720 },
  landscape: { width: 844, height: 390 },
}[size];
const server = await serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const shots = new Array(times.length);
let next = 0;

async function worker() {
  while (next < times.length) {
    const i = next++;
    const page = await browser.newPage({ viewport });
    page.once('pageerror', (e) => console.log(times[i], 'PAGE ERROR', e.message)); // first one only: it repeats every frame
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.location().url.includes('/faces/')) console.log(times[i], m.text());
    });
    await page.goto(`${server.url}?dla=Ciocia%20Basia&freeze=1&t=${times[i]}`);
    await page.waitForSelector('body[data-beat]', { timeout: 8000 });
    await page.waitForTimeout(900);
    shots[i] = (await page.screenshot({ type: 'jpeg', quality: 85 })).toString('base64');
    await page.close();
  }
}
await Promise.all([worker(), worker(), worker()]);

const columns = size === 'phone' ? 5 : 3;
const sheet = await browser.newPage({ viewport: { width: size === 'phone' ? 1950 : 1920, height: 800 } });
await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${columns},1fr)">${
  shots.map((s) => `<img style="width:100%" src="data:image/jpeg;base64,${s}">`).join('')}`);
await sheet.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 85 });
await browser.close();
server.close();
