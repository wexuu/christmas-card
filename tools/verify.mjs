// End-to-end checks in headless Chromium: npm run verify
// Screenshots go to .agent/screenshots/. Takes a bit over a minute, because one
// check watches the whole show in real time.
import { chromium } from 'playwright';
import { mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const OUT = fileURLToPath(new URL('../.agent/screenshots/', import.meta.url));
await rm(OUT, { recursive: true, force: true }); // no stale pictures from earlier versions
await mkdir(OUT, { recursive: true });
const server = await serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 720 };
let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail === '' ? '' : `  [${detail}]`}`);
};

const problems = [];
/** Opens the page and records every error except the optional face images. */
async function open(query, options = {}, setup) {
  const context = await browser.newContext({ viewport: PHONE, ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${query}: ${e.message}`));
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/\/faces\/\w+\.png/.test(m.location().url)
      && !/GPU stall|GL Driver Message/.test(m.text())) problems.push(`${query}: ${m.text()}`);
  });
  page.on('request', (r) => {
    if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) problems.push(`external request: ${r.url()}`);
  });
  page.on('dialog', (d) => { problems.push(`script dialog: ${d.message()}`); d.dismiss(); });
  await setup?.(page, context);
  await page.goto(server.url + query);
  return page;
}
const state = (page, value, timeout = 20000) => page.waitForSelector(`body[data-state=${value}]`, { timeout });
const greeting = (page) => page.locator('#welcome h1').innerText().then((s) => s.replace(/\s+/g, ' '));

async function realTimeRun() {
  // Small viewport: software rendering is slow and the clock caps long frames
  const page = await open('?dla=Ola', { viewport: { width: 200, height: 420 } });
  await state(page, 'welcome');
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !document.body.dataset.beat), 'nothing plays before START');
  const started = Date.now();
  await page.click('#start');
  await state(page, 'playing');
  check(true, 'START begins the animation');
  await page.evaluate(() => {
    window.seen = [];
    new MutationObserver(() => {
      const { beat } = document.body.dataset;
      if (window.seen.at(-1) !== beat) window.seen.push(beat);
    }).observe(document.body, { attributes: true });
  });
  await page.waitForTimeout(1500);
  await page.click('#mute');
  check(await page.getAttribute('#mute', 'aria-pressed') === 'true', 'mute button toggles');
  await page.click('#mute');
  await state(page, 'finished', 150000);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const seen = await page.evaluate(() => window.seen);
  check(seen.length === 15 && seen.at(-1) === 'finale', 'played from START to the finale in real time', `${seconds} s, ${seen.length} beats`);
  await page.waitForTimeout(700);
  await page.click('#replay');
  await state(page, 'playing');
  await page.waitForFunction(() => document.body.dataset.beat === 'intro');
  check(true, '"Jeszcze raz" restarts the show');
  await page.context().close();
}

async function names() {
  const cases = [
    ['', 'Wesołych Świąt!', 'missing name: plain greeting'],
    ['?dla=', 'Wesołych Świąt!', 'empty name: plain greeting'],
    ['?dla=%20%20', 'Wesołych Świąt!', 'blank name: plain greeting'],
    ['?dla=%E2%80%8B%E2%80%8D', 'Wesołych Świąt!', 'invisible characters: plain greeting'],
    ['?dla=Za%C5%BC%C3%B3%C5%82%C4%87%20G%C4%99%C5%9Bl%C4%85', 'Wesołych Świąt, Zażółć Gęślą!', 'Polish letters'],
    ['?dla=<img src=x onerror=alert(1)>', 'Wesołych Świąt, <img src=x onerror=alert!', 'HTML stays text, cut at 24 characters'],
    [`?dla=${encodeURIComponent('Zosia 👩‍👩‍👧 🎄')}`, 'Wesołych Świąt, Zosia 👩‍👩‍👧 🎄!', 'emoji'],
    [`?dla=${'W'.repeat(80)}`, `Wesołych Świąt, ${'W'.repeat(24)}!`, 'long name is capped'],
  ];
  for (const [query, expected, label] of cases) {
    const page = await open(query);
    await state(page, 'welcome');
    const text = await greeting(page);
    check(text === expected && await page.title() === expected, `${label} (heading and title)`, text);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(!overflow && await page.locator('#welcome img').count() === 0, `  no overflow, no injected element`);
    if (query.includes('onerror')) await page.screenshot({ path: `${OUT}name-html.png` });
    if (query.includes('%C5%BC')) await page.screenshot({ path: `${OUT}name-polish.png` });
    await page.context().close();
  }
}

/** Opens the finale and lists every text drawn on the 3D models' canvases. */
async function finaleTexts(query) {
  const page = await open(`?${query}t=64&freeze=1`, {}, (p) => p.addInitScript(() => {
    window.drawn = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      window.drawn.push(String(text));
      return original.call(this, text, ...rest);
    };
  }));
  await state(page, 'finished');
  await page.waitForTimeout(900);
  const drawn = await page.evaluate(() => window.drawn);
  const wishes = (await page.locator('#wishes').innerText()).replace(/\s+/g, ' ');
  return { page, drawn, wishes };
}

async function noName() {
  const welcome = await open('');
  await state(welcome, 'welcome');
  await welcome.waitForTimeout(500);
  await welcome.screenshot({ path: `${OUT}phone-noname-start.png` });
  await welcome.context().close();

  const { page, drawn, wishes } = await finaleTexts('');
  await page.screenshot({ path: `${OUT}phone-noname-finale.png` });
  check(wishes.startsWith('Wesołych Świąt! Zdrowia'), 'no name: wishes address nobody', wishes.slice(0, 40));
  const wanted = ['WSZYSTKIEGO DOBREGO!', 'GOŚĆ', 'DLA', 'CIEBIE', 'MIEJSCE DLA', 'GOŚCIA'];
  const missing = wanted.filter((text) => !drawn.includes(text));
  check(missing.length === 0, 'no name: scene shows the neutral texts', missing.join());
  const bad = [...drawn, wishes, await page.title()].filter((text) => !text.trim() || /grubas|undefined|null|:\s*$|, ?!/i.test(text));
  check(bad.length === 0, 'no name: no default name, empty label or "undefined"', bad.join(' | '));
  await page.context().close();

  const named = await finaleTexts('dla=Ola&');
  check(named.wishes.startsWith('Wesołych Świąt, Ola! Zdrowia'), 'with a name: wishes use it', named.wishes.slice(0, 40));
  const uses = named.drawn.filter((text) => text === 'Ola').length;
  check(uses === 3 && named.drawn.includes('SPECJALNIE DLA: Ola') && !wanted.some((text) => named.drawn.includes(text)),
    'with a name: belt, presents, place card and LED screen use it');
  await named.page.context().close();
}

async function sharing() {
  const page = await open('', {}, async (p, context) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await p.addInitScript(() => { navigator.share = async (data) => { window.shared = data; }; });
  });
  await state(page, 'welcome');
  await page.click('#welcome .open-share');
  for (const blank of ['', '   ']) {
    await page.fill('#share-name', blank);
    await page.click('#share-copy');
    await page.waitForFunction(() => document.querySelector('#share-status').textContent !== '');
    const bare = await page.evaluate(() => navigator.clipboard.readText());
    check(bare === server.url, `link for "${blank}" stays clean`, bare);
  }
  await page.fill('#share-name', 'Żaneta & Łoś');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}phone-share.png` });
  const expected = `${server.url}?dla=%C5%BBaneta+%26+%C5%81o%C5%9B`;
  await page.click('#share-copy');
  await page.waitForFunction(() => document.querySelector('#share-status').textContent !== '');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  check(copied === expected, 'copied link', copied);
  await page.click('#share-send');
  const shared = await page.evaluate(() => window.shared?.url);
  check(shared === expected, 'Web Share API gets the same link (stubbed)');
  await page.goto(copied);
  await state(page, 'welcome');
  check(await greeting(page) === 'Wesołych Świąt, Żaneta & Łoś!', 'the shared link opens with the right name');
  await page.context().close();
}

async function fallbacks() {
  const plain = await open('?dla=Ola', {}, (p) => p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type.startsWith('webgl') ? null : original.call(this, type, ...rest);
    };
  }));
  await state(plain, 'plain');
  check(await plain.locator('#wishes h2').isVisible(), 'without WebGL the wishes show as a plain page');
  await plain.screenshot({ path: `${OUT}phone-no-webgl.png` });
  await plain.context().close();

  const calm = await open('?dla=Grubas&t=36&freeze=1', { reducedMotion: 'reduce' });
  await calm.waitForSelector('body[data-beat]');
  check(await calm.evaluate(() => window.card.stage.calm), 'prefers-reduced-motion is picked up');
  await calm.setViewportSize({ width: 844, height: 390 });
  await calm.waitForTimeout(600);
  const aspect = await calm.evaluate(() => window.card.stage.camera.aspect);
  check(Math.abs(aspect - 844 / 390) < 0.01, 'rotation to landscape resizes the scene');
  await calm.context().close();
}

/** During the show only the caption, name banner and mute button lie over the scene. */
async function overlays() {
  const page = await open('?dla=Ola&t=0&freeze=1');
  await page.waitForSelector('body[data-beat]');
  const found = await page.evaluate(() => {
    const { timeline } = window.card;
    const hud = [...document.querySelector('#hud').children].map((el) => el.id).join();
    const beats = timeline.beats.filter((b) => 'chat' in b || 'subtitles' in b).map((b) => b.id).join();
    const silent = timeline.beats.filter((b) => !b.captions && !b.banners && !b.id.startsWith('card-')).map((b) => b.id).join();
    return { hud, beats, silent };
  });
  check(found.hud === 'caption,banner', 'overlay holds only the caption and the name banner', found.hud);
  check(found.beats === '', 'no beat carries chat or subtitle data', found.beats);
  check(found.silent === '', 'every beat has a caption, a banner or a round card', found.silent);
  const texts = new Set();
  for (let t = 0.5; t < 57.5; t += 1) {
    await page.evaluate((time) => {
      window.card.timeline.seek(time);
      return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, t);
    texts.add((await page.locator('body').innerText()).replace(/\s+/g, ' ').trim());
  }
  const bad = [...texts].filter((text) => /widzów|NA ŻYWO|ciocia_|wujek_|undefined/i.test(text));
  check(texts.size > 10 && bad.length === 0, 'no chat, subtitles or viewer badge at any second of the show', bad[0] ?? `${texts.size} different texts`);
  await page.context().close();
}

/** Every text a viewer can read or hear must belong to the one story. */
async function story() {
  const { page, drawn } = await finaleTexts('');
  const texts = await page.evaluate(() => {
    const { beats } = window.card.timeline;
    const meta = [...document.querySelectorAll('meta[name=description], meta[property^="og:"]')]
      .filter((el) => !/url|image$|width|height|type|locale/.test(el.getAttribute('property') ?? ''));
    return {
      beats: beats.flatMap((b) => [
        b.screen,
        ...(b.captions ?? []).map((c) => c[2]),
        ...(b.banners ?? []).flatMap((c) => c.slice(3)),
        ...(b.sounds ?? []).filter((c) => c[1] === 'say').map((c) => c[2]),
      ]),
      page: [...document.querySelectorAll('h1, h2, p, button, title')].map((el) => el.textContent).concat(meta.map((el) => el.content)),
      busy: beats.filter((b) => (b.captions ?? []).length + (b.banners ?? []).length > 1).map((b) => b.id),
    };
  });
  const all = [...drawn, ...texts.beats, ...texts.page];
  const stray = all.filter((text) => /rodzyn|sernik|cebul|barszcz|igie[łl]|na żywo/i.test(text));
  check(stray.length === 0, 'story: no leftovers from the old jokes', stray.join(' | '));
  const numbers = all.filter((text) => (text.match(/\d+/g) ?? []).some((n) => n !== '67'));
  check(numbers.length === 0, 'story: 67 is the only number', numbers.join(' | '));
  check(texts.busy.length === 0, 'story: at most one headline per beat', texts.busy.join());
  await page.context().close();
}

async function landscape() {
  const page = await open('', { viewport: { width: 844, height: 390 } });
  for (const [id, t] of [['intro', 4], ['kaczynski', 7], ['karp', 27], ['finale', 64]]) {
    await page.goto(`${server.url}?dla=Grubas&freeze=1&t=${t}`);
    await page.waitForSelector('body[data-beat]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}landscape-${id}.png` });
  }
  const fits = await page.evaluate(() => {
    const card = document.querySelector('#wishes');
    const mute = document.querySelector('#mute').getBoundingClientRect();
    return card.scrollHeight <= card.clientHeight && card.getBoundingClientRect().right <= mute.left;
  });
  check(fits, 'landscape: wishes card fits without scrolling and clears the mute button');
  await page.context().close();
}

async function faceOverride() {
  // Pretend faces/najman.png exists by answering that one request with another picture
  const page = await open('?t=13&freeze=1', {}, (p) => p.route('**/faces/najman.png', (route) => route.fulfill({
    path: fileURLToPath(new URL('../og.jpg', import.meta.url)), contentType: 'image/jpeg',
  })));
  await page.waitForSelector('body[data-beat]');
  await page.waitForTimeout(800);
  const [najman, tusk] = await page.evaluate(() => ['N', 'T'].map((who) => {
    const { normal, happy } = window.card.stage[who].faces;
    return normal.image.toDataURL() === happy.image.toDataURL();
  }));
  check(najman && !tusk, 'an image in faces/ replaces only that face');
  await page.context().close();
}

async function screenshots(label, viewport) {
  const moments = {
    intro: 4, kaczynski: 6.6, tusk: 9.8, najman: 13, 'runda-pierogi': 15.6, pierogi: 18.15, 'pierogi-stop': 20.5,
    karp: 25.25, 'karp-stop': 27.6, eskorta: 30.35, bombardiro: 35.8, prezenty: 37.8, oplatek: 42.95, 'oplatek-stop': 45,
    remis: 49, scierka: 52.6, finale: 64,
  };
  const page = await open('?dla=Grubas', { viewport });
  await state(page, 'welcome');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}${label}-00-start.png` });
  const cost = { calls: 0, triangles: 0 };
  let n = 1;
  for (const [id, t] of Object.entries(moments)) {
    await page.goto(`${server.url}?dla=Grubas&freeze=1&t=${t}`);
    await page.waitForSelector('body[data-beat]');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}${label}-${String(n++).padStart(2, '0')}-${id}.png` });
    const { calls, triangles } = await page.evaluate(() => window.card.stage.renderer.info.render);
    cost.calls = Math.max(cost.calls, calls);
    cost.triangles = Math.max(cost.triangles, triangles);
  }
  check(cost.calls < 150, `${label}: render cost stays modest`, `max ${cost.calls} draw calls, ${cost.triangles} triangles`);
  await page.context().close();
}

try {
  // Three lanes in parallel; the real-time run sets the total duration
  await Promise.all([
    realTimeRun(),
    (async () => {
      await names();
      await overlays();
      await story();
      await screenshots('phone', PHONE);
    })(),
    (async () => {
      await noName();
      await sharing();
      await fallbacks();
      await faceOverride();
      await landscape();
      await screenshots('desktop', DESKTOP);
    })(),
  ]);
  check(problems.length === 0, 'no console errors, external requests or script dialogs', problems.join(' | '));
} catch (error) {
  failures++;
  console.log('FAIL ', error.message, problems.join(' | '));
} finally {
  await browser.close();
  server.close();
}
console.log(failures ? `${failures} failed` : 'All checks passed');
process.exitCode = failures ? 1 : 0;
