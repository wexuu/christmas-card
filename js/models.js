// Procedural low-poly models. Forward is +z, feet are at y = 0.
import * as THREE from '../vendor/three.module.js';
import { Bag, canvasTexture, fitText, paint } from './util.js';

// ---------------------------------------------------------------- props

export function treeBag(bag = new Bag(), [x, y, z] = [0, 0, 0], s = 1) {
  bag.tube(0.1 * s, 0.1 * s, 0.35 * s, '#7a4a24', [x, y + 0.17 * s, z]);
  [[0.62, 0.7, 0.62], [0.48, 0.62, 1.02], [0.32, 0.55, 1.4]].forEach(([r, h, cy], i) => {
    bag.cone(r * s, h * s, i % 2 ? '#2f9a4b' : '#23803c', [x, y + cy * s, z]);
  });
  const colors = ['#ff3b3b', '#ffd23f', '#4fb3ff', '#ff7de0'];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const cy = 0.45 + i * 0.1;
    const r = 0.56 - i * 0.045;
    bag.ball(0.065 * s, colors[i % 4], [x + Math.cos(a) * r * s, y + cy * s, z + Math.sin(a) * r * s], undefined, 0);
  }
  bag.ball(0.13 * s, '#ffe45c', [x, y + 1.72 * s, z], undefined, 0);
  return bag;
}

/** Carp lying along +z, held by the tail at the origin. */
export function carpBag(bag = new Bag(), [x, y, z] = [0, 0, 0]) {
  bag.ball(0.42, '#c98f3a', [x, y, z + 0.95], [0.5, 0.85, 1.65]);
  bag.ball(0.3, '#f0cf85', [x, y - 0.12, z + 0.98], [0.55, 0.8, 1.7]);
  bag.box(0.08, 0.62, 0.3, '#a8662a', [x, y, z + 0.12]);
  bag.box(0.06, 0.3, 0.5, '#a8662a', [x, y + 0.38, z + 0.9]);
  for (const s of [-1, 1]) {
    bag.ball(0.09, '#fff', [x + s * 0.17, y + 0.12, z + 1.4], undefined, 0);
    bag.ball(0.05, '#111', [x + s * 0.24, y + 0.12, z + 1.43], undefined, 0);
  }
  bag.box(0.2, 0.08, 0.1, '#e58a7a', [x, y - 0.06, z + 1.64]);
  return bag;
}

export function pierogGeometry() {
  const bag = new Bag();
  bag.ball(0.3, '#f8e6ba', [0, 0, 0], [1.25, 0.6, 0.75]);
  // Crimped edge along one side
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    bag.ball(0.085, '#dfbf7c', [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.24], [1, 0.6, 1], 0);
  }
  return bag.geometry();
}

/** Chunky block digits: strokes are [x, y, w, h] on a 3 x 5 grid. */
function digit(bag, strokes, color, ox) {
  for (const [x, y, w, h] of strokes) bag.box(w, h, 0.7, color, [ox + x, y, 0]);
}
const SIX = [[0, 2, 3, 1], [-1, 0, 1, 5], [0, 0, 3, 1], [0, -2, 3, 1], [1, -1, 1, 3]];
const SEVEN = [[0, 2, 3, 1], [1, 0, 1, 5]];

export function digitMesh(which, color) {
  const bag = new Bag();
  digit(bag, which === 6 ? SIX : SEVEN, color, 0);
  return bag.mesh();
}

export function sixtySevenGeometry() {
  const bag = new Bag();
  digit(bag, SIX, '#ffcf33', -2);
  digit(bag, SEVEN, '#ff4d6d', 2);
  return bag.geometry();
}

// ---------------------------------------------------------------- jets

function flagTexture() {
  return canvasTexture(256, 136, (g, w, h) => {
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? '#ffffff' : '#c8102e';
      g.fillRect(0, (i * h) / 13, w, h / 13 + 1);
    }
    g.fillStyle = '#1d3a7a';
    g.fillRect(0, 0, w * 0.42, (h * 7) / 13);
    g.fillStyle = '#ffffff';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(8 + x * 17, 7 + y * 14, 6, 6);
  });
}

/** Builds `count` fighter jets that share geometry. */
export function buildJets(count) {
  const bag = new Bag()
    .add(new THREE.CylinderGeometry(0.34, 0.42, 3.6, 8), '#aab4bf', [0, 0, -0.3], [Math.PI / 2, 0, 0])
    .cone(0.34, 1.3, '#8a95a1', [0, 0, 2.15], [Math.PI / 2, 0, 0])
    .ball(0.32, '#2a5c86', [0, 0.3, 0.9], [0.8, 0.8, 1.9])
    .tube(0.3, 0.36, 0.4, '#3a3f45', [0, 0, -2.25], [Math.PI / 2, 0, 0])
    .ball(0.26, '#ffb03a', [0, 0, -2.55], [1, 1, 1.8]);
  // Swept wings and tailplanes as thin triangular prisms
  const wing = (span, back, front, z, color) => {
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(0, front);
      shape.lineTo(s * span, back + 0.35);
      shape.lineTo(s * span, back);
      shape.lineTo(0, back);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false });
      bag.add(geo, color, [0, 0.04, z], [Math.PI / 2, 0, 0]);
    }
  };
  wing(2.1, -0.9, 1.3, -0.4, '#97a2ae');
  wing(1.0, -0.4, 0.5, -1.8, '#97a2ae');
  const geometry = bag.geometry();
  const flag = new THREE.MeshBasicMaterial({ map: flagTexture(), side: THREE.DoubleSide });
  const tail = new THREE.PlaneGeometry(1.5, 0.8).rotateY(-Math.PI / 2);
  const underside = new THREE.PlaneGeometry(1.15, 0.62).rotateX(Math.PI / 2);
  return Array.from({ length: count }, () => {
    const jet = new THREE.Group();
    jet.add(new THREE.Mesh(geometry, paint));
    const fin = new THREE.Mesh(tail, flag);
    fin.position.set(0, 0.8, -1.6);
    jet.add(fin);
    for (const s of [-1, 1]) {
      const decal = new THREE.Mesh(underside, flag);
      decal.position.set(s * 0.95, -0.09, -0.85);
      jet.add(decal);
    }
    return jet;
  });
}

// ---------------------------------------------------------------- set pieces

/** Red and white checks. The big one also shows what the cloth is for. */
function clothTexture(withPlate) {
  return canvasTexture(512, 352, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(208,32,52,.5)';
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h);
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 32);
    g.strokeStyle = '#b3162b';
    g.lineWidth = 14;
    g.strokeRect(7, 7, w - 14, h - 14);
    if (!withPlate) return;
    const disc = (x, y, r, fill, line) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = '#1f4f8f';
      g.lineWidth = line;
      g.stroke();
    };
    disc(w / 2, h / 2 + 8, 112, '#ffffff', 10);
    disc(w / 2, h / 2 + 8, 70, '#eef5ff', 6);
    for (const [x, y, r] of [[366, 92, 26], [404, 138, 17], [342, 52, 14], [146, 268, 22], [112, 226, 13]]) disc(x, y, r, '#d9f1ff', 5);
  });
}

/** The referee's towel, as it flies through the air. */
export function buildTowel() {
  return new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.86), new THREE.MeshLambertMaterial({ map: clothTexture(false) }));
}

/** The same towel, unfolded: clearly a dishcloth. */
export function buildDishcloth() {
  return new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.38), new THREE.MeshLambertMaterial({ map: clothTexture(true), side: THREE.DoubleSide }));
}

/** A wobbly tower of dirty dishes: the thing nobody wants to wash. */
export function buildDishes() {
  const bag = new Bag();
  bag.tube(0.52, 0.46, 0.42, '#8d99a8', [0, 0.21, 0], undefined, 14); // pot
  for (const s of [-1, 1]) bag.box(0.2, 0.07, 0.12, '#5b6675', [s * 0.6, 0.32, 0]);
  let y = 0.45;
  const colors = ['#ffffff', '#dfe9f5', '#ffffff', '#f5e3c8'];
  for (let i = 0; i < 9; i++) {
    const r = 0.52 - (i % 3) * 0.05;
    const x = Math.sin(i * 2.3) * 0.07;
    bag.tube(r, r * 0.62, 0.075, colors[i % 4], [x, y + 0.04, 0], [0, 0, Math.sin(i * 1.7) * 0.05], 14);
    bag.ball(0.07, i % 2 ? '#a3132d' : '#9c6b2f', [x + r * 0.8 * Math.sin(i), y + 0.07, r * 0.75], [1.4, 0.6, 1], 0); // leftovers
    y += 0.095;
  }
  bag.tube(0.3, 0.17, 0.26, '#d9e4f2', [0.03, y + 0.14, 0], undefined, 12).tube(0.27, 0.27, 0.02, '#a3132d', [0.03, y + 0.26, 0], undefined, 12);
  bag.tube(0.17, 0.14, 0.28, '#ffd95a', [0, y + 0.4, 0], [0, 0, 0.12], 10);
  bag.box(0.06, 0.6, 0.04, '#b8c2cf', [0.16, y + 0.42, 0.1], [0, 0, -0.45]);
  return bag.mesh();
}

/** The prize: whoever is on this belt does not wash up. That is the recipient. */
export function buildBelt(name) {
  const root = new THREE.Group();
  root.add(new Bag()
    .box(4.4, 0.8, 0.12, '#7a1420', [0, 0, -0.06])
    .add(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 8), '#d99a1c', [0, 0, 0], [Math.PI / 2, Math.PI / 8, 0], [1.35, 1, 1])
    .tube(0.42, 0.42, 0.16, '#ffcf33', [-1.85, 0, 0], [Math.PI / 2, 0, 0])
    .tube(0.42, 0.42, 0.16, '#ffcf33', [1.85, 0, 0], [Math.PI / 2, 0, 0])
    .mesh());
  const map = canvasTexture(512, 320, (g, w, h) => {
    g.fillStyle = '#ffd95a';
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, 60);
    g.fill();
    fitText(g, '★ 67 ★', w / 2, 60, w - 80, 62, { fill: '#a3131f' });
    fitText(g, name || 'GOŚĆ', w / 2, 158, w - 60, 110, { fill: '#3a1c00' });
    fitText(g, 'NIE ZMYWA', w / 2, 254, w - 90, 72, { fill: '#a3131f' });
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ map, transparent: true }));
  plate.position.z = 0.1;
  root.add(plate);
  return root;
}

/** Gift box texture: paper, ribbon and a tag with the recipient's name. */
export function presentMaterial(name) {
  const map = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.16)';
    for (let i = 0; i < 16; i++) g.fillRect((i % 4) * 64 + (i & 4 ? 40 : 10), Math.floor(i / 4) * 64 + 12, 14, 14);
    g.fillStyle = '#ffe37a';
    g.fillRect(108, 0, 40, h);
    g.fillStyle = '#fffbe8';
    g.fillRect(14, 84, w - 28, 92);
    g.strokeStyle = '#7a4a24';
    g.lineWidth = 5;
    g.strokeRect(14, 84, w - 28, 92);
    fitText(g, name ? 'DLA:' : 'DLA', w / 2, 106, 200, 28, { fill: '#7a4a24' });
    fitText(g, name || 'CIEBIE', w / 2, 146, 212, 46, { fill: '#a3131f' });
  });
  return new THREE.MeshLambertMaterial({ map });
}

/** The Christmas Eve table, including the traditional spare place setting. */
export function buildTable(name) {
  const root = new THREE.Group();
  const bag = new Bag()
    .box(6.0, 0.14, 1.9, '#ffffff', [0, 1.1, 0])
    .box(5.96, 0.75, 0.06, '#f3f3f6', [0, 0.72, 0.93])
    .box(5.98, 0.1, 0.08, '#d7263d', [0, 0.45, 0.93])
    .box(0.06, 0.75, 1.86, '#e6e6ec', [-2.97, 0.72, 0])
    .box(0.06, 0.75, 1.86, '#e6e6ec', [2.97, 0.72, 0]);
  const plate = (x, z, r = 0.36) => bag.tube(r, r * 0.8, 0.06, '#dfe9f5', [x, 1.2, z], undefined, 12);
  for (const x of [-1.9, 0, 1.9]) {
    plate(x, -0.55, 0.3);
    bag.tube(0.2, 0.14, 0.14, '#ffffff', [x, 1.28, -0.55], undefined, 10).tube(0.17, 0.17, 0.02, '#a3132d', [x, 1.36, -0.55], undefined, 10);
  }
  // Carp on a platter
  bag.box(1.7, 0.06, 0.6, '#c8d4e2', [1.75, 1.2, 0.25]);
  bag.ball(0.4, '#b9772c', [1.7, 1.36, 0.25], [1.6, 0.42, 0.55]).box(0.3, 0.06, 0.45, '#9c5f22', [2.45, 1.34, 0.25]);
  bag.ball(0.05, '#111', [1.2, 1.46, 0.36], undefined, 0);
  // Pierogi and a poppy-seed roll
  plate(-1.0, 0.1, 0.42);
  for (let i = 0; i < 6; i++) bag.ball(0.15, '#f6e3b4', [-1.0 + Math.cos(i) * 0.2, 1.3 + (i % 2) * 0.08, 0.1 + Math.sin(i * 2) * 0.17], [1.2, 0.6, 0.8]);
  plate(-2.2, 0.25, 0.45);
  bag.tube(0.17, 0.17, 0.7, '#c98a45', [-2.2, 1.38, 0.25], [0, 0, Math.PI / 2], 10);
  bag.tube(0.12, 0.12, 0.72, '#2f2530', [-2.2, 1.38, 0.25], [0, 0, Math.PI / 2], 10);
  for (const x of [-0.55, 0.62]) {
    bag.tube(0.06, 0.06, 0.45, '#d7263d', [x, 1.4, -0.2], undefined, 6).cone(0.05, 0.16, '#ffc93c', [x, 1.71, -0.2], undefined, 5);
  }
  plate(0, 0.42, 0.4); // spare plate for the unexpected guest
  root.add(bag.mesh());

  const map = canvasTexture(512, 192, (g, w, h) => {
    g.fillStyle = '#fffdf2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1f8a43';
    g.lineWidth = 14;
    g.strokeRect(10, 10, w - 20, h - 20);
    fitText(g, name ? 'TU SIEDZI' : 'MIEJSCE DLA', w / 2, 52, w - 80, 36, { fill: '#1f8a43' });
    fitText(g, name || 'GOŚCIA', w / 2, 120, w - 60, 86, { fill: '#a3131f' });
  });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map }));
  card.position.set(0, 1.42, 0.86);
  card.rotation.x = -0.15;
  root.add(card);
  return root;
}
