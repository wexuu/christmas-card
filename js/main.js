// Page wiring: name, screens, clock, overlays, sharing.
//
// Debug parameters:
//   ?t=23        skip the welcome screen and start at 23 s (silent)
//   &freeze=1    hold that exact moment
import { nameFromUrl, shareLink, cleanName } from './name.js';

const $ = (selector) => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const name = nameFromUrl();
const setState = (state) => { document.body.dataset.state = state; };

for (const el of document.querySelectorAll('.name')) el.textContent = name;
for (const el of document.querySelectorAll('.name-part')) el.hidden = !name;
document.title = name ? `Wesołych Świąt, ${name}!` : 'Wesołych Świąt!';

// ---------------------------------------------------------------- sharing

function setupShare() {
  const dialog = $('#share');
  const input = $('#share-name');
  const status = $('#share-status');
  const link = () => shareLink(input.value);
  const refresh = () => {
    $('#share-link').textContent = decodeURI(link());
    status.textContent = '';
  };

  for (const button of document.querySelectorAll('.open-share')) {
    button.addEventListener('click', () => {
      input.value = '';
      refresh();
      dialog.showModal();
    });
  }
  input.addEventListener('input', refresh);
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // Enter would otherwise just close the dialog
    (navigator.share ? $('#share-send') : $('#share-copy')).click();
  });

  $('#share-send').hidden = !navigator.share;
  $('#share-send').addEventListener('click', async () => {
    const who = cleanName(input.value);
    try {
      await navigator.share({
        title: 'Walka wieczoru w Wigilię',
        text: who ? `${who}, masz kartkę świąteczną! 🎄` : 'Masz kartkę świąteczną! 🎄',
        url: link(),
      });
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Nie udało się. Spróbuj skopiować link.';
    }
  });

  $('#share-copy').addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(link());
      copied = true;
    } catch {
      // Older browsers and some in-app browsers: select a temporary field instead
      const field = document.createElement('textarea');
      field.value = link();
      dialog.append(field);
      field.select();
      copied = document.execCommand('copy');
      field.remove();
    }
    status.textContent = copied ? 'Skopiowane! Wklej w wiadomości.' : 'Zaznacz i skopiuj link powyżej.';
  });
}

// ---------------------------------------------------------------- overlays

const shown = {};
/** Runs `render` only when the value has changed since the last frame. */
function onChange(key, value, render) {
  if (shown[key] === value) return;
  shown[key] = value;
  render();
}

function restartAnimation(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function drawOverlays({ caption, banner }) {
  onChange('caption', caption, () => {
    const el = $('#caption');
    el.textContent = caption?.[2] ?? '';
    // Whole sentences get smaller letters than short headlines
    el.className = `${caption?.[3] ?? ''} ${caption?.[2].length > 28 ? 'sentence' : ''}`;
    if (caption) restartAnimation(el, 'pop');
  });
  onChange('banner', banner, () => {
    const el = $('#banner');
    el.className = banner?.[2] ?? '';
    if (!banner) return;
    el.querySelector('strong').textContent = banner[3];
    el.querySelector('span').textContent = banner[4];
    restartAnimation(el, 'show');
  });
}

// ---------------------------------------------------------------- show

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

async function setupShow() {
  // Loaded on demand, so the greeting is visible before the 3D code arrives
  const [{ Stage }, { Timeline }, { BEATS }, { Sound }] = await Promise.all([
    import('./stage.js'), import('./timeline.js'), import('./beats.js'), import('./audio.js'),
  ]);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = $('#scene');
  const stage = new Stage(canvas, name, { calm });
  const timeline = new Timeline(BEATS);
  const sound = new Sound();
  const freeze = params.get('freeze') === '1';
  let playing = false;
  let failed = false;

  const play = (from = 0) => {
    timeline.seek(from);
    playing = true;
    setState('playing');
    if (from < timeline.finaleStart) sound.song('jingle');
  };

  $('#start').addEventListener('click', () => {
    sound.unlock();
    play();
  });
  $('#replay').addEventListener('click', () => {
    sound.unlock();
    play();
  });
  $('#mute').addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    const button = $('#mute');
    button.textContent = sound.muted ? '🔇' : '🔊';
    button.setAttribute('aria-pressed', String(sound.muted));
  });
  window.addEventListener('resize', () => stage.resize());
  document.addEventListener('visibilitychange', () => sound.setPaused(document.hidden));
  canvas.addEventListener('webglcontextlost', () => {
    failed = true;
    sound.stopSong();
    setState('plain');
  });

  /** Slow orbit behind the welcome screen. */
  const idle = (time) => {
    stage.reset();
    stage.arena.setScreen('WALKA WIECZORU', '67 RUND');
    stage.guard(stage.K, time * 0.5);
    stage.guard(stage.T, time * 0.5, 2);
    const angle = Math.sin(time * 0.12) * 0.5;
    stage.shot([[0, [Math.sin(angle) * 10, 3.6, Math.cos(angle) * 10], [0, 2.2, 0], 6]], 0);
  };

  let last = performance.now();
  const frame = (now) => {
    if (failed) return;
    requestAnimationFrame(frame);
    // Cap long gaps (background tab, slow phone) instead of skipping ahead
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (playing) {
      if (!freeze) timeline.advance(dt, (...cue) => sound.play(...cue));
      const view = timeline.apply(stage);
      drawOverlays(view);
      if (view.finished && document.body.dataset.state === 'playing') setState('finished');
      document.body.dataset.beat = view.beat;
      stage.render(timeline.time);
    } else {
      idle(now / 1000);
      stage.render(now / 1000);
    }
  };

  setState('welcome');
  $('#start').disabled = false;
  if (params.has('t')) play(Number(params.get('t')) || 0);
  requestAnimationFrame(frame);

  if (params.has('t')) window.card = { stage, timeline }; // for tools/verify.mjs
}

setupShare();
if (hasWebGL()) {
  setupShow().catch((error) => {
    console.error(error);
    setState('plain');
  });
} else {
  setState('plain');
}
