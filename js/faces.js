// Cartoon faces drawn on canvas. Every face has three expressions.
// Optional images in /faces replace the drawings, see faces/README.md.
import { canvasTexture } from './util.js';

const S = 256;

function ellipse(g, x, y, rx, ry, fill, rot = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
}

function line(g, points, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(points[0], points[1]);
  if (points.length === 6) g.quadraticCurveTo(points[2], points[3], points[4], points[5]);
  else for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
}

function shape(g, points, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.fill();
}

function eyes(g, expr, { y, dx, r, iris, lid }) {
  for (const side of [-1, 1]) {
    const x = S / 2 + side * dx;
    if (expr === 'hit') {
      line(g, [x - side * 20, y - 14, x + side * 8, y, x - side * 20, y + 14], '#222', 8);
    } else if (expr === 'happy') {
      line(g, [x - 20, y + 6, x, y - 22, x + 20, y + 6], '#222', 8);
    } else {
      ellipse(g, x, y, r * 1.25, r, '#fff');
      ellipse(g, x, y + 1, r * 0.62, r * 0.62, iris);
      ellipse(g, x, y + 1, r * 0.3, r * 0.3, '#111');
      line(g, [x - r * 1.3, y - r * 0.55, x, y - r * 1.25, x + r * 1.3, y - r * 0.55], lid, 7);
    }
  }
}

function openMouth(g, y, w) {
  ellipse(g, S / 2, y, w, 22, '#5a1a1a');
  ellipse(g, S / 2, y + 10, w * 0.6, 9, '#e0707a');
}

function grin(g, y, w) {
  g.fillStyle = '#fff';
  g.strokeStyle = '#6b2b22';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(S / 2 - w, y);
  g.quadraticCurveTo(S / 2, y + 10, S / 2 + w, y);
  g.quadraticCurveTo(S / 2, y + 52, S / 2 - w, y);
  g.fill();
  g.stroke();
}

const FACES = {
  kaczynski(g, expr) {
    const hair = '#e9e9ea';
    ellipse(g, 52, 176, 30, 24, '#f3a898'); // round pink cheeks
    ellipse(g, 204, 176, 30, 24, '#f3a898');
    // Neat white hair, parted on one side
    shape(g, [0, 0, 256, 0, 256, 120, 238, 78, 206, 60, 84, 66, 40, 78, 18, 124, 0, 124], hair);
    line(g, [76, 34, 150, 40, 226, 70], '#c4c5ca', 5);
    line(g, [70, 30, 40, 50, 22, 100], '#c4c5ca', 5);
    eyes(g, expr, { y: 124, dx: 46, r: 15, iris: '#5b7285', lid: '#b98370' });
    line(g, [58, 150, 80, 158, 102, 150], '#cf9580', 5); // eye bags
    line(g, [154, 150, 176, 158, 198, 150], '#cf9580', 5);
    const lift = expr === 'normal' ? 0 : -8;
    line(g, [52, 96 + lift, 80, 90 + lift, 108, 102 + lift], '#aeb0b5', 13);
    line(g, [204, 96 + lift, 176, 90 + lift, 148, 102 + lift], '#aeb0b5', 13);
    ellipse(g, 128, 160, 21, 17, '#e39c84');
    if (expr === 'hit') openMouth(g, 212, 28);
    else if (expr === 'happy') grin(g, 194, 44);
    else line(g, [94, 212, 128, 198, 162, 212], '#94493c', 8); // pursed mouth
    line(g, [92, 240, 128, 252, 164, 240], '#d99c86', 5); // chin
  },

  tusk(g, expr) {
    const hair = '#b5763f';
    // Stubble
    shape(g, [0, 178, 50, 184, 90, 172, 166, 172, 206, 184, 256, 178, 256, 256, 0, 256], '#dba684');
    // Swept, ginger-to-grey hair
    shape(g, [0, 0, 256, 0, 256, 112, 240, 70, 214, 44, 150, 58, 96, 40, 44, 62, 16, 112, 0, 112], hair);
    line(g, [40, 36, 110, 10, 214, 34], '#d8a56e', 7);
    line(g, [0, 60, 6, 90, 10, 112], '#b9b0a6', 16);
    line(g, [256, 60, 250, 90, 246, 112], '#b9b0a6', 16);
    eyes(g, expr, { y: 120, dx: 46, r: 17, iris: '#3c86c9', lid: '#b67a58' });
    const lift = expr === 'normal' ? 0 : -8;
    line(g, [48, 90 + lift, 78, 76 + lift, 106, 92 + lift], '#a5672f', 12);
    line(g, [208, 90 + lift, 178, 76 + lift, 150, 92 + lift], '#a5672f', 12);
    line(g, [128, 112, 140, 150, 142, 164], '#c98a68', 7); // long nose
    line(g, [142, 166, 128, 174, 114, 164], '#c98a68', 7);
    line(g, [74, 168, 60, 190, 72, 212], '#c98a68', 5); // smile lines
    line(g, [182, 168, 196, 190, 184, 212], '#c98a68', 5);
    if (expr === 'hit') openMouth(g, 212, 28);
    else grin(g, expr === 'happy' ? 190 : 196, expr === 'happy' ? 50 : 40);
  },

  najman(g, expr) {
    shape(g, [0, 0, 256, 0, 256, 60, 200, 42, 56, 42, 0, 60], '#b98563'); // shaved head
    // Short beard
    shape(g, [0, 150, 30, 176, 66, 186, 100, 176, 156, 176, 190, 186, 226, 176, 256, 150, 256, 256, 0, 256], '#6e4c39');
    eyes(g, expr, { y: 114, dx: 48, r: 14, iris: '#4a3524', lid: '#8c5d40' });
    const lift = expr === 'normal' ? 0 : -8;
    line(g, [46, 82 + lift, 78, 78 + lift, 110, 94 + lift], '#2b1c14', 18);
    line(g, [210, 82 + lift, 178, 78 + lift, 146, 94 + lift], '#2b1c14', 18);
    line(g, [122, 106, 136, 126, 126, 148], '#a96f4c', 8); // boxer's nose
    ellipse(g, 128, 156, 27, 14, '#c2845e');
    if (expr === 'hit') openMouth(g, 212, 32);
    else if (expr === 'happy') grin(g, 194, 48);
    else line(g, [88, 206, 130, 220, 172, 198], '#3d1d16', 9); // confident smirk
  },
};

/** Returns { normal, hit, happy } textures for one character. */
export function faceTextures(id, skin) {
  const set = {};
  for (const expr of ['normal', 'hit', 'happy']) {
    set[expr] = canvasTexture(S, S, (g) => {
      g.fillStyle = skin;
      g.fillRect(0, 0, S, S);
      FACES[id](g, expr);
    });
  }

  const img = new Image();
  img.onload = () => {
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    for (const tex of Object.values(set)) {
      tex.redraw((g) => {
        g.fillStyle = skin;
        g.fillRect(0, 0, S, S);
        g.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      });
    }
  };
  img.src = `faces/${id}.png`;
  return set;
}
