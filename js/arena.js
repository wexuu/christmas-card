// The static set: ring, corner trees, fairy lights, crowd, LED screen, snow, sky.
import * as THREE from '../vendor/three.module.js';
import { Bag, canvasTexture, fitText, paint, seeded } from './util.js';
import { treeBag } from './models.js';

export const RING = 3.7; // half-width between the corner posts
const FLOOR = -1.4;

/** Returns the front ropes, which close-ups hide so they don't cross faces. */
function buildRing(scene) {
  const front = new Bag();
  const bag = new Bag()
    .box(9.4, 0.2, 9.4, '#e8eef7', [0, -0.12, 0])
    .box(9.2, 1.2, 9.2, '#8f1522', [0, -0.8, 0])
    .box(60, 0.1, 60, '#1a2140', [0, FLOOR - 0.05, 0]);
  const corners = [['#d7263d', -1, 1], ['#1f6fd6', 1, 1], ['#ffffff', -1, -1], ['#ffffff', 1, -1]];
  for (const [color, sx, sz] of corners) {
    bag.box(0.24, 1.9, 0.24, color, [sx * RING, 0.93, sz * RING]);
    treeBag(bag, [sx * RING, 1.85, sz * RING], 0.72);
  }
  for (const y of [0.65, 1.15, 1.65]) {
    const color = y === 1.15 ? '#ffffff' : '#e03a4c';
    front.box(RING * 2, 0.06, 0.06, color, [0, y, RING]);
    bag.box(RING * 2, 0.06, 0.06, color, [0, y, -RING]);
    for (const s of [-1, 1]) bag.box(0.06, 0.06, RING * 2, color, [s * RING, y, 0]);
  }
  scene.add(bag.mesh());
  const frontRopes = front.mesh();
  scene.add(frontRopes);

  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({
      map: canvasTexture(1024, 1024, (g, w, h) => {
        g.fillStyle = '#dfe8f5';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#d7263d';
        g.lineWidth = 16;
        g.beginPath();
        g.arc(w / 2, h / 2, 300, 0, Math.PI * 2);
        g.stroke();
        // A snowflake in the middle: true at any point of the story
        g.strokeStyle = '#c9d5ea';
        g.lineWidth = 22;
        g.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          g.save();
          g.translate(w / 2, h / 2);
          g.rotate((i * Math.PI) / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -210);
          for (const s of [-1, 1]) {
            g.moveTo(0, -120);
            g.lineTo(s * 55, -175);
          }
          g.stroke();
          g.restore();
        }
        for (const y of [900, 120]) fitText(g, 'GALA WIGILIJNA', w / 2, y, 780, 90, { fill: '#1f6b3a' });
      }),
    }),
  );
  mat.position.y = -0.01;
  scene.add(mat);

  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 1.0),
    new THREE.MeshLambertMaterial({
      map: canvasTexture(1024, 112, (g, w, h) => {
        g.fillStyle = '#8f1522';
        g.fillRect(0, 0, w, h);
        fitText(g, 'WESOŁYCH ŚWIĄT', w / 2, h / 2 + 4, w - 60, 80, { fill: '#ffd95a' });
      }),
    }),
  );
  apron.position.set(0, -0.75, 4.61);
  scene.add(apron);
  return frontRopes;
}

/** Fairy lights along the top and bottom ropes, blinking in alternate groups. */
function buildLights(scene) {
  const spots = [];
  const frontSpots = [];
  const perSide = 15;
  for (const y of [1.58, 0.58]) {
    for (let i = 0; i < perSide; i++) {
      const p = -RING + ((i + 0.5) / perSide) * RING * 2;
      const dip = Math.abs(Math.sin(i * 1.3)) * 0.1;
      spots.push([p, y - dip, -RING], [-RING, y - dip, p], [RING, y - dip, p]);
      frontSpots.push([p, y - dip, RING]);
    }
  }
  // Front lights go last, so hiding them only means drawing fewer instances
  const withoutFront = spots.length;
  spots.push(...frontSpots);
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.085), new THREE.MeshBasicMaterial(), spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, y, z)));
  scene.add(mesh);
  const palette = ['#ff3b3b', '#ffd23f', '#38d66b', '#4fa8ff', '#ff7de0'].map((c) => new THREE.Color(c));
  const dim = palette.map((c) => c.clone().multiplyScalar(0.25));
  let step = -1;
  return (time, showFront) => {
    mesh.count = showFront ? spots.length : withoutFront;
    const next = Math.floor(time * 2.5);
    if (next === step) return;
    step = next;
    spots.forEach((_, i) => mesh.setColorAt(i, (i + step) % 2 ? palette[i % 5] : dim[i % 5]));
    mesh.instanceColor.needsUpdate = true;
  };
}

/** The crowd is two instanced groups that hop in turn. */
function buildCrowd(scene) {
  const rand = seeded(67);
  const person = (hat) => {
    const bag = new Bag().box(0.7, 0.9, 0.45, '#ffffff', [0, 0.45, 0]).box(0.46, 0.46, 0.42, '#f0c8a8', [0, 1.15, 0]);
    if (hat) bag.box(0.5, 0.1, 0.46, '#ffffff', [0, 1.4, 0]).cone(0.24, 0.4, '#ff5555', [0, 1.62, 0], undefined, 5);
    return bag.geometry();
  };
  const seats = [[], []];
  const row = (n, place) => {
    for (let i = 0; i < n; i++) if (rand() > 0.12) seats[rand() > 0.5 ? 1 : 0].push(place((i + 0.5) / n - 0.5));
  };
  for (let r = 0; r < 6; r++) {
    const d = 7.4 + r * 1.15;
    const y = FLOOR + r * 0.55;
    row(20 + r, (p) => [p * (20 + r * 2), y, -d, 0]);
    for (const s of [-1, 1]) row(14, (p) => [s * d, y, p * 15 - 1, -s * Math.PI / 2]);
  }
  row(16, (p) => [p * 16, FLOOR, 7.2, Math.PI]);

  const palette = ['#c8475a', '#3f7fc0', '#3f9a62', '#d9a13b', '#8a62b5', '#5a6884'].map((c) => new THREE.Color(c));
  const m = new THREE.Matrix4();
  const groups = seats.map((list, g) => {
    const mesh = new THREE.InstancedMesh(person(g === 0), paint, list.length);
    list.forEach(([x, y, z, turn], i) => {
      m.makeRotationY(turn).setPosition(x + (rand() - 0.5) * 0.3, y, z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, palette[Math.floor(rand() * palette.length)]);
    });
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  return (time, hype) => groups.forEach((mesh, i) => {
    mesh.position.y = Math.abs(Math.sin(time * 5 + i * 1.6)) * 0.28 * hype;
  });
}

/** Big LED screen behind the ring. */
function buildScreen(scene, name) {
  const tex = canvasTexture(1024, 512, () => {});
  const group = new THREE.Group();
  group.add(new Bag().box(9.4, 4.9, 0.3, '#262b3d').box(0.4, 7, 0.4, '#262b3d', [-3.8, -5, 0]).box(0.4, 7, 0.4, '#262b3d', [3.8, -5, 0]).mesh());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
  face.position.z = 0.17;
  group.add(face);
  group.position.set(0, 6.4, -12.6);
  scene.add(group);

  let shown = null;
  return (headline, status) => {
    if (headline + status === shown) return;
    shown = headline + status;
    tex.redraw((g, w, h) => {
      g.fillStyle = '#0a1230';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.05)';
      for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
      g.fillStyle = '#d7263d';
      g.fillRect(0, 0, w, 84);
      fitText(g, 'GALA WIGILIJNA', w / 2, 46, w - 80, 54);
      fitText(g, headline, w / 2, 200, w - 80, 170, { fill: '#ffd95a' });
      fitText(g, status, w / 2, 334, w - 120, 84, { fill: '#7dffb0' });
      fitText(g, name ? `KARTKA DLA: ${name}` : 'KARTKA DLA CIEBIE', w / 2, 446, w - 250, 76, { fill: '#ffffff' });
    });
  };
}

/** Snow is animated entirely in the vertex shader. */
function buildSnow(scene) {
  const rand = seeded(24);
  const n = 520;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set([rand() * 26 - 13, rand() * 14, rand() * 24 - 12], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, size: { value: 60 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time; uniform float size;
      void main() {
        vec3 p = position;
        float speed = 0.8 + fract(position.x * 7.3) * 0.9;
        p.y = mod(position.y - time * speed, 14.0) - 1.0;
        p.x += sin(time * 0.8 + position.z * 3.0) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(size / -mv.z, 1.5, 14.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, 0.85 * smoothstep(0.5, 0.25, d));
      }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);
  return material.uniforms;
}

function buildSky(scene) {
  scene.background = new THREE.Color('#131b45');
  scene.fog = new THREE.Fog('#131b45', 18, 62);
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#857ca6', 2.3));
  const key = new THREE.DirectionalLight('#fff0d8', 2.0);
  key.position.set(3, 8, 7);
  scene.add(key);

  const rand = seeded(5);
  const stars = [];
  for (let i = 0; i < 160; i++) stars.push(rand() * 160 - 80, 8 + rand() * 60, -75 - rand() * 10);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  const night = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#cfdcff', size: 2.5, sizeAttenuation: false, fog: false }));
  scene.add(night);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(4, 20), new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false }));
  moon.position.set(-15, 30, -72);
  scene.add(moon);

  const trees = new Bag();
  for (const [x, z, s] of [[-7.2, -11, 3], [7.2, -11, 3], [-12, -14, 4], [12, -14, 4]]) treeBag(trees, [x, FLOOR, z], s);
  scene.add(trees.mesh());
  return night;
}

export function buildArena(scene, name) {
  const night = buildSky(scene);
  const frontRopes = buildRing(scene);
  const blink = buildLights(scene);
  const crowd = buildCrowd(scene);
  const setScreen = buildScreen(scene, name);
  const snow = buildSnow(scene);
  return {
    setScreen,
    night, // the other stars, hidden until the first one has been seen
    snow,
    update(time, hype, showFront) {
      frontRopes.visible = showFront;
      blink(time, showFront);
      crowd(time, hype);
      snow.time.value = time;
    },
  };
}
