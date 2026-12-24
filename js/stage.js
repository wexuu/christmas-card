// Owns the renderer, camera and every actor. A frame is a pure function of time:
// reset() puts everything back to neutral, then the current beat poses it again.
import * as THREE from '../vendor/three.module.js';
import { clamp, decay, lerp, paint, smooth, textSprite } from './util.js';
import { buildArena } from './arena.js';
import { Person } from './people.js';
import { buildBombardiro, buildTralalero, buildTung } from './creatures.js';
import {
  buildBelt, buildDishcloth, buildDishes, buildJets, buildTable, buildTowel,
  pierogGeometry, presentMaterial, sixtySevenGeometry,
} from './models.js';

const HIT_WORDS = ['PLASK!', 'ŁUP!', 'CHRUP!'];

/** InstancedMesh refilled every frame: clear(), then push() what should be visible. */
class Pool {
  constructor(scene, geometry, material, max) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.frustumCulled = false;
    this.max = max;
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);
  }

  clear() { this.mesh.count = 0; this.mesh.visible = false; }

  push(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    if (this.mesh.count >= this.max) return;
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, rz);
    this.dummy.scale.setScalar(s);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(this.mesh.count++, this.dummy.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = true;
  }

  tint(colors) {
    for (let i = 0; i < this.max; i++) this.mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    return this;
  }
}

export class Stage {
  constructor(canvas, name, { calm }) {
    this.calm = calm;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 140);
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.shift = 0;

    const { scene } = this;
    this.arena = buildArena(scene, name);
    this.K = new Person('kaczynski');
    this.T = new Person('tusk');
    this.N = new Person('najman');
    for (const p of [this.K, this.T, this.N]) scene.add(p.root);

    this.tung = buildTung();
    this.tralalero = buildTralalero();
    this.croc = buildBombardiro();
    this.jets = buildJets(5);
    this.belt = buildBelt(name);
    this.table = buildTable(name);
    this.towels = [buildTowel(), buildTowel()];
    this.cloth = buildDishcloth();
    this.dishes = buildDishes();
    this.extras = [this.tung, this.tralalero, this.croc, ...this.jets, this.belt, this.table, ...this.towels, this.cloth, this.dishes];
    scene.add(...this.extras);

    this.presents = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), presentMaterial(name), 26)
      .tint(['#ff8d8d', '#8fe0a5', '#9cc8ff', '#ffd58a']);
    this.pierogi = new Pool(scene, pierogGeometry(), paint, 16);
    this.sixSevens = new Pool(scene, sixtySevenGeometry(), paint, 34);
    this.smoke = new Pool(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.8 }), 130)
      .tint(['#e0263b', '#ffffff', '#2c56c4', '#ffffff', '#e0263b']);
    this.pools = [this.presents, this.pierogi, this.sixSevens, this.smoke];

    this.stars = HIT_WORDS.map((word) => {
      const sprite = textSprite(word, { fill: '#ffe45c', stroke: '#c41020', scale: 2.6 });
      sprite.material.depthTest = false;
      sprite.renderOrder = 5;
      scene.add(sprite);
      return sprite;
    });
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h, false);
    this.arena.snow.size.value = h * 0.09 * this.renderer.getPixelRatio();
    this.camera.aspect = w / h;
    // Portrait phones get a taller field of view; the rest is done by dollying back.
    this.fov = lerp(58, 40, clamp((this.camera.aspect - 0.5) / 0.9));
  }

  reset() {
    this.K.reset();
    this.T.reset();
    this.N.reset();
    this.K.at(-1.35, 0, 0.8);
    this.T.at(1.35, 0, -0.8);
    this.N.at(0, -1.9, 0);
    for (const o of this.extras) o.visible = false;
    this.dishes.scale.setScalar(1);
    this.dishes.rotation.set(0, 0, 0);
    this.tung.sign.visible = true;
    for (const s of this.stars) s.visible = false;
    for (const p of this.pools) p.clear();
    this.frontRopes = true;
    this.punch = 0;
    this.shake = 0;
    this.hype = 0.5;
    this.shift = 0;
  }

  /** Relaxed boxing stance with a little bounce. */
  guard(person, t, offset = 0) {
    const bob = Math.sin(t * 7 + offset);
    person.body.position.y = person.hip + bob * 0.04;
    person.armL.rotation.set(-1.45 + bob * 0.08, 0, -0.2);
    person.armR.rotation.set(-1.45 - bob * 0.08, 0, 0.2);
    person.legL.rotation.x = -0.22;
    person.legR.rotation.x = 0.22;
  }

  /** The "six-seven" gesture: palms up, weighing two invisible things. */
  sixSeven(person, t, offset = 0) {
    const wave = Math.sin(t * 8 + offset);
    const place = (arm, side, w) => {
      arm.rotation.set(-1.25 - w * 0.35, 0, side * 0.32);
      return [side * 0.92, 1.45 + w * 0.42, 0.95];
    };
    const { six, seven } = person.props;
    six.visible = seven.visible = true;
    six.position.set(...place(person.armR, -1, wave));
    seven.position.set(...place(person.armL, 1, -wave));
    person.head.rotation.z = wave * 0.12;
  }

  /** Overhead swing of a held prop, landing at time `at`. */
  swing(person, t, at) {
    if (t < at - 0.45 || t > at + 0.6) return;
    const windup = smooth((t - at + 0.45) / 0.3);
    const strike = smooth((t - at + 0.13) / 0.13);
    const recover = smooth((t - at - 0.15) / 0.4);
    person.main.rotation.x = lerp(lerp(lerp(-1.45, -2.9, windup), -0.85, strike), -1.45, recover);
    person.body.rotation.x = 0.3 * strike * (1 - recover) - 0.15 * windup * (1 - strike);
    person.body.rotation.y = person.side * -0.5 * strike * (1 - recover);
  }

  /** Cartoon reaction, comic word and camera shake for a hit at time `at`. */
  hit(person, t, at, word, power = 1) {
    const k = decay(t, at, 4);
    if (k < 0.02) return;
    person.body.rotation.x = -0.65 * k * power;
    person.head.rotation.y = Math.sin((t - at) * 26) * 0.7 * k;
    person.root.position.y += Math.sin(clamp((t - at) / 0.35) * Math.PI) * 0.35 * power;
    if (t - at < 0.65) person.face('hit');
    this.shake = Math.max(this.shake, k * 0.22 * power);
    this.punch = Math.max(this.punch, k * 0.16 * power);
    this.word(word, t, at, person.root.position.x * 0.4, person.height + 0.7);
  }

  /** Comic sound word that pops up at time `at`. */
  word(text, t, at, x, y) {
    if (t < at || t - at > 0.75) return;
    const s = 2.7 * smooth((t - at) / 0.1);
    const sprite = this.stars[HIT_WORDS.indexOf(text)];
    sprite.visible = true;
    sprite.scale.set(s, s / 4, 1);
    sprite.position.set(x, y + (t - at) * 0.5, 1.4);
  }

  /** Falling 3D "67"s. */
  rain67(t, count = 24, fall = 3.2) {
    for (let i = 0; i < count; i++) {
      const x = ((i * 0.618) % 1) * 12 - 6;
      const z = ((i * 0.755) % 1) * 5 - 7;
      const y = 10 - ((t * fall + ((i * 0.57) % 1) * 11.5) % 11.5);
      this.sixSevens.push(x, y, z, Math.sin(i) * 0.4, Math.sin(t * 2 + i) * 0.7, Math.sin(t + i * 2) * 0.3, 0.11 + (i % 3) * 0.035);
    }
  }

  /**
   * Camera from keyframes [time, position, target, width, cut?].
   * `width` is how much of the world must fit across the screen at the target,
   * so the same shot works on a narrow phone and on a wide desktop.
   */
  shot(keys, t) {
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const p = b && !b[4] ? smooth((t - a[0]) / (b[0] - a[0])) : 0;
    const mix = (k) => a[k].map((v, n) => (b ? lerp(v, b[k][n], p) : v));
    this.pos.fromArray(mix(1));
    this.look.fromArray(mix(2));
    this.width = b ? lerp(a[3], b[3], p) : a[3];
  }

  render(time) {
    this.arena.update(time, this.hype, this.frontRopes);
    for (const prop of this.croc.props) prop.rotation.z = time * 22;

    const { camera } = this;
    const motion = this.calm ? 0.1 : 1;
    camera.fov = this.fov * (1 - this.punch * motion);
    const visible = 2 * Math.tan((this.fov * Math.PI) / 360) * camera.aspect;
    const offset = camera.position.copy(this.pos).sub(this.look);
    // Wide screens step back a little to leave room for captions above the heads
    const wide = camera.aspect > 1;
    const distance = Math.max(offset.length() * (wide ? 1.28 : 1), this.width / visible);
    offset.setLength(distance).add(this.look);
    const s = this.shake * motion;
    offset.x += Math.sin(time * 71) * s;
    offset.y += Math.sin(time * 83 + 1) * s;
    camera.lookAt(this.look);
    camera.rotateZ(Math.sin(time * 61) * s * 0.12);

    // Sit a little low, leaving the top to the captions. In the finale, slide the
    // picture away from the wishes card.
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.setViewOffset(w, h, wide ? w * 0.2 * this.shift : 0, h * (wide ? -0.09 : lerp(-0.07, 0.18, this.shift)), w, h);
    this.renderer.render(this.scene, camera);
  }
}
