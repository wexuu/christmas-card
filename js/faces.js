// The photo on the front of a head: faces/<id>.png, see faces/README.md.
import { canvasTexture } from './util.js';

const PX = 512;

/** Texture for a face. A plain smiley stands in until the photo has loaded. */
export function faceTexture(id, skin, aspect) {
  const w = Math.round(PX / aspect);
  const texture = canvasTexture(w, PX, (g) => {
    g.fillStyle = skin;
    g.fillRect(0, 0, w, PX);
    g.fillStyle = '#3a2a22';
    for (const x of [0.34, 0.66]) {
      g.beginPath();
      g.arc(w * x, PX * 0.46, 15, 0, Math.PI * 2);
      g.fill();
    }
    g.lineWidth = 11;
    g.lineCap = 'round';
    g.strokeStyle = '#3a2a22';
    g.beginPath();
    g.arc(w / 2, PX * 0.62, w * 0.2, 0.3, Math.PI - 0.3);
    g.stroke();
  });
  const photo = new Image();
  photo.onload = () => texture.redraw((g) => {
    g.fillStyle = skin; // behind the transparent corners
    g.fillRect(0, 0, w, PX);
    const scale = Math.max(w / photo.naturalWidth, PX / photo.naturalHeight);
    const pw = photo.naturalWidth * scale;
    const ph = photo.naturalHeight * scale;
    g.drawImage(photo, (w - pw) / 2, (PX - ph) / 2, pw, ph);
    texture.hasPhoto = true;
  });
  photo.src = `faces/${id}.png`;
  return texture;
}
