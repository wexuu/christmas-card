// Owns the renderer, camera and every actor. A frame is a pure function of time:
// reset() puts everything back to neutral, then the current beat poses it again.
import * as THREE from '../vendor/three.module.js';
import { clamp, lerp, paint, smooth } from './util.js';
import { buildArena } from './arena.js';
import { Person } from './people.js';
import { buildBombardiro, buildTralalero, buildTung } from './creatures.js';
import {
  buildGong, buildHat, buildHatBox, buildJets, buildTable, gloveGeometry, presentMaterial, sixtySevenGeometry, starTexture,
} from './models.js';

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
    this.gong = buildGong();
    this.hatBox = buildHatBox();
    this.table = buildTable(name);
    const lamp = new THREE.SpriteMaterial({ map: starTexture(), transparent: true, depthWrite: false, fog: false });
    this.star = new THREE.Sprite(lamp);
    this.lamps = [[0, 0.3, 5.0], [-3.35, 0.12, 1.75], [3.35, 0.12, 1.75]].map((at) => {
      const sprite = new THREE.Sprite(lamp);
      sprite.position.set(...at);
      this.croc.add(sprite);
      return sprite;
    });
    // Everybody gets a hat out of the same box
    this.hats = [
      this.K.hat, this.N.hat, this.T.hat,
      buildHat(this.tung, [0.05, 3.5, 0], [-0.1, 0, -0.15], 1.1),
      buildHat(this.tralalero, [0, 2.3, 0.75], [0.1, 0, -0.15], 1.0),
      buildHat(this.croc, [0, 0.75, 1.75], [-0.1, 0, -0.1], 1.7),
    ];
    this.extras = [this.tung, this.tralalero, this.croc, ...this.jets, this.gong, this.hatBox, this.table, this.star];
    scene.add(...this.extras);

    this.presents = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), presentMaterial(name), 26)
      .tint(['#ff8d8d', '#8fe0a5', '#9cc8ff', '#ffd58a']);
    this.gloves = new Pool(scene, gloveGeometry(), paint, 4).tint(['#d7263d', '#d7263d', '#1f6fd6', '#1f6fd6']);
    this.sixSevens = new Pool(scene, sixtySevenGeometry(), paint, 34);
    this.smoke = new Pool(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.8 }), 130)
      .tint(['#e0263b', '#ffffff', '#2c56c4', '#ffffff', '#e0263b']);
    this.pools = [this.presents, this.gloves, this.sixSevens, this.smoke];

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
    this.tung.sign.visible = false;
    this.gong.disc.rotation.set(0, 0, 0);
    this.hatBox.lid.rotation.set(0, 0, 0);
    for (const hat of this.hats) hat.visible = false;
    this.lights(0);
    this.arena.night.visible = false;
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

  /** The crew in their places at the back of the ring, once they have been introduced. */
  crew(t) {
    this.tung.visible = true;
    this.tung.position.set(-2.75, Math.abs(Math.sin(t * 3)) * 0.05, -2.3);
    this.tung.rotation.set(0, 0.25, 0);
    this.gong.visible = true;
    this.gong.position.set(1.55, 0, -2.9);
    this.gong.rotation.y = 0;
    this.tralalero.visible = true;
    this.tralalero.position.set(2.95, Math.abs(Math.sin(t * 3 + 1)) * 0.05, -2.1);
    this.tralalero.rotation.set(0, -0.75, 0);
  }

  /** Swing of the gong after it was hit `age` seconds ago. */
  ring(age) {
    if (age > 0) this.gong.disc.rotation.x = Math.sin(age * 11) * 0.45 * Math.exp(-age * 1.4);
  }

  /** Lamps on the plane, from 0 (off) to 1 (on). */
  lights(k) {
    this.lamps.forEach((sprite, i) => {
      sprite.visible = k > 0;
      sprite.scale.setScalar(Math.max(0.01, k * (i ? 1.8 : 2.6)));
    });
  }

  /** Presents hanging under the plane. Call after placing it. */
  cargo() {
    const v = new THREE.Vector3();
    this.croc.updateMatrixWorld(true);
    [[-0.5, -1.35, -0.9], [0.5, -1.3, -0.7], [0, -1.35, 0.2], [-0.45, -1.3, 1.1], [0.5, -1.35, 1.0], [0.05, -2.1, -0.3], [0, -2.05, 0.75]].forEach((at, i) => {
      this.croc.localToWorld(v.set(...at));
      this.presents.push(v.x, v.y, v.z, 0, this.croc.rotation.y + (i % 3) * 0.2, 0, (0.8 + (i % 2) * 0.12) * this.croc.scale.x);
    });
  }

  /** Hat number i on its way from the box (p = 0) to its head (p = 1). */
  wearHat(i, p) {
    const hat = this.hats[i];
    hat.visible = p > 0;
    if (p >= 1 || p <= 0) {
      hat.position.copy(hat.home);
      return;
    }
    hat.parent.updateWorldMatrix(true, false);
    const from = hat.parent.worldToLocal(this.hatBox.position.clone().setY(0.6));
    hat.position.lerpVectors(from, hat.home, smooth(p));
    hat.position.y += Math.sin(p * Math.PI) * 1.3;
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
    this.keepLabelsOnScreen();
    this.renderer.render(this.scene, camera);
  }

  /** Name labels near the edge slide inwards instead of being cut off. */
  keepLabelsOnScreen() {
    const { camera } = this;
    camera.updateMatrixWorld();
    const v = this.labelPoint ??= new THREE.Vector3();
    for (const { root, label } of [this.K, this.T, this.N]) {
      if (!root.visible || !label.visible) continue;
      root.updateMatrixWorld(true);
      label.getWorldPosition(v);
      const depth = v.clone().applyMatrix4(camera.matrixWorldInverse).z;
      if (depth > -0.1) continue;
      v.project(camera);
      const half = ((label.scale.x / 2) * camera.projectionMatrix.elements[0]) / -depth;
      const room = Math.max(0, 0.97 - half);
      if (Math.abs(v.x) <= room) continue;
      v.x = clamp(v.x, -room, room);
      label.position.copy(root.worldToLocal(v.unproject(camera)));
    }
  }
}
