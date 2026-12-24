// The three blocky people. Forward is +z, feet are at y = 0.
import * as THREE from '../vendor/three.module.js';
import { Bag, textSprite } from './util.js';
import { carpBag, digitMesh } from './models.js';
import { faceTextures } from './faces.js';

const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const shadowGeometry = new THREE.CircleGeometry(0.8, 16).rotateX(-Math.PI / 2);

// `outline` lists [distance from the crown, half width] as fractions, so each
// head has its own silhouette. Build and height are part of the likeness too.
const PEOPLE = {
  kaczynski: { // short and stocky, soft round face
    label: 'KACZYŃSKI', skin: '#f3d2bf', suit: '#23252d', tie: '#3a2a45', corner: '#d7263d', legs: '#d7263d',
    leg: 0.68, torso: [1.2, 0.98, 0.78], neck: 0.26, head: [1.06, 0.98, 0.84],
    outline: [[0, 0.5], [0.05, 0.74], [0.18, 0.9], [0.45, 0.95], [0.7, 1], [0.85, 0.92], [0.95, 0.7], [1, 0.44]],
  },
  tusk: { // tall and slim, long face
    label: 'TUSK', skin: '#e9bc9e', suit: '#24407a', corner: '#1f6fd6', legs: '#1f6fd6',
    leg: 1.08, torso: [1.0, 1.08, 0.54], neck: 0.2, head: [0.9, 1.2, 0.84],
    outline: [[0, 0.62], [0.05, 0.84], [0.2, 0.98], [0.42, 1], [0.62, 0.95], [0.8, 0.82], [0.93, 0.6], [1, 0.4]],
  },
  najman: { // big and broad, thick neck
    label: 'NAJMAN · SĘDZIA', skin: '#d9a07a', suit: '#f4f4f4', corner: '#1c1c22', legs: '#1c1c22', referee: true,
    leg: 0.96, torso: [1.52, 1.16, 0.74], neck: 0.4, head: [1.18, 1.08, 0.94],
    outline: [[0, 0.56], [0.05, 0.8], [0.18, 0.95], [0.5, 1], [0.75, 0.99], [0.9, 0.84], [1, 0.54]],
  },
};

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

/** Head outline between two heights (fractions from the crown), chin at y = 0. */
function headShape({ head: [w, h], outline }, from = 0, to = 1, grow = 1) {
  const widthAt = (f) => {
    const i = Math.max(1, outline.findIndex(([y]) => y >= f));
    const [y0, w0] = outline[i - 1];
    const [y1, w1] = outline[i];
    return w0 + ((w1 - w0) * (f - y0)) / (y1 - y0);
  };
  const side = [from, ...outline.map(([y]) => y).filter((y) => y > from && y < to), to]
    .map((f) => [(widthAt(f) * w * grow) / 2, h * (0.5 + (0.5 - f) * grow)]);
  return new THREE.Shape([
    ...side.map(([x, y]) => new THREE.Vector2(x, y)),
    ...side.reverse().map(([x, y]) => new THREE.Vector2(-x, y)),
  ]);
}

const slab = (shape, depth, bevel = 0.04) => new THREE.ExtrudeGeometry(shape, {
  depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1,
}).translate(0, 0, -depth / 2);

const HAIR = {
  kaczynski(bag, p) {
    // Short at the back and sides, only a flat combed-over layer on top
    bag.add(slab(headShape(p, 0.02, 0.56, 1.05), 0.36), '#cfcfce', [0, 0, -0.27]);
    bag.add(slab(headShape(p, 0, 0.1, 1.03), 0.74), '#dcdbd9');
    for (const [x, z, w] of [[-0.12, 0.2, 0.6], [0.1, 0, 0.66], [-0.05, -0.2, 0.7]]) {
      bag.ball(0.3, '#e8e7e5', [x, 0.98, z], [w * 1.7, 0.2, 0.5]);
    }
    for (const s of [-1, 1]) bag.box(0.08, 0.3, 0.34, '#d6d6d5', [s * 0.52, 0.62, 0.02]);
  },
  tusk(bag, p) {
    bag.add(slab(headShape(p, 0, 0.55, 1.06), 0.42), '#a97d52', [0, 0, -0.24]);
    bag.add(slab(headShape(p, 0, 0.12, 1.04), 0.74), '#bf9160');
    // Thick locks swept up and across
    for (const [x, y, z, w, turn, color] of [
      [0.24, 1.19, 0.2, 0.3, -0.42, '#bf9160'], [0.02, 1.25, 0.24, 0.36, -0.14, '#d0a677'],
      [-0.2, 1.23, 0.25, 0.32, 0.2, '#c99b6a'], [-0.38, 1.12, 0.22, 0.24, 0.85, '#bf9160'],
      [0.14, 1.23, -0.08, 0.38, -0.2, '#b58857'], [-0.18, 1.23, -0.1, 0.38, 0.2, '#c39563'],
    ]) bag.add(new THREE.IcosahedronGeometry(1, 1), color, [x, y, z], [0, 0, turn], [w, 0.115, 0.23]);
    for (const s of [-1, 1]) bag.box(0.07, 0.36, 0.3, '#c4bbb1', [s * 0.46, 0.8, 0.06]);
  },
  najman(bag, p) {
    bag.add(slab(headShape(p, 0, 0.4, 1.02), 0.6), '#3b2b22', [0, 0, -0.14]);
    bag.add(slab(headShape(p, 0, 0.09, 1.02), 0.84), '#3b2b22');
    bag.add(slab(headShape(p, 0.62, 1, 1.06), 0.5), '#231812', [0, -0.02, 0.14]); // beard
  },
};

export class Person {
  constructor(id) {
    const p = PEOPLE[id];
    this.id = id;
    this.root = new THREE.Group();
    this.hip = p.leg;
    this.body = pivot(this.root, 0, this.hip, 0);
    const [tw, th, td] = p.torso;
    this.#buildTorso(p, tw, th, td);

    const neck = 0.09;
    this.head = pivot(this.body, 0, th + neck, 0);
    this.#buildHead(id, p, neck);

    this.armL = this.#arm(p, tw / 2 + 0.17, th - 0.13);
    this.armR = this.#arm(p, -tw / 2 - 0.17, th - 0.13);
    this.legL = this.#leg(p, tw * 0.25);
    this.legR = this.#leg(p, -tw * 0.25);

    this.shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    this.root.add(this.shadow);
    this.height = p.leg + th + neck + p.head[1];
    this.label = textSprite(p.label, { bg: p.corner, scale: p.referee ? 1.9 : 1.6, stroke: null });
    this.label.position.y = this.height + 0.62;
    this.root.add(this.label);

    // Props go in the hand nearer the opponent, so they never cover the face
    this.side = id === 'kaczynski' ? 1 : -1;
    this.main = this.side === 1 ? this.armL : this.armR;
    this.off = this.side === 1 ? this.armR : this.armL;
    this.props = {};
    if (!p.referee) this.#buildProps();
    this.reset();
  }

  #buildTorso(p, w, h, d) {
    const bag = new Bag().box(w, h, d, p.suit, [0, h / 2, 0]);
    const front = d / 2;
    if (p.referee) {
      for (let i = -3; i <= 3; i++) bag.box(0.11, h + 0.01, d + 0.02, '#1c1c22', [i * 0.22, h / 2, 0]);
      bag.box(0.36, 0.15, 0.08, '#d7263d', [0, h - 0.08, front + 0.03]);
    } else {
      // White shirt in the V of the jacket; only one of them wears a tie
      const v = new THREE.Shape([[-0.24, h], [0.24, h], [0, h * 0.34]].map(([x, y]) => new THREE.Vector2(x, y)));
      bag.add(new THREE.ShapeGeometry(v), '#ffffff', [0, 0, front + 0.012]);
      for (const s of [-1, 1]) bag.box(0.11, h * 0.62, 0.03, p.suit, [s * 0.2, h * 0.68, front + 0.02], [0, 0, s * -0.33]);
      if (p.tie) bag.box(0.12, h * 0.5, 0.03, p.tie, [0, h * 0.7, front + 0.03]).box(0.16, 0.11, 0.05, p.tie, [0, h - 0.05, front + 0.03]);
      else bag.add(new THREE.CircleGeometry(0.11, 3), p.skin, [0, h - 0.04, front + 0.02], [0, 0, -Math.PI / 2]); // open collar
      bag.box(w + 0.03, 0.16, d + 0.03, '#ffd23f', [0, 0.06, 0]); // boxing belt
    }
    this.body.add(bag.mesh());
  }

  #buildHead(id, p, neck) {
    const [w, h, d] = p.head;
    const bag = new Bag().add(slab(headShape(p), d - 0.08), p.skin);
    bag.tube(p.neck, p.neck * 1.1, neck + 0.24, p.skin, [0, 0, -0.04]);
    for (const s of [-1, 1]) bag.ball(0.13, p.skin, [s * w * 0.5, h * 0.5, -0.02], [0.6, 1.15, 0.8]);
    HAIR[id](bag, p);
    this.head.add(bag.mesh());

    // The portrait covers the front of the head and follows its outline
    const front = new THREE.ShapeGeometry(headShape(p, 0, 1, 1.05));
    const { position, uv } = front.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5 + position.getX(i) / (w * 1.06), 0.5 + (position.getY(i) - h / 2) / (h * 1.06));
    this.faces = faceTextures(id, p.skin, h / w);
    this.faceMaterial = new THREE.MeshLambertMaterial({ map: this.faces.normal });
    const face = new THREE.Mesh(front, this.faceMaterial);
    face.position.z = d / 2 + 0.012;
    this.head.add(face);

    // Festive headgear, worn only at the table so it never hides anyone's hair
    const hat = new Bag();
    if (p.referee) {
      for (const s of [-1, 1]) {
        hat.box(0.1, 0.6, 0.1, '#8a5a30', [s * 0.32, 0.28, 0], [0, 0, -s * 0.35]);
        hat.box(0.08, 0.32, 0.08, '#8a5a30', [s * 0.55, 0.36, 0], [0, 0, -s]);
      }
    } else {
      hat.tube(0.36, 0.38, 0.15, '#ffffff', [0, 0.04, 0], undefined, 10).cone(0.32, 0.56, '#d81f2f', [0.03, 0.36, 0], [0, 0, -0.12]);
      hat.ball(0.12, '#ffffff', [0.08, 0.66, 0]);
    }
    this.hat = hat.mesh();
    this.hat.position.set(p.referee ? 0 : 0.2, h + (id === 'tusk' ? 0.14 : 0), -0.12);
    this.hat.rotation.set(-0.2, 0, p.referee ? 0 : -0.3);
    this.head.add(this.hat);
  }

  #arm(p, x, y) {
    const arm = pivot(this.body, x, y, 0);
    const thick = p.referee ? 0.42 : 0.34;
    const bag = new Bag().box(thick, 0.8, thick + 0.02, p.suit, [0, -0.32, 0]);
    if (p.referee) {
      for (const at of [-0.2, -0.5]) bag.box(thick + 0.02, 0.12, thick + 0.04, '#1c1c22', [0, at, 0]);
      bag.box(thick - 0.04, 0.3, thick - 0.02, p.skin, [0, -0.86, 0]);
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
    const h = p.leg;
    const leg = pivot(this.root, x, h, 0);
    const wide = p.torso[0] * 0.43;
    leg.add(new Bag()
      .box(wide, h * 0.52, p.torso[2] * 0.86, p.legs, [0, -h * 0.25, 0])
      .box(wide * 0.76, h * 0.42, 0.38, p.referee ? p.legs : p.skin, [0, -h * 0.66, 0])
      .box(wide * 0.9, 0.2, 0.6, p.referee ? '#2b2b33' : '#f2f2f2', [0, -h + 0.1, 0.07])
      .mesh());
    return leg;
  }

  #buildProps() {
    const add = (name, object) => {
      this.main.hand.add(object);
      this.props[name] = object;
    };
    add('carp', carpBag().mesh());

    // The wafer is made of two pieces, because one of them has to snap off
    const wafer = new THREE.Group();
    const piece = () => new Bag().box(0.66, 0.05, 0.5, '#fffdf2', [0, 0, 0.25]).box(0.06, 0.07, 0.48, '#e0cf9c', [0, 0, 0.25]);
    wafer.add(piece().box(0.5, 0.07, 0.06, '#e0cf9c', [0, 0, 0.42]).mesh());
    wafer.tip = piece().mesh();
    wafer.add(wafer.tip);
    wafer.position.z = 0.15;
    wafer.rotation.z = this.side * -0.5;
    add('wafer', wafer);

    // "6" and "7" float over the palms. The viewer reads them left to right.
    for (const [name, digit, color] of [['six', 6, '#ffcf33'], ['seven', 7, '#ff4d6d']]) {
      const mesh = digitMesh(digit, color);
      mesh.scale.setScalar(0.17);
      this.body.add(mesh);
      this.props[name] = mesh;
    }
  }

  /** Neutral pose. The stage calls this every frame before a beat poses anyone. */
  reset() {
    this.root.visible = true;
    this.root.rotation.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.position.y = this.hip;
    this.head.rotation.set(0, 0, 0);
    for (const limb of [this.armL, this.armR, this.legL, this.legR]) limb.rotation.set(0, 0, 0);
    for (const prop of Object.values(this.props)) prop.visible = false;
    this.snap(0);
    this.label.visible = true;
    this.hat.visible = false;
    this.face('normal');
  }

  /** Breaks the wafer: 0 is whole, 1 means the tip has dropped away. */
  snap(p) {
    const tip = this.props.wafer?.tip;
    if (!tip) return;
    tip.position.set(0, -p * 0.12, 0.5 + p * 0.12);
    tip.rotation.set(p * 0.9, 0, p * 0.35);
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
