// Small maths, canvas and geometry helpers shared by every module.
import * as THREE from '../vendor/three.module.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const smooth = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
/** Progress of t through the window [a, b], clamped to 0..1. */
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/** 1 at the moment `at`, decaying afterwards; 0 before it. */
export const decay = (t, at, speed = 5) => (t < at ? 0 : Math.exp(-(t - at) * speed));

/** Deterministic pseudo-random generator, so every replay looks the same. */
export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const FONT = '"Arial Black", "Roboto Black", Impact, system-ui, sans-serif';

/** Creates a texture by drawing on a canvas. Call `redraw(fn)` to update it. */
export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.redraw = (fn) => {
    g.clearRect(0, 0, w, h);
    fn(g, w, h);
    tex.needsUpdate = true;
  };
  tex.redraw(draw);
  return tex;
}

/** Draws one centred line of text, shrinking it until it fits maxWidth. */
export function fitText(g, text, x, y, maxWidth, size, { fill = '#fff', stroke, lineWidth = 8 } = {}) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  let px = size;
  do {
    g.font = `900 ${px}px ${FONT}`;
    px -= 2;
  } while (px > 10 && g.measureText(text).width > maxWidth);
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lineWidth;
    g.strokeText(text, x, y);
  }
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

// One material for every vertex-coloured model keeps shader switches low.
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });

/**
 * Collects coloured primitives and bakes them into a single mesh,
 * so a model made of dozens of parts still costs one draw call.
 */
export class Bag {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.smooth = false; // switch on to keep rounded shading for what is added next
  }

  add(geometry, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    flat.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    ));
    if (!this.smooth) flat.computeVertexNormals(); // non-indexed, so this gives flat facets
    const c = new THREE.Color(color);
    const p = flat.attributes.position.array;
    for (const v of flat.attributes.normal.array) this.nor.push(v);
    for (let i = 0; i < p.length; i += 3) {
      this.pos.push(p[i], p[i + 1], p[i + 2]);
      this.col.push(c.r, c.g, c.b);
    }
    return this;
  }

  box(w, h, d, color, pos, rot) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, pos, rot);
  }

  ball(r, color, pos, scale, detail = 1) {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, pos, [0, 0, 0], scale);
  }

  cone(r, h, color, pos, rot, sides = 8) {
    return this.add(new THREE.ConeGeometry(r, h, sides), color, pos, rot);
  }

  tube(r1, r2, h, color, pos, rot, sides = 8) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, sides), color, pos, rot);
  }

  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return geo;
  }

  mesh() {
    return new THREE.Mesh(this.geometry(), paint);
  }
}

/** Camera-facing text label. */
export function textSprite(text, { fill = '#fff', stroke = '#000', bg, width = 512, height = 128, scale = 1.8 } = {}) {
  const tex = canvasTexture(width, height, (g, w, h) => {
    if (bg) {
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(6, 6, w - 12, h - 12, 26);
      g.fill();
    }
    fitText(g, text, w / 2, h / 2 + 4, w - 50, h * 0.7, { fill, stroke, lineWidth: 12 });
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, fog: false }));
  sprite.scale.set(scale, (scale * height) / width, 1);
  return sprite;
}
