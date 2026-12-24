# Optional face images

By default the card draws cartoon faces in code (`js/faces.js`). To replace one,
put a PNG in this folder with exactly one of these names:

- `kaczynski.png`
- `tusk.png`
- `najman.png`

Square images work best (256x256 is plenty); others are cropped to the centre.
The face fills the front of the character's blocky head. Use drawings you are
allowed to publish: this folder is public once deployed.

If a file is missing, the drawn face is used. The browser then logs a harmless
404 for that file in its developer console.
