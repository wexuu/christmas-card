// Crops the source photos into faces/*.png: node tools/faces.mjs <folder with originals>
// The folder must hold kaczynski, tusk and najman as .png or .jpg, downloaded from the
// pages listed in faces/CREDITS.md. The photos are only cropped and resized; everything
// outside the head is made transparent.
import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HEADS } from '../js/heads.js';

const HEIGHT = 512;
const dir = process.argv[2];
for (const [id, { crop: [x, y, w, h], outline }] of Object.entries(HEADS)) {
  const source = ['png', 'jpg'].map((ext) => `${dir}/${id}.${ext}`).find(existsSync);
  const k = HEIGHT / h;
  const width = Math.round(w * k);
  const points = [...outline.map(([py, left]) => [left, py]), ...outline.toReversed().map(([py, , right]) => [right, py])]
    .map(([px, py]) => `${(px - x) * k},${(py - y) * k}`).join(' ');
  // The stroke keeps a small margin, so the edge of the 3D head never samples transparency
  const mask = Buffer.from(`<svg width="${width}" height="${HEIGHT}"><polygon points="${points}" stroke="#000" stroke-width="10" stroke-linejoin="round"/></svg>`);
  const photo = await sharp(source).extract({ left: x, top: y, width: w, height: h }).resize(width, HEIGHT, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer();
  const file = fileURLToPath(new URL(`../faces/${id}.png`, import.meta.url));
  const { size } = await sharp(photo).composite([{ input: mask, blend: 'dest-in' }]).png({ palette: true, colours: 256, quality: 100, effort: 10 }).toFile(file);
  console.log(id, `${width}x${HEIGHT}`, `${Math.round(size / 1024)} KB`);
}
