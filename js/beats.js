// The show, beat by beat. Reorder, retime or swap entries freely: start times are
// derived from `dur`. All times inside a beat are seconds from its own start.
//
// The story: a gala of Christmas wishes for the recipient. Two opponents try to give
// the nicer wish, the referee scores every wish 67, and it ends in a draw, because
// every wish counts. The wishes card at the end repeats the wishes from the rounds.
// The only number in this world is 67.
//
//   screen     headline on the LED screen
//   camera     [time, position, target, width that must fit, cut?]
//   captions   [from, to, text, style?]      big headline, at most one per beat
//   banners    [from, to, corner, title, line?]  introductions
//   sounds     [time, effect or 'say', text?]
//   update     poses the actors for time t
import { lerp, seg, smooth } from './util.js';

const PI = Math.PI;

/** Tung Tung Tung Sahur carries the round card across the ring. */
function roundCard(id, theme) {
  const lines = ['RUNDA 67', theme];
  return {
    id,
    dur: 2.1,
    screen: theme,
    camera: [
      [0, [0, 2.9, 9.0], [0, 3.1, 0.8], 5.6],
      [2.1, [0, 3.0, 8.4], [0, 3.2, 0.8], 5.3],
    ],
    sounds: [[0.05, 'bell'], [0.3, 'say', `Runda sześćdziesiąta siódma: ${theme.toLowerCase()}!`]],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.K.at(-2.6, -1.6, 0.6);
      s.T.at(2.6, -1.6, -0.6);
      for (const p of [s.K, s.T]) p.label.visible = false;
      s.N.root.visible = false;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.tung.visible = true;
      s.tung.setSign(lines);
      s.tung.position.set(lerp(-0.4, 0.4, smooth(t / 2.1)), Math.abs(Math.sin(t * 9)) * 0.1, 1.1);
      s.tung.rotation.set(0, 0, Math.sin(t * 9) * 0.04);
    },
  };
}

/** Close-up introduction of one person. `eye` is the height the camera looks at. */
function introduce({ id, who, x, eye, width = 2.8, banner, spoken, pose }) {
  const dur = 3;
  return {
    id,
    dur,
    screen: banner[1],
    camera: [
      [0, [x * 0.4, 1.0, 6.4], [x, eye - 0.5, 0.4], 3.6],
      [0.5, [x * 0.7, eye - 0.5, 4.8], [x, eye - 0.1, 0.4], width + 0.2],
      [dur, [x * 1.2, eye - 0.3, 4.4], [x, eye - 0.05, 0.4], width],
    ],
    banners: [[0.15, dur, ...banner]],
    sounds: [[0, 'whoosh'], [0.35, 'horn'], [0.5, 'say', spoken], [0.6, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      for (const p of [s.K, s.T, s.N]) p.root.visible = false;
      const person = s[who];
      person.root.visible = true;
      person.label.visible = false;
      person.at(x, 0.4, lerp(2.6, 0, smooth(t / 0.6)));
      pose(s, person, t);
    },
  };
}

/** Both arms pumping in the air. */
function celebrate(p, t) {
  const pump = Math.abs(Math.sin(t * 6));
  p.root.position.y = pump * 0.12;
  p.armL.rotation.set(-2.7 - pump * 0.3, 0, 0.35);
  p.armR.rotation.set(-2.7 - pump * 0.3, 0, -0.35);
}

/** Gloves together in front of the chest, over and over. */
function clap(p, t) {
  const open = Math.abs(Math.sin(t * 9)) * 0.35;
  p.armL.rotation.set(-1.25, 0, -0.55 + open);
  p.armR.rotation.set(-1.25, 0, 0.55 - open);
}

// Everything a wish sends up rises behind the people, so it never covers a face.
const BEHIND = -2.4;

// How each wish is delivered. `p` is the speaker, `k` runs from 0 to 1 as the arms open.
const STYLE = {
  /** Glove on the heart, then hearts for the viewer. */
  hearts(s, p, t, k) {
    p.off.rotation.set(-1.15, 0, p.side * 0.65);
    p.main.rotation.set(-1.1 - k * 0.5, 0, p.side * (0.9 * k - 0.5));
    s.shower(s.hearts, t, 0.7, [p.root.position.x * 0.5, 2.0, BEHIND], { size: 0.24, spread: 3.0, rise: 1.7, count: 34, gap: 0.06 });
  },
  /** Slow, wide open arms and drifting stars. */
  stars(s, p, t, k) {
    const sway = Math.sin(t * 2) * 0.06;
    p.armL.rotation.set(-0.7 * k, 0, 1.5 * k + sway);
    p.armR.rotation.set(-0.7 * k, 0, -1.5 * k + sway);
    s.shower(s.stars, t, 0.6, [p.root.position.x * 0.5, 2.2, BEHIND], { size: 0.22, spread: 3.6, rise: 1.2, count: 34, gap: 0.06 });
  },
  /** A jump and a burst of confetti. */
  confetti(s, p, t, k) {
    p.root.position.y += Math.sin(seg(t, 0.5, 1.0) * PI) * 0.45;
    p.armL.rotation.set(-2.7 * k, 0, 0.4 * k);
    p.armR.rotation.set(-2.7 * k, 0, -0.4 * k);
    s.shower(s.confetti, t, 0.65, [p.root.position.x * 0.5, 2.8, BEHIND], { size: 0.17, spread: 3.8, rise: 4.0, fall: 1.9, count: 90, gap: 0.012, life: 2.9 });
  },
};

/**
 * One wish. The speaker steps up to the camera, the opponent listens and claps, and
 * the referee gives it 67. `answer` marks the wish that tries to top the previous one.
 */
function wish({ id, theme, who, text, spoken, style, answer = false }) {
  const dur = answer ? 3.9 : 3.7;
  const side = who === 'K' ? -1 : 1;
  return {
    id,
    dur,
    screen: theme,
    camera: [
      [0, [side * -0.6, 2.7, 7.2], [side * 0.3, 2.35, 0.4], 5.2],
      [0.8, [side * 0.2, 2.5, 6.4], [side * 0.25, 2.4, 0.6], 4.6],
      [dur, [side * 0.3, 2.5, 6.0], [side * 0.2, 2.4, 0.6], 4.5],
    ],
    captions: [[0.4, dur - 0.05, text, who === 'K' ? 'red' : 'blue']],
    sounds: [[0, 'whoosh'], [0.4, 'say', spoken], [0.6, style === 'confetti' ? 'pop' : 'chime'], [2.1, 'bell'], [2.3, 'cheer']],
    update(s, t) {
      s.hype = t > 2.2 ? 1 : 0.5;
      s.frontRopes = false;
      const speaker = s[who];
      const other = who === 'K' ? s.T : s.K;
      s.N.label.visible = false; // introduced already, and the caption needs the space
      other.label.visible = false;
      const step = smooth(t / 0.5);
      speaker.at(side * lerp(1.5, 0.95, step), lerp(0, 1.1, step), 0);
      other.at(side * -1.75, -0.5, side * 0.45);
      s.N.at(side * -0.45, -1.5, 0);
      // Showing off: the answer starts with a full turn
      if (answer) speaker.root.rotation.y = side * smooth(t / 0.6) * PI * 2;
      STYLE[style](s, speaker, t, smooth((t - 0.45) / 0.4));
      speaker.head.rotation.x = Math.sin(t * 7) * 0.05 * (1 - seg(t, 2.2, 2.6));
      speaker.head.rotation.z = Math.sin(t * 2.6) * 0.06;
      if (t < 1.8) s.guard(other, t * 0.4, 2);
      else clap(other, t);
      other.head.rotation.x = t > 1.4 ? Math.sin(t * 6) * 0.09 : 0; // nods: a good one
      s.score(smooth((t - 2.0) / 0.3), side * -1);
    },
  };
}

export const BEATS = [
  {
    id: 'intro',
    dur: 4.8,
    screen: 'KTO ŻYCZY LEPIEJ?',
    camera: [
      [0, [9, 7.5, 13], [0, 1.5, -2], 9],
      [2.4, [0, 3.4, 8.8], [0, 2.9, 0], 5.6],
      [4.8, [0, 2.9, 7.2], [0, 2.9, 0], 5.2],
    ],
    captions: [[0.4, 4.7, 'KTO ZŁOŻY CI LEPSZE ŻYCZENIA?', 'gold']],
    sounds: [[0.1, 'cheer'], [0.4, 'say', 'Dobry wieczór! Kto złoży Ci lepsze życzenia?'], [2.3, 'whoosh'], [2.5, 'horn']],
    update(s, t) {
      s.hype = 1;
      s.K.at(-1.35, 0, 0.35); // half turned, so both faces show
      s.T.at(1.35, 0, -0.35);
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      for (const p of [s.K, s.T, s.N]) p.label.visible = false; // the banners introduce them next
      s.belt.visible = true;
      s.belt.position.set(0, lerp(10, 4.75, smooth((t - 1.4) / 1.3)) + Math.sin(t * 2) * 0.06, -0.6);
      s.belt.rotation.set(0, Math.sin(t * 1.8) * 0.25, 0);
      s.belt.scale.setScalar(0.72);
      s.rain67(t, 12);
    },
  },

  introduce({
    id: 'intro-kaczynski',
    who: 'K',
    x: -1.4,
    eye: 2.3,
    banner: ['red', 'JAROSŁAW KACZYŃSKI', 'Czerwony narożnik · życzy z całego serca'],
    spoken: 'W czerwonym narożniku: Jarosław Kaczyński!',
    pose(s, p, t) {
      s.guard(p, t);
      p.armR.rotation.set(-0.3, 0, -2.3 + Math.sin(t * 8) * 0.2); // waves
    },
  }),
  introduce({
    id: 'intro-tusk',
    who: 'T',
    x: 1.4,
    eye: 2.75,
    banner: ['blue', 'DONALD TUSK', 'Niebieski narożnik · też z całego serca'],
    spoken: 'W niebieskim narożniku: Donald Tusk!',
    pose(s, p, t) {
      s.guard(p, t);
      p.armL.rotation.set(-0.3, 0, 2.3 + Math.sin(t * 8) * 0.2);
    },
  }),
  introduce({
    id: 'intro-najman',
    who: 'N',
    x: 0,
    eye: 2.75,
    width: 3.9, // room for the score card
    banner: ['black', 'MARCIN NAJMAN', 'Sędzia'],
    spoken: 'Sędziuje Marcin Najman!',
    pose(s, p, t) {
      p.armL.rotation.set(-0.3, 0, 0.35);
      p.head.rotation.x = Math.sin(t * 5) * 0.06;
      s.score(smooth((t - 0.7) / 0.3), -1); // the mark he will give to everybody
    },
  }),

  roundCard('card-zdrowie', 'ZDROWIE'),
  wish({
    id: 'zdrowie-kaczynski', theme: 'ZDROWIE', who: 'K', style: 'hearts',
    text: 'ZDROWIA PRZEZ CAŁY ROK!', spoken: 'Zdrowia przez cały rok!',
  }),
  wish({
    id: 'zdrowie-tusk', theme: 'ZDROWIE', who: 'T', style: 'hearts', answer: true,
    text: 'I SIŁ NA KAŻDY DZIEŃ!', spoken: 'I sił na każdy dzień!',
  }),

  roundCard('card-spokoj', 'SPOKÓJ'),
  wish({
    id: 'spokoj-tusk', theme: 'SPOKÓJ', who: 'T', style: 'stars',
    text: 'SPOKOJU W DOMU I W SERCU!', spoken: 'Spokoju w domu i w sercu!',
  }),
  wish({
    id: 'spokoj-kaczynski', theme: 'SPOKÓJ', who: 'K', style: 'stars', answer: true,
    text: 'I CZASU DLA BLISKICH!', spoken: 'I czasu dla bliskich!',
  }),

  {
    id: 'jets',
    dur: 4.6,
    screen: 'PREZENTY W DRODZE',
    camera: [
      [0, [0, 1.1, 7.5], [0, 5.2, -8], 7],
      [2.3, [0, 1.3, 7.0], [0, 6.4, -4], 7],
      [2.3, [0, 2.0, 9], [0, 4.0, -2], 7.5, true],
      [4.6, [0, 2.2, 8.4], [0, 3.8, -2], 7.5],
    ],
    captions: [[0.3, 4.5, 'MIKOŁAJ UTKNĄŁ? LECI POMOC!', 'gold']],
    sounds: [[0, 'jet'], [0.3, 'say', 'Mikołaj utknął? Leci pomoc!'], [2.4, 'jet'], [2.6, 'cheer']],
    update(s, t) {
      s.hype = 0.9;
      s.frontRopes = false;
      if (t < 2.3) {
        // First pass: out of the sky, straight over the camera
        flyJets(s, t, (time, side, row) => [side * 3.0, 6.3 + row * 0.5, -62 + time * 38 - row * 3.4], 0);
        s.shake = 0.16 * seg(t, 0.8, 1.8);
      } else {
        // Second pass: sideways between the ring and the screen
        flyJets(s, t - 2.3, (time, side, row) => [-19 + time * 17 - row * 2.6, 5.2 + side * 0.95, -3.4 - row * 0.4], PI / 2);
        s.shake = 0.18 * (1 - seg(t, 3.4, 4.6));
      }
      // Everyone looks up and waves
      [s.K, s.T, s.N].forEach((p, i) => {
        p.head.rotation.x = -0.3;
        p.label.visible = false;
        p.off.rotation.set(-0.3, 0, p.side * -(2.4 + Math.sin(t * 8 + i) * 0.25));
      });
    },
  },

  {
    id: 'bombardiro',
    dur: 5.2,
    screen: 'DOSTAWA!',
    camera: [
      [0, [2.5, 1.6, 8.5], [0, 5.2, -3], 7.5],
      [2.6, [0, 2.0, 8.5], [0, 4.6, -1], 7.5],
      [3.2, [0, 3.0, 7.8], [0, 2.7, 0], 5.8],
      [5.2, [0, 2.6, 7.0], [0, 2.5, 0.4], 5.4],
    ],
    captions: [[0.3, 5.1, 'BOMBARDIRO WIEZIE PREZENTY!', 'gold']],
    sounds: [[0, 'propeller'], [0.4, 'say', 'Bombardiro Crocodilo wiezie prezenty!'], [2.0, 'whoosh'], [2.7, 'thud'], [3.0, 'thud'], [3.3, 'thud'], [3.7, 'thud'], [4.0, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      s.croc.visible = true;
      // Flies in from the left, turned a little towards the camera
      const x0 = lerp(-13, 16, t / 4.8);
      s.croc.position.set(x0, 6.2 + Math.sin(t * 3) * 0.2, -3.2);
      s.croc.rotation.set(0.04, 1.05, Math.sin(t * 2.4) * 0.1 - 0.16);
      s.croc.scale.setScalar(0.78);
      // Two of the jets from the previous beat escort it
      [[1, -4.6, 2.3, -4], [3, -6.4, 0.2, -5]].forEach(([i, dx, dy, dz]) => {
        s.jets[i].visible = true;
        s.jets[i].position.set(x0 + dx, 6.2 + dy, -3.2 + dz);
        s.jets[i].rotation.set(0, 1.2, Math.sin(t * 3 + i) * 0.1);
      });
      for (let i = 0; i < 22; i++) {
        const x = ((i * 2.63) % 6.4) - 3.2;
        // Boxes in front of the fighters stay low so nobody is hidden
        const z = i % 3 === 0 ? 1.9 + (i % 2) * 0.6 : -1.5 - (i % 4) * 0.4;
        const size = 0.62 + (i % 3) * 0.13;
        const p = (t - 1.6 - i * 0.1) / 0.95;
        if (p <= 0) continue;
        const bounce = p > 1 ? Math.abs(Math.sin((p - 1) * 6)) * 0.5 * Math.exp(-(p - 1) * 3) : 0;
        const y = p < 1 ? lerp(5.7, size / 2, p * p) : size / 2 + bounce;
        const spin = Math.max(0, 1 - p) * 5;
        s.presents.push(x, y, z, spin, (i % 5) * 0.14 - 0.28 + spin, 0, size);
      }
      const look = 1 - seg(t, 2.6, 3.2);
      [s.K, s.T, s.N].forEach((p, i) => {
        p.label.visible = false;
        p.head.rotation.x = -0.35 * look;
        if (t > 3.0) celebrate(p, t + i * 0.2);
        else p.off.rotation.set(-0.3, 0, p.side * -(2.4 + Math.sin(t * 8 + i) * 0.25));
      });
      s.shake = 0.1 * seg(t, 2.5, 2.7) * (1 - seg(t, 3.6, 4.2));
    },
  },

  roundCard('card-radosc', 'RADOŚĆ'),
  wish({
    id: 'radosc-kaczynski', theme: 'RADOŚĆ', who: 'K', style: 'confetti',
    text: 'RADOŚCI Z MAŁYCH RZECZY!', spoken: 'Radości z małych rzeczy!',
  }),
  wish({
    id: 'radosc-tusk', theme: 'RADOŚĆ', who: 'T', style: 'confetti', answer: true,
    text: 'I SZCZĘŚCIA W NOWYM ROKU!', spoken: 'I szczęścia w Nowym Roku!',
  }),

  {
    id: 'draw',
    dur: 6.4,
    screen: 'REMIS!',
    camera: [
      [0, [0, 2.7, 7.4], [0, 2.7, 0.2], 6.0],
      [3.2, [0, 2.6, 7.0], [0, 2.6, 0.2], 5.8],
      [4.2, [0, 2.5, 5.8], [0, 2.4, 0.8], 4.4],
      [6.4, [0, 2.5, 5.4], [0, 2.4, 0.8], 4.2],
    ],
    captions: [[0.4, 6.3, 'REMIS! LICZY SIĘ KAŻDE ŻYCZENIE!', 'gold']],
    sounds: [[0.1, 'bell'], [0.5, 'say', 'Remis! Liczy się każde życzenie!'], [1.2, 'horn'], [1.4, 'cheer'], [4.0, 'chime'], [4.2, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      for (const p of [s.K, s.T, s.N]) p.label.visible = false;
      s.N.at(0, -1.3, 0);
      const lower = 1 - smooth((t - 3.0) / 0.4);
      s.score(smooth((t - 0.3) / 0.3) * lower, -1);
      s.score(smooth((t - 0.3) / 0.3) * lower, 1);
      if (t > 3.4) clap(s.N, t);
      const meet = smooth((t - 3.0) / 0.9); // from the six-seven gesture into a hug
      [[s.K, 0], [s.T, PI]].forEach(([p, offset]) => {
        const out = p.side * -1;
        p.at(out * lerp(1.75, 0.66, meet), lerp(0.7, 0.9, meet), out * -lerp(0.15, 0.8, meet));
        if (t < 3.0) {
          if (t > 0.8) s.sixSeven(p, t, offset);
          else s.guard(p, t, offset);
          return;
        }
        const pat = Math.sin(t * 8) * 0.12 * meet;
        p.main.rotation.set(-1.4 * meet, 0, p.side * 0.25 * meet);
        p.off.rotation.set(-1.45 * meet + pat, 0, p.side * 0.5 * meet);
        p.head.rotation.z = p.side * -0.1 * meet;
        p.body.rotation.z = Math.sin(t * 3) * 0.03 * meet;
      });
      if (t < 4.6) s.rain67(t, Math.round(26 * (1 - seg(t, 3.6, 4.6))));
      s.shower(s.hearts, t, 3.8, [0, 2.6, -0.6], { size: 0.2, spread: 2.6, count: 34 });
    },
  },

  {
    id: 'finale',
    dur: Infinity,
    finale: 3.4, // seconds until the wishes card and buttons appear
    screen: 'WESOŁYCH ŚWIĄT!',
    camera: [
      [0, [0, 5.5, 10], [0, 2.2, 0], 7],
      [3.2, [0, 3.1, 7.6], [0, 2.2, 0], 6.2],
      [20, [0, 2.8, 7.2], [0, 2.2, 0], 6.2],
    ],
    captions: [[0.3, 3.2, 'A TERAZ RAZEM DO STOŁU!', 'gold']],
    sounds: [[0, 'carol'], [0.4, 'say', 'A teraz razem do stołu!'], [0.6, 'cheer'], [3.4, 'say', 'Wesołych Świąt!']],
    update(s, t) {
      s.hype = 0.35;
      s.frontRopes = false;
      s.table.visible = true;
      s.table.position.set(0, 0, 1.0);
      s.K.at(-1.5, -0.4, 0.2);
      s.T.at(1.5, -0.4, -0.2);
      s.N.at(0, -0.9, 0);
      for (const [p, o] of [[s.K, 0], [s.T, 1.5], [s.N, 3]]) {
        p.label.visible = false;
        p.hat.visible = true;
        p.body.rotation.z = Math.sin(t * 1.8 + o) * 0.04;
        p.head.rotation.z = Math.sin(t * 1.8 + o) * 0.06;
        // Everybody waves to the viewer with the outer arm
        p.off.rotation.set(-0.3, 0, p.side * -(2.4 + Math.sin(t * 5 + o) * 0.2));
      }
      s.tung.visible = true;
      s.tung.sign.visible = false;
      s.tung.position.set(-3.0, Math.abs(Math.sin(t * 3)) * 0.06, -2.0);
      s.tung.rotation.set(0, 0.25, 0);
      s.tralalero.visible = true;
      s.tralalero.position.set(3.0, 0.4 + Math.abs(Math.sin(t * 3 + 1)) * 0.06, -2.0);
      s.tralalero.rotation.y = -0.6;
      // Bombardiro has landed beside the table, clear of the greeting on the screen
      s.croc.visible = true;
      s.croc.position.set(-2.2, 0.62 + Math.sin(t * 1.4) * 0.04, 2.5);
      s.croc.rotation.set(-0.08, 0.75, 0);
      s.croc.scale.setScalar(0.24);
      s.belt.visible = true;
      s.belt.scale.setScalar(0.5);
      s.belt.position.set(0, 0.62, 2.02);
      s.belt.rotation.set(0, 0, 0);
      for (let i = 3; i < 7; i++) s.presents.push(-3.0 + i, 0.3, 2.75 + (i % 2) * 0.3, 0, (i % 3) * 0.3 - 0.3, 0, 0.6);
      s.shift = smooth((t - 3.0) / 1.2);
    },
  },
];

/** Jets fly in a V. `path` maps (time, slot offsets) to a position; trails sample the past. */
function flyJets(s, t, path, heading) {
  s.jets.forEach((jet, i) => {
    const side = i - 2;
    jet.visible = true;
    jet.position.set(...path(t, side, Math.abs(side)));
    jet.rotation.set(0, heading, Math.sin(t * 6 + i) * 0.08);
  });
  // Pushed slot by slot so that the instance colours give each jet its own trail.
  for (let n = 1; n <= 25; n++) {
    for (let i = 0; i < 5; i++) {
      const side = i - 2;
      const [x, y, z] = path(t - 0.05 - n * 0.035, side, Math.abs(side));
      s.smoke.push(x, y + Math.sin(n * 2.1) * 0.1, z, n, i, 0, 0.18 + n * 0.028);
    }
  }
}
