// Caricature portraits drawn on canvas, three expressions each.
// Optional images in /faces replace the drawings, see faces/README.md.
//
// Coordinates: x runs from -100 to 100 across the head, y from 0 at the crown
// downwards; the height depends on the head's proportions.
import { canvasTexture, seeded } from './util.js';

const PX = 512;

// ---------------------------------------------------------------- brushes

/** Smooth stroke through a list of points. */
function stroke(g, pts, color, width, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  trace(g, pts);
  g.stroke();
  g.restore();
}

function trace(g, pts) {
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length - 2; i += 2) {
    g.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
  }
  g.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
}

function area(g, pts, fill) {
  g.fillStyle = fill;
  g.beginPath();
  trace(g, pts);
  g.closePath();
  g.fill();
}

function oval(g, x, y, rx, ry, fill, rot = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
}

/** Soft-edged patch of light or shade. */
function glow(g, x, y, rx, ry, rgb, alpha) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, `rgba(${rgb},${alpha})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

const both = (draw) => { draw(-1); draw(1); };
const flip = (pts, s) => pts.map((v, i) => (i % 2 ? v : v * s));

/**
 * One eye. `open` is the height of the visible slit; the lid hangs over it, so
 * a small value with a large `lid` gives a heavy, sleepy look.
 */
function eye(g, s, { x, y, w, open, iris, skin, line, lid, tilt = 0 }) {
  g.save();
  g.translate(s * x, y);
  g.rotate(s * tilt);
  oval(g, 0, 0, w, open + lid, skin);
  g.save();
  g.beginPath();
  g.ellipse(0, 0, w, open, 0, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#fbf7f1';
  g.fillRect(-w, -open, w * 2, open * 2);
  oval(g, 0, -open * 0.1, w * 0.46, w * 0.46, iris);
  oval(g, 0, -open * 0.1, w * 0.23, w * 0.23, '#0d0d10');
  oval(g, -w * 0.16, -open * 0.1 - w * 0.16, w * 0.1, w * 0.1, '#ffffff');
  g.restore();
  stroke(g, [-w - 1, open * 0.25, -w * 0.5, -open * 1.15, w * 0.5, -open * 1.15, w + 1, open * 0.25], line, 3.2);
  stroke(g, [-w, -open - lid * 0.35, 0, -open - lid * 1.25, w, -open - lid * 0.35], line, 1.8, 0.65);
  stroke(g, [-w * 0.8, open * 0.7, 0, open * 1.25, w * 0.8, open * 0.7], line, 1.4, 0.55);
  g.restore();
}

/** Eyes squeezed shut after a hit, or curved with a smile. */
function shutEye(g, s, x, y, w, happy, line) {
  if (happy) stroke(g, [s * (x - w), y + 3, s * x, y - 9, s * (x + w), y + 3], line, 4.5);
  else {
    stroke(g, [s * (x + w), y - 9, s * (x - w * 0.6), y], line, 4.5);
    stroke(g, [s * (x - w * 0.6), y, s * (x + w), y + 9], line, 4.5);
  }
}

function shout(g, y, w, h) {
  oval(g, 0, y, w, h, '#4a1114');
  oval(g, 0, y + h * 0.5, w * 0.6, h * 0.38, '#c9626a');
  g.fillStyle = '#fff';
  g.fillRect(-w * 0.55, y - h * 0.86, w * 1.1, h * 0.3);
}

/** Open smile with teeth. */
function grin(g, y, w, depth, lip) {
  const mouth = () => {
    g.beginPath();
    g.moveTo(-w, y - 4);
    g.quadraticCurveTo(0, y + 7, w, y - 4);
    g.quadraticCurveTo(w * 0.55, y + depth, 0, y + depth);
    g.quadraticCurveTo(-w * 0.55, y + depth, -w, y - 4);
    g.closePath();
  };
  g.save();
  mouth();
  g.fillStyle = '#5b1c1e';
  g.fill();
  g.clip();
  g.fillStyle = '#fffdf6';
  g.fillRect(-w, y - 6, w * 2, depth * 0.74);
  for (let i = -4; i <= 4; i++) stroke(g, [i * w * 0.2, y - 4, i * w * 0.2, y + depth * 0.66], '#c9bfb2', 0.9, 0.8);
  g.restore();
  mouth();
  g.strokeStyle = lip;
  g.lineWidth = 3;
  g.stroke();
}

// ---------------------------------------------------------------- portraits

const PORTRAITS = {
  kaczynski(g, expr, H) {
    const line = '#8d6353';
    const shade = '150,88,70';
    // Soft, pale, round face
    glow(g, 0, 60, 90, 60, '255,240,228', 0.55);
    both((s) => {
      glow(g, s * 100, 120, 46, 90, shade, 0.4);
      glow(g, s * 56, 126, 32, 26, '226,120,108', 0.42);
    });
    // Thinning hair combed across a high forehead: the scalp shows through
    const rand = seeded(11);
    area(g, [-104, -4, -40, -10, 60, -8, 104, -4, 104, 26, 80, 15, 30, 17, -20, 13, -62, 26, -84, 44, -104, 62], '#dcdbd9');
    for (let i = 0; i < 46; i++) {
      const x = -86 + rand() * 175;
      const y = rand() * 13;
      const tone = ['#ffffff', '#b9b9ba', '#eeeeec', '#a3a4a8'][i % 4];
      stroke(g, [x - 34, y + 12 + rand() * 4, x, y + 3, x + 34, y + 1], tone, 1.7, 0.85);
    }
    both((s) => {
      area(g, flip([104, 20, 88, 34, 83, 62, 89, 92, 104, 98], s), '#c9c9ca');
      for (let i = 0; i < 9; i++) stroke(g, flip([101 - i * 1.6, 26 + i * 2, 92 - i * 0.5, 60, 95, 92 - i], s), i % 2 ? '#f5f5f4' : '#a5a6aa', 1.6, 0.9);
    });
    // Forehead creases
    stroke(g, [-46, 43, 0, 38, 46, 43], line, 1.6, 0.4);
    stroke(g, [-38, 53, 0, 49, 38, 53], line, 1.6, 0.35);

    const lift = expr === 'normal' ? 0 : -5;
    both((s) => {
      glow(g, s * 40, 84, 30, 17, shade, 0.38); // deep-set eyes
      if (expr === 'normal') eye(g, s, { x: 40, y: 88, w: 14, open: 3.5, lid: 8, iris: '#5d6e78', skin: '#e4b7a1', line: '#5a4038', tilt: 0.1 });
      else shutEye(g, s, 40, 88, 15, expr === 'happy', '#4d362f');
      // Puffy bags
      stroke(g, flip([24, 99, 40, 107, 58, 97], s), line, 2.4, 0.75);
      stroke(g, flip([28, 106, 42, 114, 58, 105], s), line, 1.6, 0.45);
      // Bushy grey brows sloping down at the outer ends
      for (let i = 0; i < 13; i++) {
        const p = i / 12;
        const x = 19 + p * 44;
        const y = 73 + lift - Math.sin(p * 2.4) * 5 + p * 7;
        stroke(g, flip([x, y + 4, x + 5, y - 3, x + 9, y], s), i % 3 ? '#8f8d8c' : '#d6d4d1', 3.6);
      }
    });
    stroke(g, [-7, 78, -8, 86], line, 1.8, 0.5);
    stroke(g, [7, 78, 8, 86], line, 1.8, 0.5);

    // Broad, rounded nose
    glow(g, 0, 120, 25, 20, '214,120,100', 0.5);
    glow(g, -4, 110, 9, 16, '255,238,225', 0.7);
    stroke(g, [-20, 121, -25, 130, -13, 133], line, 3);
    stroke(g, [20, 121, 25, 130, 13, 133], line, 3);
    stroke(g, [-12, 133, 0, 138, 12, 133], line, 3);

    // Jowls and long folds
    both((s) => {
      stroke(g, flip([27, 124, 42, 138, 46, 156], s), line, 3, 0.8);
      stroke(g, flip([40, 160, 45, 170, 41, 180], s), line, 2.4, 0.6);
      glow(g, s * 66, 164, 30, 22, shade, 0.26);
    });
    if (expr === 'hit') shout(g, 158, 20, 14);
    else if (expr === 'happy') {
      stroke(g, [-34, 149, -12, 160, 12, 160, 34, 149], '#7e3f3a', 4.2);
      stroke(g, [-16, 167, 0, 171, 16, 167], line, 2, 0.6);
    } else {
      // Thin and straight, with one corner slyly raised
      stroke(g, [-34, 157, -12, 154, 12, 155, 36, 149], '#7e3f3a', 4);
      stroke(g, [-18, 164, 0, 167, 18, 163], line, 2, 0.6);
      stroke(g, [36, 144, 41, 149, 38, 155], line, 2.2, 0.8);
    }
    stroke(g, [-30, H - 12, 0, H - 4, 30, H - 12], line, 2.6, 0.6); // soft second chin
  },

  tusk(g, expr, H) {
    const line = '#96593c';
    const shade = '160,88,52';
    glow(g, 0, 78, 70, 50, '255,232,208', 0.55);
    both((s) => {
      glow(g, s * 100, 170, 48, 90, shade, 0.5); // lean cheeks
      glow(g, s * 58, 158, 24, 20, '228,112,84', 0.34);
    });
    // Greying stubble
    glow(g, 0, H - 30, 84, 56, '138,126,118', 0.5);
    for (let i = 0, dots = seeded(3); i < 260; i++) {
      const x = (dots() * 2 - 1) * 66;
      oval(g, x, H - 62 + dots() * 58 + Math.abs(x) * -0.45, 0.8, 1, 'rgba(110,98,92,.45)');
    }

    // Reddish-blond hair with volume, parted and swept across
    const rand = seeded(23);
    area(g, [-104, -6, 0, -12, 104, -6, 104, 74, 92, 56, 84, 34, 58, 36, 10, 42, -36, 34, -66, 28, -84, 48, -92, 78, -104, 88], '#bf9160');
    for (let i = 0; i < 64; i++) {
      const p = rand();
      const x = 74 - p * 170;
      const y = rand() * 26;
      const tone = ['#dcb68a', '#9c6d43', '#cb9c6b', '#e8d6bd', '#b27f4e'][i % 5];
      stroke(g, [x + 32, y - 3, x, y - 3 + p * 2, x - 32, y + 7 + p * 5], tone, 2.3, 0.85);
    }
    both((s) => {
      for (let i = 0; i < 11; i++) stroke(g, flip([102 - i, 44 + i, 95 - i * 0.5, 78, 98, 108 - i * 2], s), i % 2 ? '#dcd6cf' : '#a99e93', 2, 0.9);
    });
    stroke(g, [-46, 58, 0, 53, 46, 58], line, 2, 0.5);
    stroke(g, [-42, 68, 0, 64, 42, 68], line, 2, 0.5);
    stroke(g, [-34, 78, 0, 74, 34, 78], line, 1.8, 0.4);
    stroke(g, [-6, 90, -7, 101], line, 2, 0.5);
    stroke(g, [6, 90, 7, 101], line, 2, 0.5);

    const lift = expr === 'normal' ? 0 : -6;
    both((s) => {
      glow(g, s * 42, 106, 30, 16, shade, 0.34);
      if (expr === 'normal') eye(g, s, { x: 42, y: 113, w: 14.5, open: 4.8, lid: 7.5, iris: '#4a86b8', skin: '#d9a585', line: '#6d402a', tilt: 0.12 });
      else shutEye(g, s, 42, 112, 17, expr === 'happy', '#5f3724');
      stroke(g, flip([26, 124, 42, 132, 59, 121], s), line, 2.4, 0.75);
      stroke(g, flip([30, 132, 44, 138, 58, 129], s), line, 1.6, 0.45);
      // Crow's feet
      stroke(g, flip([66, 108, 80, 101], s), line, 2, 0.65);
      stroke(g, flip([67, 114, 83, 114], s), line, 2, 0.65);
      stroke(g, flip([65, 120, 79, 126], s), line, 2, 0.65);
      // Light, arched brows
      for (let i = 0; i < 13; i++) {
        const p = i / 12;
        const x = 19 + p * 44;
        const y = 95 + lift - Math.sin(p * 2.6) * 5 + p * 5;
        stroke(g, flip([x, y + 3, x + 5, y - 2, x + 9, y], s), i % 2 ? '#b99772' : '#94704e', 2.7);
      }
    });

    // Long, narrow nose
    glow(g, 0, 142, 12, 36, '255,232,205', 0.7);
    stroke(g, [-9, 108, -8, 130, -13, 152], line, 2, 0.5);
    stroke(g, [-16, 154, -19, 164, -8, 166], line, 3);
    stroke(g, [16, 154, 19, 164, 8, 166], line, 3);
    stroke(g, [-8, 166, 0, 171, 8, 166], line, 3);

    for (let i = 0; i < 46; i++) { // freckles
      const x = (rand() * 2 - 1) * 72;
      oval(g, x, 126 + rand() * 40 - Math.abs(x) * 0.1, 1.5, 1.3, 'rgba(158,96,58,.34)');
    }

    both((s) => {
      stroke(g, flip([23, 158, 46, 174, 55, 204], s), line, 3.8, 0.85); // deep smile lines
      stroke(g, flip([62, 168, 70, 188, 63, 212], s), line, 2.4, 0.5);
    });
    if (expr === 'hit') shout(g, 200, 23, 17);
    else grin(g, expr === 'happy' ? 190 : 193, expr === 'happy' ? 46 : 42, expr === 'happy' ? 25 : 15, '#a8645a');
    stroke(g, [-16, H - 34, 0, H - 30, 16, H - 34], line, 2, 0.5);
    stroke(g, [0, H - 20, 1, H - 10], line, 2.2, 0.55);
  },

  najman(g, expr, H) {
    const line = '#6d402c';
    const shade = '96,52,34';
    const dark = '#231812';
    glow(g, 0, 46, 74, 36, '255,220,190', 0.45);
    both((s) => glow(g, s * 104, 90, 42, 80, shade, 0.5));
    // Cropped hair, receding at the temples
    const rand = seeded(41);
    area(g, [-104, -6, 104, -6, 104, 52, 90, 34, 78, 17, 44, 21, 0, 17, -44, 21, -78, 17, -90, 34, -104, 52], '#4a372c');
    for (let i = 0; i < 260; i++) {
      const x = rand() * 200 - 100;
      const y = rand() * (Math.abs(x) > 86 ? 44 : 18);
      stroke(g, [x, y, x + 1, y + 3.5], i % 3 ? '#2b1d15' : '#6b5242', 1.3, 0.8);
    }
    stroke(g, [-44, 38, 0, 34, 44, 38], line, 2, 0.45);

    // Full beard with moustache
    area(g, [-104, 66, -92, 80, -84, 108, -62, 121, -40, 117, -26, 121, 0, 117, 26, 121, 40, 117, 62, 121, 84, 108, 92, 80, 104, 66, 104, H + 6, -104, H + 6], dark);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 200 - 100;
      const top = Math.abs(x) > 84 ? 78 : 121;
      const y = top + rand() * (H - top);
      stroke(g, [x, y, x + x * 0.03, y + 6], ['#40302a', '#120b08', '#574238', '#2f221c'][i % 4], 1.5, 0.75);
    }

    const lift = expr === 'normal' ? 0 : -7;
    both((s) => {
      glow(g, s * 38, 72, 32, 16, shade, 0.6);
      if (expr === 'normal') eye(g, s, { x: 38, y: 77, w: 14.5, open: 5.6, lid: 3, iris: '#3a2416', skin: '#c08a66', line: '#26150d', tilt: 0.02 });
      else shutEye(g, s, 38, 77, 14, expr === 'happy', '#1d110b');
      stroke(g, flip([24, 88, 38, 94, 52, 87], s), line, 2.2, 0.6);
      // Heavy brows, low towards the nose
      area(g, flip([12, 70 + lift, 14, 60 + lift, 40, 50 + lift, 66, 56 + lift, 72, 64 + lift, 44, 62 + lift, 14, 72 + lift], s), '#1b110c');
      for (let i = 0; i < 12; i++) stroke(g, flip([15 + i * 4.4, 68 - i * 0.7 + lift, 20 + i * 4.4, 56 - i * 0.2 + lift], s), '#3a271d', 1.8, 0.9);
    });
    if (expr === 'normal') { // frown
      stroke(g, [-5, 54, -7, 66], line, 2.8, 0.8);
      stroke(g, [5, 54, 7, 66], line, 2.8, 0.8);
    }

    // Broad boxer's nose with a kink
    glow(g, 1, 90, 10, 20, '255,214,180', 0.6);
    stroke(g, [-9, 70, -5, 82, -11, 98], line, 2.4, 0.6);
    stroke(g, [-22, 99, -28, 110, -12, 112], line, 3.4);
    stroke(g, [22, 99, 28, 110, 12, 112], line, 3.4);
    stroke(g, [-12, 112, 0, 116, 12, 112], line, 3.4);

    if (expr === 'hit') shout(g, 144, 24, 15);
    else if (expr === 'happy') grin(g, 136, 38, 22, '#a4605a');
    else {
      stroke(g, [-27, 143, 0, 140, 27, 143], '#a8665a', 6.5);
      stroke(g, [-29, 141, 0, 139, 29, 141], '#3d1a16', 2.6);
    }
  },
};

/** Returns { normal, hit, happy } textures. `aspect` is head height / width. */
export function faceTextures(id, skin, aspect) {
  const h = Math.round(PX * aspect);
  const set = {};
  for (const expr of ['normal', 'hit', 'happy']) {
    set[expr] = canvasTexture(PX, h, (g) => {
      g.fillStyle = skin;
      g.fillRect(0, 0, PX, h);
      g.save();
      g.translate(PX / 2, 0);
      g.scale(PX / 200, PX / 200);
      PORTRAITS[id](g, expr, 200 * aspect);
      g.restore();
    });
  }

  const img = new Image();
  img.onload = () => {
    const scale = Math.max(PX / img.naturalWidth, h / img.naturalHeight);
    const w2 = img.naturalWidth * scale;
    const h2 = img.naturalHeight * scale;
    for (const tex of Object.values(set)) {
      tex.redraw((g) => {
        g.fillStyle = skin;
        g.fillRect(0, 0, PX, h);
        g.drawImage(img, (PX - w2) / 2, (h - h2) / 2, w2, h2);
      });
    }
  };
  img.src = `faces/${id}.png`;
  return set;
}
