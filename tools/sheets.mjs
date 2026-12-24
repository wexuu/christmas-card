// Character sheets for judging likenesses: node tools/sheets.mjs [outDir]
// Writes faces-sheet.png and creatures-sheet.png.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const OUT = process.argv[2] ?? fileURLToPath(new URL('../.agent/screenshots', import.meta.url));

/** Runs in the page. Each cell is [object id, camera position, target, field of view]. */
async function drawSheet({ cells, columns, cell }) {
  const load = (file) => import(new URL(file, location.href).href);
  const THREE = await load('vendor/three.module.js');
  const { Person } = await load('js/people.js');
  const { buildTung, buildBombardiro, buildTralalero } = await load('js/creatures.js');
  const cache = {};
  const make = (id) => {
    if (cache[id]) return cache[id];
    const [kind, expr] = id.split(':');
    const creature = { tung: buildTung, bombardiro: buildBombardiro, tralalero: buildTralalero }[kind];
    if (creature) {
      const object = creature();
      if (object.sign) object.sign.visible = false;
      cache[id] = object;
    } else {
      const person = new Person(kind);
      person.face(expr ?? 'normal');
      person.label.visible = false; // the point is to recognise them without it
      cache[id] = person.root;
    }
    return cache[id];
  };
  const canvas = document.createElement('canvas');
  const [w, h] = cell;
  const rows = Math.ceil(cells.length / columns);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w * columns, h * rows);
  renderer.setScissorTest(true);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3a4574');
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#857ca6', 2.3)); // same light as the arena
  const key = new THREE.DirectionalLight('#fff0d8', 2);
  key.position.set(3, 8, 7);
  scene.add(key);
  cells.forEach(([id, pos, target, fov], i) => {
    const object = make(id);
    scene.add(object);
    const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 100);
    camera.position.set(...pos);
    camera.lookAt(...target);
    const x = (i % columns) * w;
    const y = (rows - 1 - Math.floor(i / columns)) * h;
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
    scene.remove(object);
  });
  canvas.id = 'sheet';
  canvas.style.cssText = 'display:block';
  document.body.replaceChildren(canvas);
  document.body.style.cssText = 'overflow:visible';
}

const SHEETS = {
  'faces-sheet.png': {
    columns: 3,
    cell: [560, 600],
    cells: [
      ['kaczynski', [0, 2.35, 5], [0, 2.3, 0], 17],
      ['tusk', [0, 2.98, 5], [0, 2.96, 0], 18],
      ['najman', [0, 2.8, 5], [0, 2.75, 0], 17],
      ['kaczynski:happy', [2.2, 2.6, 4.5], [0, 2.3, 0], 18],
      ['tusk:hit', [-2.2, 3.2, 4.5], [0, 2.92, 0], 18],
      ['najman:happy', [2.2, 3.0, 4.5], [0, 2.75, 0], 18],
      ['kaczynski', [1.2, 2.2, 8], [0, 1.7, 0], 28],
      ['tusk', [-1.2, 2.2, 8], [0, 1.7, 0], 28],
      ['najman', [1.2, 2.2, 8], [0, 1.7, 0], 28],
    ],
  },
  'creatures-sheet.png': {
    columns: 3,
    cell: [560, 520],
    cells: [
      ['tung', [0, 2.2, 9], [0, 1.9, 0], 28],
      ['bombardiro', [9, 1.5, 8], [0, 0, 0.6], 42],
      ['tralalero', [4.5, 2.4, 5], [0, 1.5, 0], 36],
      ['tung', [4, 2.6, 8], [0, 1.9, 0], 28],
      ['bombardiro', [2, -7, 9], [0, 0, 0.6], 42],
      ['tralalero', [0, 2.2, 7], [0, 1.5, 0], 36],
      ['tung', [0, 3, 4], [0, 2.85, 0], 24],
      ['bombardiro', [11, 0.5, 0.5], [0, 0, 0.5], 48],
      ['tralalero', [7, 1.8, 0], [0, 1.5, 0], 36],
    ],
  },
};

const server = await serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(Object.entries(SHEETS).map(async ([file, sheet]) => {
  const page = await browser.newPage({ viewport: { width: 1700, height: 1850 } });
  page.on('pageerror', (e) => console.log(file, 'PAGE ERROR', e.message));
  await page.goto(server.url);
  await page.evaluate(drawSheet, sheet);
  await page.locator('#sheet').screenshot({ path: `${OUT}/${file}` });
}));
await browser.close();
server.close();
