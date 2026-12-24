// Regenerates the link preview image: node tools/og.mjs
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const server = await serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${server.url}?dla=Ciebie&freeze=1&t=18.4`);
await page.waitForSelector('body[data-beat]');
await page.evaluate(() => {
  document.querySelector('#mute').style.display = 'none';
  const caption = document.querySelector('#caption');
  caption.textContent = 'Wesołych Świąt!';
  caption.style.cssText = 'top:auto;bottom:5%;left:0;right:0;font-size:104px';
});
await page.waitForTimeout(900);
await page.screenshot({ path: fileURLToPath(new URL('../og.jpg', import.meta.url)), type: 'jpeg', quality: 86 });
await browser.close();
server.close();
