# Face photos

Each head in the card shows one photo from this folder:

- `kaczynski.png`
- `tusk.png`
- `najman.png`

Authors and licences are in `CREDITS.md`, which the wishes card links to. Keep it
up to date: this folder is public once deployed, so use only photos whose licence
allows that.

To replace a photo:

1. Set its `crop` and `outline` in `js/heads.js` (pixels of the original photo).
2. Run `node tools/faces.mjs <folder with the originals>`. The originals are named
   `kaczynski`, `tusk` and `najman`, as .png or .jpg.
3. Match `skin` and `hair` in `js/people.js`, and check the result with
   `node tools/sheets.mjs`.

If a photo is missing, that head shows a plain smiley.
