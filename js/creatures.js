// The meme creatures. Unlike the people they are smooth, not blocky.
import * as THREE from '../vendor/three.module.js';
import { Bag, canvasTexture, fitText, paint, seeded } from './util.js';

const HALF = Math.PI / 2;

/** Smooth body of revolution around +y from [radius, y] pairs. */
const lathe = (points, sides = 18) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides);

/** Limb between two points. */
function limb(bag, a, b, r, color, r2 = r) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const dir = to.clone().sub(from);
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
  );
  const mid = from.add(to).multiplyScalar(0.5);
  bag.tube(r2, r, dir.length(), color, mid.toArray(), [turn.x, turn.y, turn.z], 8);
}

/**
 * Tung Tung Tung Sahur: one tall rounded log with a face, stick limbs and a bat.
 * In this show he carries the round card, on a pole in his other hand.
 */
export function buildTung() {
  const root = new THREE.Group();
  const wood = '#c98d55';
  const dark = '#9a6233';

  // The log is a single piece: there is no separate head
  const grain = canvasTexture(512, 512, (g, w, h) => {
    const rand = seeded(8);
    g.fillStyle = '#cd935b';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 60 + rand() * 220;
      g.strokeStyle = i % 3 ? 'rgba(134,80,38,.34)' : 'rgba(240,196,142,.45)';
      g.lineWidth = 1.5 + rand() * 3;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + 7, y + len * 0.3, x - 7, y + len * 0.6, x + 2, y + len);
      g.stroke();
    }
  });
  const log = new THREE.Mesh(
    lathe([[0, 0.82], [0.3, 0.84], [0.43, 0.94], [0.47, 1.15], [0.49, 2.0], [0.5, 3.0], [0.49, 3.2], [0.45, 3.36], [0.38, 3.49], [0.27, 3.58], [0.14, 3.63], [0, 3.64]], 24),
    new THREE.MeshLambertMaterial({ map: grain }),
  );
  root.add(log);

  const bag = new Bag();
  bag.smooth = true;
  // Huge round eyes, wide open
  for (const s of [-1, 1]) {
    bag.ball(0.2, dark, [s * 0.2, 2.94, 0.37], [1.1, 1.12, 0.62], 3);
    bag.ball(0.185, '#ffffff', [s * 0.2, 2.94, 0.42], [1, 1.04, 0.7], 3);
    bag.ball(0.085, '#1a0f08', [s * 0.19, 2.93, 0.53], [1, 1, 0.5], 2);
    bag.ball(0.026, '#ffffff', [s * 0.19 + 0.03, 2.97, 0.575], undefined, 1);
    limb(bag, [s * 0.08, 3.29, 0.44], [s * 0.32, 3.27, 0.35], 0.026, dark);
  }
  // Long carved nose and a small mouth
  bag.ball(0.1, wood, [0, 2.7, 0.5], [0.75, 1.7, 0.9], 2);
  bag.ball(0.12, '#6b3a1a', [0, 2.4, 0.445], [1.35, 0.42, 0.5], 2);
  bag.ball(0.09, '#2b1208', [0, 2.4, 0.485], [1.3, 0.3, 0.4], 2);

  // Stick legs with simple feet
  for (const s of [-1, 1]) {
    limb(bag, [s * 0.2, 0.95, 0], [s * 0.24, 0.5, 0.05], 0.075, wood);
    limb(bag, [s * 0.24, 0.5, 0.05], [s * 0.24, 0.1, 0], 0.065, wood);
    bag.ball(0.075, dark, [s * 0.24, 0.5, 0.05], undefined, 1);
    bag.ball(0.15, wood, [s * 0.26, 0.08, 0.1], [0.9, 0.55, 1.6], 2);
  }
  // Viewer's left arm: baseball bat resting out to the side
  limb(bag, [-0.44, 2.0, 0], [-0.86, 1.68, 0.12], 0.065, wood);
  limb(bag, [-0.86, 1.68, 0.12], [-1.0, 2.02, 0.4], 0.055, wood);
  bag.ball(0.11, wood, [-1.0, 2.05, 0.42], undefined, 2);
  // Viewer's right arm: up on the pole of the round card
  limb(bag, [0.44, 2.0, 0], [0.84, 1.8, 0.1], 0.065, wood);
  limb(bag, [0.84, 1.8, 0.1], [0.8, 2.3, 0.3], 0.055, wood);
  bag.ball(0.11, wood, [0.8, 2.33, 0.32], undefined, 2);
  root.add(bag.mesh());

  const bat = new THREE.Mesh(
    lathe([[0, -0.32], [0.085, -0.31], [0.085, -0.25], [0.045, -0.22], [0.05, 0.25], [0.13, 0.85], [0.16, 1.25], [0.13, 1.4], [0, 1.44]], 12),
    new THREE.MeshLambertMaterial({ color: '#a86a35' }),
  );
  bat.position.set(-1.0, 2.05, 0.42);
  bat.rotation.set(0.1, 0, 0.32);
  root.add(bat);

  root.signTexture = canvasTexture(1024, 512, () => {});
  root.sign = new THREE.Group();
  const frame = new Bag().box(3.7, 1.95, 0.08, '#8a5a30').box(0.12, 2.6, 0.1, '#8a5a30', [0.8, -2.1, -0.04]);
  root.sign.add(frame.mesh());
  const card = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.75), new THREE.MeshBasicMaterial({ map: root.signTexture }));
  card.position.z = 0.05;
  root.sign.add(card);
  root.sign.position.set(0, 4.8, 0.32);
  root.add(root.sign);

  let shown = null;
  root.setSign = (lines) => {
    if (shown === lines) return;
    shown = lines;
    root.signTexture.redraw((g, w, h) => {
      g.fillStyle = '#fff7d6';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d7263d';
      g.lineWidth = 26;
      g.strokeRect(22, 22, w - 44, h - 44);
      const [top, main] = lines;
      fitText(g, top, w / 2, h * 0.28, w - 120, 130, { fill: '#1f6b3a' });
      fitText(g, main, w / 2, h * 0.65, w - 120, 210, { fill: '#d7263d' });
    });
  };
  return root;
}

/** Bombardiro Crocodilo: a wartime bomber whose nose is a crocodile's head. */
export function buildBombardiro() {
  const root = new THREE.Group();
  const metal = '#74806a';
  const metalDark = '#525d4a';
  const croc = '#5c9438';
  const crocDark = '#3f6d24';
  const belly = '#d3d59a';
  const bag = new Bag();
  bag.smooth = true;

  // Fuselage, narrowing towards the tail, blending into the reptile's neck
  bag.add(lathe([[0, -3.9], [0.2, -3.8], [0.42, -2.6], [0.66, -1.0], [0.74, 0.4], [0.76, 1.3]]), metal, [0, 0, 0], [HALF, 0, 0]);
  bag.add(lathe([[0.76, 1.25], [0.82, 1.6], [0.8, 2.1], [0.66, 2.5], [0, 2.7]]), croc, [0, 0, 0], [HALF, 0, 0]);
  bag.ball(0.7, belly, [0, -0.2, 1.75], [0.95, 0.95, 1.1], 2);
  bag.smooth = false;
  for (const z of [-2.2, -1.1, 0.1, 1.15]) bag.tube(0.79 + Math.min(0, z) * 0.12, 0.79 + Math.min(0, z) * 0.12, 0.04, metalDark, [0, 0, z], [HALF, 0, 0], 16);

  // Tapered wings, tailplane and tail fin
  const wing = (span, root0, tip, sweep, thick, pos, turn) => {
    const shape = new THREE.Shape([[0, root0], [span, tip - sweep], [span + 0.18, -sweep], [span, -tip - sweep], [0, -root0]].map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
    bag.add(geo, metal, pos, turn);
  };
  for (const flipped of [0, Math.PI]) {
    // Turning by half a circle around the fuselage gives the other wing
    wing(4.9, 0.95, 0.42, 0.2, 0.16, [0, 0.22, 0.2], [HALF, flipped, 0]);
    wing(1.75, 0.5, 0.26, 0.15, 0.1, [0, 0.15, -3.3], [HALF, flipped, 0]);
  }
  wing(1.35, 0.6, 0.28, 0.35, 0.12, [0, 0.15, -3.25], [HALF, 0, HALF]);

  bag.smooth = true;
  for (const s of [-1, 1]) {
    for (const x of [1.75, 3.35]) {
      bag.add(lathe([[0, -0.9], [0.2, -0.6], [0.29, 0.1], [0.3, 0.65], [0.2, 0.78], [0, 0.8]], 12), metalDark, [s * x, 0.12, 0.65], [HALF, 0, 0]);
      bag.ball(0.11, '#e8c23c', [s * x, 0.12, 1.5], [1, 1, 1.4], 1);
    }
  }

  // Long tapering snout: upper jaw, and a lower jaw hanging open
  bag.add(lathe([[0.6, 0], [0.5, 0.6], [0.38, 1.4], [0.35, 2.1], [0.4, 2.45], [0.3, 2.7], [0, 2.78]], 14), croc, [0, 0.16, 2.2], [HALF - 0.05, 0, 0], [1.12, 1, 0.6]);
  bag.add(lathe([[0.55, 0], [0.42, 0.7], [0.32, 1.5], [0.33, 2.1], [0.22, 2.4], [0, 2.45]], 14), belly, [0, -0.36, 2.1], [HALF + 0.27, 0, 0], [1.05, 1, 0.42]);
  bag.ball(0.4, '#b34a4a', [0, -0.32, 2.95], [0.75, 0.22, 1.9], 2); // tongue
  bag.smooth = false;
  for (let i = 0; i < 8; i++) {
    const p = i / 7;
    for (const s of [-1, 1]) {
      const x = s * (0.5 - p * 0.13);
      bag.cone(0.075, 0.3, '#ffffff', [x, -0.13 + p * 0.1, 2.75 + p * 1.95], [Math.PI, 0, 0], 5);
      if (i < 7) bag.cone(0.06, 0.24, '#ffffff', [x * 0.92, -0.24 - p * 0.38, 2.72 + p * 1.65], [0.2, 0, 0], 5);
    }
  }
  bag.smooth = true;
  for (const s of [-1, 1]) {
    // Eyes sit on top of the skull, as on a real crocodile
    bag.ball(0.3, croc, [s * 0.42, 0.66, 2.05], [1, 1.05, 1.15], 2);
    bag.ball(0.23, '#ffd83a', [s * 0.5, 0.74, 2.17], undefined, 2);
    bag.ball(0.12, '#111111', [s * 0.58, 0.77, 2.33], [0.45, 1.3, 0.6], 1);
    bag.ball(0.1, crocDark, [s * 0.17, 0.42, 4.68], undefined, 1); // nostrils
  }
  bag.smooth = false;
  // Ridge of scales along neck and spine
  for (let i = 0; i < 11; i++) {
    const z = 1.9 - i * 0.48;
    for (const s of [-1, 1]) bag.cone(0.13, 0.32, i < 3 ? crocDark : metalDark, [s * 0.16, 0.84 - Math.max(0, i - 3) * 0.045, z], [-0.25, 0, 0], 4);
  }
  // Glazed gun turret on the back and open bomb bay below
  bag.ball(0.34, '#9fd0e6', [0, 0.66, -0.9], [1, 0.9, 1.2], 1);
  bag.box(0.7, 0.06, 1.5, '#2b3026', [0, -0.72, -0.3]);
  for (const s of [-1, 1]) bag.box(0.05, 0.42, 1.5, metalDark, [s * 0.44, -0.86, -0.3], [0, 0, s * 0.35]);
  root.add(bag.mesh());

  root.props = [];
  const blade = new Bag();
  for (let i = 0; i < 3; i++) blade.box(0.15, 1.5, 0.05, '#262a22', [0, 0, 0], [0, 0, (i * Math.PI) / 3]);
  const geometry = blade.geometry();
  for (const x of [-3.35, -1.75, 1.75, 3.35]) {
    const prop = new THREE.Mesh(geometry, paint);
    prop.position.set(x, 0.12, 1.5);
    root.add(prop);
    root.props.push(prop);
  }
  return root;
}

/** Tralalero Tralala: a blue shark on three legs, in plain blue trainers. */
export function buildTralalero() {
  const blue = '#4f86b8';
  const deep = '#3b6b98';
  const bag = new Bag();
  bag.smooth = true;
  // Body: blue back, pale belly, pointed snout ahead, slim tail behind
  const body = [[0, -2.0], [0.12, -1.9], [0.3, -1.2], [0.58, -0.4], [0.7, 0.3], [0.64, 0.9], [0.42, 1.45], [0.16, 1.85], [0, 1.95]];
  bag.add(lathe(body), blue, [0, 1.75, 0], [HALF, 0, 0], [0.9, 1, 1]);
  bag.add(lathe(body), '#eef3f6', [0, 1.62, 0.02], [HALF, 0, 0], [0.84, 0.95, 0.92]);
  bag.smooth = false;
  // Fins are flat plates
  const fin = (points, thick, pos, turn) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    bag.add(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2), deep, pos, turn);
  };
  fin([[-0.5, 0], [0.45, 0], [-0.4, 0.95]], 0.1, [0, 2.32, 0], [0, -HALF, 0]);
  fin([[0.2, 0], [-0.75, 1.15], [-0.45, 0.1], [-0.6, -0.65]], 0.1, [0, 1.75, -1.75], [0, -HALF, 0]);
  for (const s of [-1, 1]) {
    fin([[0, 0.3], [0, -0.3], [1.0, -0.6]], 0.08, [s * 0.5, 1.5, 0.45], [HALF, s < 0 ? Math.PI : 0, s * -0.35]);
    for (let i = 0; i < 4; i++) bag.box(0.06, 0.34 - i * 0.03, 0.045, '#1f3d5c', [s * (0.585 + i * 0.012), 1.86, 0.66 - i * 0.14]);
  }
  // Open mouth full of teeth, under the snout
  bag.smooth = true;
  bag.ball(0.34, '#7d1f2c', [0, 1.42, 1.32], [1.12, 0.52, 0.98], 2);
  bag.smooth = false;
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    bag.cone(0.055, 0.16, '#ffffff', [Math.sin(a) * 0.37, 1.5, 1.32 + Math.cos(a) * 0.32], [Math.PI, 0, 0], 4);
    bag.cone(0.05, 0.13, '#ffffff', [Math.sin(a) * 0.35, 1.34, 1.32 + Math.cos(a) * 0.3], [0, 0, 0], 4);
  }
  bag.smooth = true;
  for (const s of [-1, 1]) {
    bag.ball(0.13, '#ffffff', [s * 0.43, 1.98, 1.1], undefined, 2);
    bag.ball(0.08, '#0f1418', [s * 0.5, 2.0, 1.17], undefined, 1);
  }
  // Three legs: two at the front, one at the back
  for (const [x, z] of [[-0.34, 0.45], [0.34, 0.45], [0, -0.75]]) {
    limb(bag, [x, 1.35, z], [x * 1.1, 0.72, z + 0.06], 0.13, blue, 0.17);
    limb(bag, [x * 1.1, 0.72, z + 0.06], [x * 1.15, 0.28, z], 0.1, blue, 0.13);
    const [fx, fz] = [x * 1.15, z];
    bag.tube(0.15, 0.17, 0.2, '#1c5fd0', [fx, 0.36, fz], undefined, 10);
    bag.ball(0.21, '#1c5fd0', [fx, 0.21, fz + 0.2], [0.95, 0.75, 1.7], 2);
    bag.ball(0.2, '#ffffff', [fx, 0.09, fz + 0.2], [1.1, 0.42, 1.9], 2);
    bag.ball(0.12, '#ffffff', [fx, 0.2, fz + 0.49], [1.05, 0.7, 0.7], 1);
    for (let i = 0; i < 3; i++) bag.box(0.2, 0.025, 0.04, '#ffffff', [fx, 0.37 - i * 0.025, fz + 0.2 + i * 0.09]);
  }
  return bag.mesh();
}
