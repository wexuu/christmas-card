// Procedural low-poly models. Forward is +z, feet are at y = 0.
import * as THREE from '../vendor/three.module.js';
import { Bag, canvasTexture, fitText, paint, textSprite } from './util.js';
import { faceTextures } from './faces.js';

const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const shadowGeometry = new THREE.CircleGeometry(0.75, 16).rotateX(-Math.PI / 2);

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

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
function carpBag(bag = new Bag(), [x, y, z] = [0, 0, 0]) {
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

// ---------------------------------------------------------------- people

const PEOPLE = {
  kaczynski: {
    label: 'KACZYŃSKI', skin: '#f2c6a8', hair: '#e9e9ea', suit: '#2b2f3a', tie: '#c81e2b', corner: '#d7263d', legs: '#d7263d', hat: true,
  },
  tusk: {
    label: 'TUSK', skin: '#efbb98', hair: '#b5763f', suit: '#24406e', tie: '#e8b23a', corner: '#1f6fd6', legs: '#1f6fd6', hat: true,
  },
  najman: {
    label: 'NAJMAN · SĘDZIA', skin: '#dfa47c', hair: '#b98563', suit: '#f4f4f4', corner: '#1c1c22', legs: '#1c1c22', referee: true,
  },
};

export class Person {
  constructor(id) {
    const p = PEOPLE[id];
    this.id = id;
    this.root = new THREE.Group();
    this.body = pivot(this.root, 0, 0.9, 0);

    const wide = p.referee ? 1.25 : 1.05;
    const torso = new Bag().box(wide, 1.05, 0.58, p.suit, [0, 0.52, 0]);
    if (p.referee) {
      for (let i = -2; i <= 2; i++) torso.box(0.12, 1.06, 0.6, '#1c1c22', [i * 0.25, 0.52, 0]);
      torso.box(0.36, 0.14, 0.08, '#d7263d', [0, 0.95, 0.32]);
    } else {
      torso.box(0.34, 0.62, 0.02, '#ffffff', [0, 0.74, 0.295]);
      torso.box(0.13, 0.58, 0.03, p.tie, [0, 0.7, 0.31]);
      torso.box(wide + 0.02, 0.16, 0.6, '#ffd23f', [0, 0.06, 0]); // boxing belt
    }
    this.body.add(torso.mesh());

    // Head: hair and hat are baked in; the face is a separate textured plane.
    this.head = pivot(this.body, 0, 1.08, 0);
    const head = new Bag().box(0.94, 0.92, 0.86, p.skin, [0, 0.46, 0]);
    for (const s of [-1, 1]) head.box(0.08, 0.22, 0.2, p.skin, [s * 0.5, 0.42, 0]);
    if (p.hat) {
      head.box(1.0, 0.5, 0.6, p.hair, [0, 0.66, -0.17]);
      head.box(1.06, 0.2, 0.98, '#ffffff', [0, 0.95, -0.02]);
      head.add(new THREE.ConeGeometry(0.5, 0.75, 8), '#d81f2f', [0.08, 1.36, -0.05], [0, 0, -0.22]);
      head.ball(0.16, '#ffffff', [0.3, 1.72, -0.05], undefined, 1);
    } else {
      // Reindeer antlers for the referee
      head.box(0.96, 0.12, 0.88, p.hair, [0, 0.9, 0]);
      for (const s of [-1, 1]) {
        head.box(0.1, 0.6, 0.1, '#8a5a30', [s * 0.32, 1.2, 0], [0, 0, -s * 0.35]);
        head.box(0.08, 0.32, 0.08, '#8a5a30', [s * 0.55, 1.3, 0], [0, 0, -s * 1.0]);
      }
    }
    this.head.add(head.mesh());
    this.faces = faceTextures(id, p.skin);
    this.faceMaterial = new THREE.MeshLambertMaterial({ map: this.faces.normal });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.9), this.faceMaterial);
    face.position.set(0, 0.46, 0.435);
    this.head.add(face);

    this.armL = this.#arm(p, wide / 2 + 0.19);
    this.armR = this.#arm(p, -wide / 2 - 0.19);
    this.legL = this.#leg(p, 0.27);
    this.legR = this.#leg(p, -0.27);

    this.shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    this.shadow.position.y = 0.02;
    this.root.add(this.shadow);
    this.label = textSprite(p.label, { bg: p.corner, scale: p.referee ? 1.9 : 1.6, stroke: null });
    this.label.position.y = 4.0;
    this.root.add(this.label);

    // Props go in the hand nearer the opponent, so they never cover the face
    this.side = id === 'kaczynski' ? 1 : -1;
    this.main = this.side === 1 ? this.armL : this.armR;
    this.off = this.side === 1 ? this.armR : this.armL;
    this.props = {};
    if (!p.referee) this.#buildProps();
    this.reset();
  }

  #arm(p, x) {
    const arm = pivot(this.body, x, 0.94, 0);
    const bag = new Bag().box(0.34, 0.8, 0.36, p.suit, [0, -0.32, 0]);
    if (p.referee) {
      bag.box(0.36, 0.12, 0.38, '#1c1c22', [0, -0.2, 0]).box(0.36, 0.12, 0.38, '#1c1c22', [0, -0.5, 0]);
      bag.box(0.32, 0.3, 0.32, p.skin, [0, -0.86, 0]);
    } else {
      bag.box(0.36, 0.12, 0.38, '#ffffff', [0, -0.74, 0]);
      bag.ball(0.32, p.corner, [0, -0.98, 0.02], [1, 1.05, 1.1]);
      bag.ball(0.13, p.corner, [x > 0 ? -0.26 : 0.26, -0.9, 0.12]);
    }
    arm.add(bag.mesh());
    arm.hand = pivot(arm, 0, -1.0, 0);
    return arm;
  }

  #leg(p, x) {
    const leg = pivot(this.root, x, 0.9, 0);
    leg.add(new Bag()
      .box(0.46, 0.5, 0.5, p.legs, [0, -0.22, 0])
      .box(0.36, 0.3, 0.38, p.referee ? p.legs : p.skin, [0, -0.6, 0])
      .box(0.42, 0.2, 0.6, '#f2f2f2', [0, -0.8, 0.07])
      .mesh());
    return leg;
  }

  #buildProps() {
    const add = (name, object) => {
      this.main.hand.add(object);
      this.props[name] = object;
    };
    add('carp', carpBag().mesh());
    // A tree normally grows along +y; lay it along +z like the other props.
    const tree = treeBag(undefined, undefined, 1.15).mesh();
    tree.rotation.x = Math.PI / 2;
    add('tree', tree);
    const wafer = new Bag().box(0.62, 0.05, 0.85, '#fffdf2', [0, 0, 0.55]);
    wafer.box(0.4, 0.07, 0.06, '#e8dcb8', [0, 0, 0.6]).box(0.06, 0.07, 0.55, '#e8dcb8', [0, 0, 0.55]);
    const waferMesh = wafer.mesh();
    waferMesh.rotation.z = this.side * -0.5;
    add('wafer', waferMesh);
    // "6" and "7" float over the palms. The viewer reads them left to right.
    for (const [name, arm, color] of [['six', this.armR, '#ffcf33'], ['seven', this.armL, '#ff4d6d']]) {
      const mesh = digitMesh(name === 'six' ? 6 : 7, color);
      mesh.scale.setScalar(0.17);
      this.body.add(mesh);
      mesh.userData.arm = arm;
      this.props[name] = mesh;
    }
  }

  /** Neutral pose. The stage calls this every frame before a beat poses anyone. */
  reset() {
    this.root.visible = true;
    this.root.rotation.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.position.y = 0.9;
    this.head.rotation.set(0, 0, 0);
    for (const limb of [this.armL, this.armR, this.legL, this.legR]) limb.rotation.set(0, 0, 0);
    for (const prop of Object.values(this.props)) prop.visible = false;
    this.label.visible = true;
    this.face('normal');
  }

  face(expr) {
    if (this.faceMaterial.map !== this.faces[expr]) this.faceMaterial.map = this.faces[expr];
  }

  at(x, z, turn = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = turn;
    this.shadow.position.y = 0.02 - y;
    return this;
  }

  hold(name) {
    this.props[name].visible = true;
  }
}

// ---------------------------------------------------------------- creatures and aircraft

export function buildBombardiro() {
  const root = new THREE.Group();
  const green = '#5f8a3c';
  const dark = '#456a2b';
  const bag = new Bag()
    .add(new THREE.CylinderGeometry(0.75, 0.45, 4.6, 8), green, [0, 0, -0.6], [Math.PI / 2, 0, 0])
    .box(0.9, 0.3, 4, '#c9d49a', [0, -0.55, -0.4])
    .box(8.4, 0.16, 1.3, dark, [0, 0.25, 0]) // wings
    .box(3.0, 0.12, 0.8, dark, [0, 0.2, -2.6])
    .box(0.14, 1.3, 0.9, dark, [0, 0.8, -2.6]);
  // Crocodile head: skull, long jaws, teeth and bulging eyes
  bag.box(1.25, 0.95, 1.1, green, [0, 0.1, 2.0]);
  bag.box(0.95, 0.32, 2.1, green, [0, 0.12, 3.4], [-0.08, 0, 0]);
  bag.box(0.85, 0.22, 1.9, '#c9d49a', [0, -0.42, 3.2], [0.16, 0, 0]);
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      bag.cone(0.08, 0.24, '#ffffff', [s * 0.42, -0.12, 2.65 + i * 0.32], [Math.PI, 0, 0], 4);
    }
  }
  for (const s of [-1, 1]) {
    bag.ball(0.28, '#ffffff', [s * 0.4, 0.72, 2.2]);
    bag.ball(0.14, '#111111', [s * 0.42, 0.74, 2.44], undefined, 0);
    bag.ball(0.09, dark, [s * 0.25, 0.36, 4.35], undefined, 0);
    for (const x of [1.7, 3.1]) bag.tube(0.24, 0.24, 1.1, '#7d8577', [s * x, 0.2, 0.55], [Math.PI / 2, 0, 0]);
  }
  for (let i = 0; i < 5; i++) bag.cone(0.16, 0.36, dark, [0, 0.85 - i * 0.05, 1.2 - i * 0.65], undefined, 4);
  root.add(bag.mesh());

  // Santa hat, because of course
  const hat = new Bag().box(0.95, 0.16, 0.8, '#fff', [0, 0.62, 1.7]).cone(0.4, 0.8, '#d81f2f', [0, 1.05, 1.65], [-0.2, 0, 0]);
  hat.ball(0.14, '#fff', [0, 1.45, 1.56]);
  root.add(hat.mesh());

  root.props = [];
  const blade = new Bag().box(1.3, 0.12, 0.05, '#33372f').box(0.12, 1.3, 0.05, '#33372f').geometry();
  for (const x of [-3.1, -1.7, 1.7, 3.1]) {
    const prop = new THREE.Mesh(blade, paint);
    prop.position.set(x, 0.2, 1.15);
    root.add(prop);
    root.props.push(prop);
  }
  return root;
}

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

/** Tung Tung Tung Sahur: a wooden log with a bat. Works as the round-card holder. */
export function buildTung() {
  const root = new THREE.Group();
  const wood = '#b9793f';
  const bag = new Bag()
    .tube(0.5, 0.55, 2.0, wood, [0, 1.6, 0], undefined, 10)
    .tube(0.52, 0.52, 0.08, '#e0b070', [0, 2.62, 0], undefined, 10);
  for (const s of [-1, 1]) {
    bag.box(0.18, 0.7, 0.18, wood, [s * 0.24, 0.35, 0]).box(0.26, 0.14, 0.42, wood, [s * 0.24, 0.07, 0.08]);
    bag.ball(0.17, '#ffffff', [s * 0.2, 2.15, 0.43]).ball(0.08, '#111111', [s * 0.2, 2.15, 0.58], undefined, 0);
    bag.box(0.16, 1.5, 0.16, wood, [s * 0.68, 2.3, 0.1], [0, 0, s * -0.15]);
  }
  bag.box(0.12, 0.34, 0.16, '#9c6230', [0, 1.95, 0.52]);
  bag.box(0.42, 0.09, 0.06, '#5a2f16', [0, 1.62, 0.52]);
  root.add(bag.mesh());

  root.signTexture = canvasTexture(1024, 512, () => {});
  root.sign = new THREE.Group();
  root.sign.add(new Bag().box(3.7, 1.95, 0.08, '#8a5a30').mesh());
  const card = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.75), new THREE.MeshBasicMaterial({ map: root.signTexture }));
  card.position.z = 0.05;
  root.sign.add(card);
  root.sign.position.set(0, 3.85, 0.15);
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
      fitText(g, top, w / 2, h * 0.27, w - 120, 110, { fill: '#1f6b3a' });
      fitText(g, main, w / 2, h * 0.62, w - 120, 250, { fill: '#d7263d' });
    });
  };
  return root;
}

/** Tralalero Tralala: a shark in blue trainers, standing on three legs. */
export function buildTralalero() {
  const bag = new Bag()
    .ball(0.7, '#5f86a8', [0, 1.5, 0], [0.85, 0.9, 2.0])
    .ball(0.62, '#e8eef2', [0, 1.33, 0.12], [0.85, 0.8, 1.9])
    .cone(0.35, 0.8, '#4d7191', [0, 2.3, -0.1], [-0.35, 0, 0], 4)
    .box(0.12, 1.0, 0.5, '#4d7191', [0, 1.75, -1.5], [-0.4, 0, 0])
    .box(0.7, 0.1, 0.1, '#7a2230', [0, 1.2, 1.22]);
  for (const s of [-1, 1]) {
    bag.ball(0.13, '#fff', [s * 0.42, 1.75, 0.95]).ball(0.07, '#111', [s * 0.5, 1.77, 1.03], undefined, 0);
    bag.box(0.7, 0.08, 0.35, '#4d7191', [s * 0.8, 1.3, 0.2], [0, 0, s * -0.5]);
  }
  for (const [x, z] of [[-0.35, 0.5], [0.35, 0.5], [0, -0.7]]) {
    bag.box(0.18, 0.7, 0.18, '#5f86a8', [x, 0.55, z]);
    bag.box(0.34, 0.24, 0.62, '#1f6fd6', [x, 0.14, z + 0.1]).box(0.36, 0.08, 0.64, '#fff', [x, 0.04, z + 0.1]);
  }
  return bag.mesh();
}

// ---------------------------------------------------------------- set pieces

/** Championship belt with the recipient's name, or else the winner of the show. */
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
    fitText(g, name || 'BARSZCZ', w / 2, 158, w - 60, 110, { fill: '#3a1c00' });
    fitText(g, 'MISTRZOSTWO WIGILII', w / 2, 256, w - 90, 50, { fill: '#a3131f' });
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
  // Pierogi and cheesecake
  plate(-1.0, 0.1, 0.42);
  for (let i = 0; i < 6; i++) bag.ball(0.15, '#f6e3b4', [-1.0 + Math.cos(i) * 0.2, 1.3 + (i % 2) * 0.08, 0.1 + Math.sin(i * 2) * 0.17], [1.2, 0.6, 0.8]);
  plate(-2.2, 0.25, 0.45);
  bag.box(0.6, 0.22, 0.45, '#ffe9a3', [-2.2, 1.35, 0.25]).box(0.6, 0.05, 0.45, '#b9772c', [-2.2, 1.48, 0.25]);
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
