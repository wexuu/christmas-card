// The three blocky people with photo faces. Forward is +z, feet are at y = 0.
import * as THREE from '../vendor/three.module.js';
import { Bag, textSprite } from './util.js';
import { digitMesh } from './models.js';
import { faceTexture } from './faces.js';
import { HEADS } from './heads.js';

const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const shadowGeometry = new THREE.CircleGeometry(0.8, 16).rotateX(-Math.PI / 2);

// Skin and hair colours are matched to the photos, because they continue around the
// sides of the head. `hairline` is how far down the sides the hair reaches (0 to 1).
const PEOPLE = {
  kaczynski: { // short and stocky
    label: 'KACZYŃSKI', skin: '#f3cbb0', hair: '#cdc9c4', hairline: 0.5, suit: '#23252d', tie: '#17181d', corner: '#d7263d', legs: '#d7263d',
    leg: 0.64, torso: [1.2, 0.96, 0.78], neck: 0.27, headWidth: 1.0,
  },
  tusk: { // tall and slim, open collar
    label: 'TUSK', skin: '#f0b59c', hair: '#9a8474', hairline: 0.52, suit: '#24305c', corner: '#1f6fd6', legs: '#1f6fd6',
    leg: 1.02, torso: [1.04, 1.04, 0.56], neck: 0.23, headWidth: 0.92,
  },
  najman: { // big and broad, shaved head
    label: 'NAJMAN · SĘDZIA', skin: '#d29d78', hair: '#c4936f', hairline: 0.4, suit: '#f4f4f4', corner: '#1c1c22', legs: '#1c1c22', referee: true,
    leg: 0.94, torso: [1.5, 1.12, 0.74], neck: 0.38, headWidth: 0.98,
  },
};
const HEAD_DEPTH = 0.84;

function pivot(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

/** Head outline between two heights (fractions from the crown), chin at y = 0. */
function headShape({ outline, w, h }, from = 0, to = 1, grow = 1) {
  const at = (f) => {
    const i = Math.max(1, outline.findIndex(([y]) => y >= f));
    const [y0, l0, r0] = outline[i - 1];
    const [y1, l1, r1] = outline[i];
    const p = (f - y0) / (y1 - y0);
    return [l0 + (l1 - l0) * p, r0 + (r1 - r0) * p];
  };
  const rows = [from, ...outline.map(([y]) => y).filter((y) => y > from && y < to), to];
  const point = (x, f) => new THREE.Vector2(x * w * grow, h * (0.5 + (0.5 - f) * grow));
  return new THREE.Shape([
    ...rows.map((f) => point(at(f)[0], f)),
    ...rows.toReversed().map((f) => point(at(f)[1], f)),
  ]);
}

/** Turns the outline from photo pixels into fractions of the head's width and height. */
function headFrom(id, width) {
  const { crop: [x, y, w, h], outline } = HEADS[id];
  const top = outline[0][0];
  const bottom = outline.at(-1)[0];
  return {
    w: width,
    h: (width * h) / w,
    outline: outline.map(([py, left, right]) => [
      py === top ? 0 : py === bottom ? 1 : (py - y) / h, (left - x) / w - 0.5, (right - x) / w - 0.5,
    ]),
  };
}

const slab = (shape, depth, bevel = 0.04) => new THREE.ExtrudeGeometry(shape, {
  depth, bevelSize: 0, bevelThickness: bevel, bevelSegments: 1, curveSegments: 1,
}).translate(0, 0, -depth / 2);

export class Person {
  constructor(id) {
    const p = PEOPLE[id];
    this.id = id;
    this.root = new THREE.Group();
    this.hip = p.leg;
    this.body = pivot(this.root, 0, this.hip, 0);
    const [tw, th, td] = p.torso;
    this.#buildTorso(p, tw, th, td);

    const neck = 0.07;
    this.head = pivot(this.body, 0, th + neck, 0);
    const head = headFrom(id, p.headWidth);
    this.#buildHead(id, p, head, neck);

    this.armL = this.#arm(p, tw / 2 + 0.17, th - 0.13);
    this.armR = this.#arm(p, -tw / 2 - 0.17, th - 0.13);
    this.legL = this.#leg(p, tw * 0.25);
    this.legR = this.#leg(p, -tw * 0.25);

    this.shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    this.root.add(this.shadow);
    this.height = p.leg + th + neck + head.h;
    this.label = textSprite(p.label, { bg: p.corner, scale: p.referee ? 1.7 : 1.4, stroke: null });
    this.root.add(this.label);

    // The arm nearer the opponent does the talking, so it never covers the face
    this.side = id === 'kaczynski' ? 1 : -1;
    this.main = this.side === 1 ? this.armL : this.armR;
    this.off = this.side === 1 ? this.armR : this.armL;
    this.digits = p.referee ? [] : [['6', 6, '#ffcf33'], ['7', 7, '#ff4d6d']].map(([, digit, color]) => {
      const mesh = digitMesh(digit, color);
      mesh.scale.setScalar(0.17);
      this.body.add(mesh);
      return mesh;
    });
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

  #buildHead(id, p, head, neck) {
    const { w, h } = head;
    const d = HEAD_DEPTH;
    const bag = new Bag().add(slab(headShape(head), d - 0.08), p.skin);
    bag.tube(p.neck, p.neck * 1.1, neck + 0.3, p.skin, [0, 0.03, -0.06]);
    for (const s of [-1, 1]) bag.ball(0.14, p.skin, [s * w * 0.47, h * 0.45, -0.05], [0.6, 1.25, 0.8]);
    // Hair wraps the top, the sides down to the hairline, and the back
    bag.add(slab(headShape(head, 0, p.hairline, 1.02), d - 0.08), p.hair);
    bag.add(slab(headShape(head, 0, 0.68, 1.03), 0.3), p.hair, [0, 0, -0.27]);
    this.head.add(bag.mesh());

    // The photo covers the front. Unlit, so it looks exactly like the photo.
    const front = new THREE.ShapeGeometry(headShape(head));
    const { position, uv } = front.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5 + position.getX(i) / w, position.getY(i) / h);
    this.faceMap = faceTexture(id, p.skin, h / w);
    const face = new THREE.Mesh(front, new THREE.MeshBasicMaterial({ map: this.faceMap }));
    face.position.z = d / 2 + 0.012;
    this.head.add(face);

    // Festive headgear, worn only at the table
    const hat = new Bag();
    if (p.referee) {
      for (const s of [-1, 1]) {
        hat.box(0.1, 0.6, 0.1, '#8a5a30', [s * 0.24, 0.24, 0], [0, 0, -s * 0.35]);
        hat.box(0.08, 0.32, 0.08, '#8a5a30', [s * 0.47, 0.32, 0], [0, 0, -s]);
      }
    } else {
      hat.tube(0.36, 0.38, 0.15, '#ffffff', [0, 0.04, 0], undefined, 10).cone(0.32, 0.56, '#d81f2f', [0.03, 0.36, 0], [0, 0, -0.12]);
      hat.ball(0.12, '#ffffff', [0.08, 0.66, 0]);
    }
    this.hat = hat.mesh();
    this.hat.position.set(p.referee ? 0 : 0.1, h - 0.06, -0.1);
    this.hat.rotation.set(-0.15, 0, p.referee ? 0 : -0.2);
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

  /** Neutral pose. The stage calls this every frame before a beat poses anyone. */
  reset() {
    this.root.visible = true;
    this.root.rotation.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.position.y = this.hip;
    this.head.rotation.set(0, 0, 0);
    for (const limb of [this.armL, this.armR, this.legL, this.legR]) limb.rotation.set(0, 0, 0);
    for (const digit of this.digits) digit.visible = false;
    this.label.visible = true;
    this.label.position.set(0, this.height + 0.32, 0);
    this.hat.visible = false;
  }

  at(x, z, turn = 0, y = 0) {
    this.root.position.set(x, y, z);
    this.root.rotation.y = turn;
    this.shadow.position.y = 0.02 - y;
    return this;
  }
}
