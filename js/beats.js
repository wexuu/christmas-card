// The show, beat by beat. Reorder, retime or swap entries freely: start times are
// derived from `dur`. All times inside a beat are seconds from its own start.
//
// The story: the loser washes up after Wigilia. Najman, a far too careful referee,
// stops every round. In the end he throws in the towel for both, it turns out to
// be a dishcloth, and everybody washes up together. Every text must serve that,
// and the only number in this world is 67.
//
//   screen     headline on the LED screen
//   camera     [time, position, target, width that must fit, cut?]
//   captions   [from, to, text, style?]      big headline, at most one per beat
//   banners    [from, to, corner, title, line]  fighter introductions
//   sounds     [time, effect or 'say', text?]
//   update     poses the actors for time t
import { lerp, seg, smooth } from './util.js';

const PI = Math.PI;

/** Tung Tung Tung Sahur carries the round card across the ring. */
function roundCard(id, dish) {
  const lines = ['RUNDA 67', dish];
  return {
    id,
    dur: 2.2,
    screen: dish,
    camera: [
      [0, [0, 2.9, 9.0], [0, 3.1, 0.8], 5.6],
      [2.2, [0, 3.0, 8.4], [0, 3.2, 0.8], 5.3],
    ],
    sounds: [[0.05, 'bell'], [0.3, 'say', `Runda sześćdziesiąta siódma: ${dish.toLowerCase()}!`]],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.K.at(-2.6, -1.6, 0.6);
      s.T.at(2.6, -1.6, -0.6);
      s.N.root.visible = false;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.tung.visible = true;
      s.tung.setSign(lines);
      s.tung.position.set(lerp(-0.4, 0.4, smooth(t / 2.2)), Math.abs(Math.sin(t * 9)) * 0.1, 1.1);
      s.tung.rotation.set(0, 0, Math.sin(t * 9) * 0.04);
    },
  };
}

/** Close-up introduction of one person. `eye` is the height the camera looks at. */
function introduce({ id, who, x, eye, banner, spoken, pose }) {
  const dur = 3.2;
  return {
    id,
    dur,
    screen: banner[1],
    camera: [
      [0, [x * 0.4, 1.0, 6.4], [x, eye - 0.4, 0.4], 3.4],
      [0.5, [x * 0.7, eye - 0.5, 4.8], [x, eye, 0.4], 2.7],
      [dur, [x * 1.2, eye - 0.3, 4.4], [x, eye + 0.05, 0.4], 2.5],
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
function celebrate(s, p, t) {
  const pump = Math.abs(Math.sin(t * 6));
  p.root.position.y = pump * 0.12;
  p.armL.rotation.set(-2.7 - pump * 0.3, 0, 0.35);
  p.armR.rotation.set(-2.7 - pump * 0.3, 0, -0.35);
}

/** The referee barges in between the fighters with his arms spread. */
function refereeStops(s, t, from) {
  const p = smooth((t - from) / 0.35);
  if (p <= 0) return;
  s.frontRopes = false;
  s.N.label.visible = false; // the caption needs that space
  s.N.at(0, lerp(-1.9, 0.9, p), 0);
  s.N.armL.rotation.z = 1.45 * p;
  s.N.armR.rotation.z = -1.45 * p;
  s.N.head.rotation.y = p * Math.sin(t * 5) * 0.35;
  s.K.root.position.x = lerp(s.K.root.position.x, -2.1, p);
  s.T.root.position.x = lerp(s.T.root.position.x, 2.1, p);
  s.punch = 0.12 * Math.max(0, 1 - Math.abs(t - from - 0.3) * 4);
}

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

/** Camera of a round: watch the fight, then rush in on the referee at `stop`. */
const roundCamera = (stop, dur) => [
  [0, [-1.6, 2.5, 7.2], [0, 2.2, 0], 5.4],
  [stop - 0.1, [0, 2.4, 6.6], [0, 2.2, 0], 5.0],
  [stop + 0.5, [0, 2.5, 5.8], [0, 2.5, 0.8], 5.0],
  [dur, [0, 2.5, 5.2], [0, 2.6, 0.9], 4.6],
];

export const BEATS = [
  {
    id: 'intro',
    dur: 4.8,
    screen: 'KTO ZMYWA?',
    camera: [
      [0, [9, 7.5, 13], [0, 1.5, -2], 9],
      [2.4, [0, 3.4, 8.8], [0, 2.8, 0], 5.6],
      [4.8, [0, 2.9, 7.2], [0, 2.8, 0], 5.2],
    ],
    captions: [[0.4, 4.8, 'PRZEGRANY ZMYWA PO WIGILII!', 'gold']],
    sounds: [[0.1, 'cheer'], [0.4, 'say', 'Dobry wieczór! Kto przegra, ten zmywa po Wigilii!'], [2.3, 'whoosh'], [2.5, 'horn']],
    update(s, t) {
      s.hype = 1;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.N.label.visible = false;
      // What the fight is about: a tower of dirty dishes
      s.dishes.visible = true;
      s.dishes.position.set(0, 0, 1.5);
      s.dishes.rotation.z = Math.sin(t * 3) * 0.03;
      s.belt.visible = true;
      s.belt.position.set(0, lerp(10, 4.9, smooth((t - 1.4) / 1.3)) + Math.sin(t * 2) * 0.06, -0.6);
      s.belt.rotation.set(0, Math.sin(t * 1.8) * 0.25, 0);
      s.belt.scale.setScalar(0.72);
      s.rain67(t, 12);
    },
  },

  introduce({
    id: 'intro-kaczynski',
    who: 'K',
    x: -1.4,
    eye: 1.95,
    banner: ['red', 'JAROSŁAW KACZYŃSKI', 'Czerwony narożnik · nie chce zmywać'],
    spoken: 'W czerwonym narożniku: Jarosław Kaczyński!',
    pose(s, p, t) {
      s.guard(p, t);
      p.armR.rotation.x = -2.5 + Math.sin(t * 8) * 0.2;
    },
  }),
  introduce({
    id: 'intro-tusk',
    who: 'T',
    x: 1.4,
    eye: 2.6,
    banner: ['blue', 'DONALD TUSK', 'Niebieski narożnik · też nie chce zmywać'],
    spoken: 'W niebieskim narożniku: Donald Tusk!',
    pose(s, p, t) {
      s.guard(p, t);
      p.armL.rotation.x = -2.5 + Math.sin(t * 8) * 0.2;
    },
  }),
  introduce({
    id: 'intro-najman',
    who: 'N',
    x: 0,
    eye: 2.5,
    banner: ['black', 'MARCIN NAJMAN', 'Sędzia · bardzo ostrożny'],
    spoken: 'Sędziuje bardzo ostrożny Marcin Najman!',
    pose(s, p, t) {
      // Already waving the cloth that will end the fight
      p.armL.rotation.z = 0.4;
      p.armR.rotation.set(-2.5 + Math.sin(t * 7) * 0.2, 0, -0.3);
      s.towels[0].visible = true;
      s.towels[0].position.set(p.root.position.x - 1.25, 3.5 + Math.sin(t * 7) * 0.12, 1.0);
      s.towels[0].rotation.set(1.3, 0, Math.sin(t * 7) * 0.3);
    },
  }),

  roundCard('card-pierogi', 'PIEROGI'),

  {
    id: 'pierogi',
    dur: 5,
    screen: 'PIEROGI',
    camera: roundCamera(2.4, 5),
    captions: [[2.5, 4.9, 'STOP! PIERÓG JEST GORĄCY!', 'red']],
    sounds: [[1.0, 'whoosh'], [1.5, 'slap'], [1.6, 'cheer'], [2.3, 'whistle'], [2.6, 'say', 'Stop! Pieróg jest gorący!']],
    update(s, t) {
      s.hype = 1;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      // One single pieróg flies, lands on the cheek and drops to the mat
      const flight = seg(t, 1.0, 1.5);
      const drop = seg(t, 1.5, 2.1);
      if (t < 1.0) s.pierogi.push(-0.55, 1.9 + smooth(t) * 0.4, 0.75, 0.4, 0, 0, 1.7);
      else {
        s.pierogi.push(
          lerp(-0.55, 1.05, flight) - drop * 0.6,
          lerp(2.3, 2.7, flight) + Math.sin(flight * PI) * 0.6 - drop * drop * 2.55,
          0.75 + drop * 0.8,
          (flight * 6 + 0.4) * (1 - drop), 0, flight * 5 * (1 - drop), 1.7,
        );
      }
      s.K.main.rotation.x = lerp(lerp(-1.6, -2.6, smooth(t / 0.9)), -1.3, smooth((t - 0.95) / 0.15));
      s.hit(s.T, t, 1.5, 'PLASK!', 0.8);
      refereeStops(s, t, 2.4);
    },
  },

  roundCard('card-karp', 'KARP'),

  {
    id: 'carp',
    dur: 5,
    screen: 'KARP',
    camera: roundCamera(2.4, 5),
    captions: [[2.5, 4.9, 'STOP! KARP MA OŚCI!', 'red']],
    sounds: [[1.4, 'slap'], [1.5, 'cheer'], [2.3, 'whistle'], [2.6, 'say', 'Stop! Karp ma ości!']],
    update(s, t) {
      s.hype = 1;
      for (const [p, o] of [[s.K, 0], [s.T, 2]]) {
        s.guard(p, t, o);
        p.hold('carp');
      }
      s.swing(s.T, t, 1.4);
      s.hit(s.K, t, 1.4, 'ŁUP!', 0.9);
      // The answer is stopped in mid-swing
      if (t > 2) s.K.main.rotation.x = lerp(-1.45, -2.6, smooth((t - 2) / 0.35));
      refereeStops(s, t, 2.4);
    },
  },

  {
    id: 'jets',
    dur: 4.8,
    screen: 'ESKORTA PREZENTÓW',
    camera: [
      [0, [0, 1.1, 7.5], [0, 5.2, -8], 7],
      [2.3, [0, 1.3, 7.0], [0, 6.4, -4], 7],
      [2.3, [0, 2.0, 9], [0, 4.0, -2], 7.5, true],
      [4.8, [0, 2.2, 8.4], [0, 3.8, -2], 7.5],
    ],
    captions: [[0.3, 4.7, 'MIKOŁAJ UTKNĄŁ! LECI ESKORTA!', 'gold']],
    sounds: [[0, 'jet'], [0.3, 'say', 'Mikołaj utknął! Leci eskorta prezentów!'], [2.4, 'jet'], [2.6, 'cheer']],
    update(s, t) {
      s.hype = 0.9;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      if (t < 2.3) {
        // First pass: out of the sky, straight over the camera
        flyJets(s, t, (time, side, row) => [side * 3.0, 6.3 + row * 0.5, -62 + time * 38 - row * 3.4], 0);
        s.shake = 0.16 * seg(t, 0.8, 1.8);
      } else {
        // Second pass: sideways between the ring and the screen
        flyJets(s, t - 2.3, (time, side, row) => [-19 + time * 17 - row * 2.6, 4.7 + side * 0.95, -3.4 - row * 0.4], PI / 2);
        s.shake = 0.18 * (1 - seg(t, 3.4, 4.6));
      }
      // Everyone ducks and looks up
      const duck = t < 2.3 ? seg(t, 1.0, 1.6) : 1 - seg(t, 4.0, 4.6);
      for (const p of [s.K, s.T, s.N]) {
        p.body.position.y -= duck * 0.3;
        p.head.rotation.x = -0.4 * duck;
        p.armL.rotation.x = p.armR.rotation.x = lerp(p.armL.rotation.x, -2.6, duck);
        p.label.visible = false;
        if (duck > 0.4) p.face('hit');
      }
    },
  },

  {
    id: 'bombardiro',
    dur: 5.4,
    screen: 'DOSTAWA!',
    camera: [
      [0, [2.5, 1.6, 8.5], [0, 5.2, -3], 7.5],
      [2.6, [0, 2.0, 8.5], [0, 4.4, -1], 7.5],
      [3.2, [0, 3.0, 7.8], [0, 2.6, 0], 5.8],
      [5.4, [0, 2.6, 7.0], [0, 2.3, 0.4], 5.4],
    ],
    captions: [[0.3, 5.2, 'PREZENTY WIEZIE BOMBARDIRO!', 'gold']],
    sounds: [[0, 'propeller'], [0.4, 'say', 'Prezenty wiezie Bombardiro Crocodilo!'], [2.0, 'whoosh'], [2.7, 'thud'], [3.0, 'thud'], [3.3, 'thud'], [3.7, 'thud'], [4.0, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.croc.visible = true;
      // Flies in from the left, turned a little towards the camera
      const x0 = lerp(-13, 16, t / 4.8);
      s.croc.position.set(x0, 6.0 + Math.sin(t * 3) * 0.2, -3.2);
      s.croc.rotation.set(0.04, 1.05, Math.sin(t * 2.4) * 0.1 - 0.16);
      s.croc.scale.setScalar(0.78);
      // Two of the jets from the previous beat still escort it
      [[1, -4.6, 2.3, -4], [3, -6.4, 0.2, -5]].forEach(([i, dx, dy, dz]) => {
        s.jets[i].visible = true;
        s.jets[i].position.set(x0 + dx, 6.0 + dy, -3.2 + dz);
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
      for (const p of [s.K, s.T, s.N]) {
        p.head.rotation.x = -0.45 * look;
        if (t > 3.2) p.face('happy');
      }
      if (t > 3.2) {
        celebrate(s, s.K, t);
        celebrate(s, s.T, t + 0.2);
      }
      s.shake = 0.1 * seg(t, 2.5, 2.7) * (1 - seg(t, 3.6, 4.2));
    },
  },

  roundCard('card-oplatek', 'OPŁATEK'),

  {
    id: 'oplatek',
    dur: 5,
    screen: 'OPŁATEK',
    camera: roundCamera(2.4, 5),
    captions: [[2.5, 4.9, 'STOP! ZŁAMANIE OPŁATKA!', 'red']],
    sounds: [[1.6, 'crack'], [2.3, 'whistle'], [2.6, 'say', 'Stop! Złamanie opłatka!']],
    update(s, t) {
      // Cheered up by the presents, both share the wafer nicely, and it snaps,
      // as it should. For this referee a break is a fracture.
      s.hype = 0.6;
      s.K.at(-1.7, 0, 0.8);
      s.T.at(1.7, 0, -0.8);
      const reach = smooth(t / 0.8);
      for (const p of [s.K, s.T]) {
        p.hold('wafer');
        p.face('happy');
        p.off.rotation.set(0, 0, p.side * -0.15);
        p.snap(smooth((t - 1.6) / 0.3));
      }
      s.K.main.rotation.x = lerp(-0.6, -1.85, reach);
      s.T.main.rotation.x = lerp(-0.6, -1.4, reach);
      s.word('CHRUP!', t, 1.6, 0, 3.9);
      refereeStops(s, t, 2.4);
      if (t > 2.5) for (const p of [s.K, s.T]) p.face('normal');
    },
  },

  {
    id: 'towel',
    dur: 4.4,
    screen: 'REMIS!',
    camera: [
      [0, [0, 2.6, 6.4], [0, 2.7, 0.4], 5.2],
      [1.4, [0, 2.5, 7.0], [0, 2.4, 0.4], 6.2],
      [4.4, [0, 2.4, 6.4], [0, 2.5, 0.4], 6.0],
    ],
    captions: [[0.4, 4.3, 'RĘCZNIK ZA OBU: REMIS!', 'red']],
    sounds: [[0.1, 'whistle'], [0.4, 'say', 'Ręcznik za obu! Remis!'], [0.7, 'whoosh'], [2.0, 'bell'], [2.2, 'horn'], [2.3, 'cheer']],
    update(s, t) {
      s.hype = 1;
      refereeStops(s, t + 1, 0);
      s.punch = 0;
      const throwing = smooth((t - 0.4) / 0.35);
      s.N.armL.rotation.set(-2.6 * (1 - throwing), 0, 1.45 * throwing);
      s.N.armR.rotation.set(-2.6 * (1 - throwing), 0, -1.45 * throwing);
      const flung = seg(t, 1.9, 2.2);
      [s.K, s.T].forEach((p, i) => {
        const side = i ? 1 : -1;
        const fly = seg(t, 0.55, 1.15);
        const towel = s.towels[i];
        towel.visible = true;
        towel.position.set(
          lerp(side * 1.0, p.root.position.x, fly) + side * flung * 1.6,
          lerp(3.3, p.height + 0.1, fly) + Math.sin(fly * PI) * 1.2 - flung * flung * (p.height + 0.05),
          lerp(1.1, 0.1, fly) - flung * 0.8,
        );
        towel.rotation.set(lerp(3, 0.45, fly), 0, side * lerp(4, 0.1, fly));
        if (fly >= 1 && t < 1.9) p.face('hit');
        // 67:67 as a gesture: both sides weigh exactly the same
        if (t > 2) {
          p.root.rotation.y = side * -0.2;
          s.sixSeven(p, t, i * PI);
        }
      });
      if (t > 2) s.rain67(t, 26);
    },
  },

  {
    id: 'dishcloth',
    dur: 3.6,
    screen: 'ZMYWAMY RAZEM',
    camera: [
      [0, [0, 2.6, 6.6], [0, 2.4, 0.8], 5.0],
      [0.8, [0, 2.4, 6.0], [0, 2.3, 0.8], 5.0],
      [3.6, [0, 2.4, 5.6], [0, 2.3, 0.8], 4.9],
    ],
    captions: [[0.4, 3.5, 'TO ŚCIERKA! ZMYWAMY RAZEM!', 'gold']],
    sounds: [[0, 'whoosh'], [0.4, 'say', 'To ścierka! Zmywamy razem!'], [1.2, 'cheer']],
    update(s, t) {
      s.hype = 0.9;
      s.frontRopes = false;
      s.N.label.visible = false;
      s.N.at(0, 0.5, 0);
      s.N.face(t > 0.5 ? 'happy' : 'normal');
      // He unfolds the towel in front of him: checks, a plate and bubbles
      const open = smooth(t / 0.5);
      s.N.armL.rotation.set(-1.15, 0, 0.12);
      s.N.armR.rotation.set(-1.15, 0, -0.12);
      s.cloth.visible = true;
      s.cloth.position.set(0, 1.5 - (1 - open) * 0.2, 1.62);
      s.cloth.scale.set(0.3 + open * 0.7, Math.max(0.05, open), 1);
      s.cloth.rotation.set(-0.06 + Math.sin(t * 5) * 0.03, 0, Math.sin(t * 3) * 0.03);
      s.K.at(-2.1, -0.2, 0.55);
      s.T.at(2.1, -0.2, -0.55);
      for (const [p, o] of [[s.K, 0], [s.T, 0.5]]) {
        p.head.rotation.y = p.side * 0.25;
        p.face(t < 1.2 ? 'normal' : 'happy');
        if (t > 1.2) celebrate(s, p, t + o);
      }
      s.dishes.visible = true;
      s.dishes.position.set(1.35, 0, 1.9);
      s.dishes.scale.setScalar(0.62);
    },
  },

  {
    id: 'finale',
    dur: Infinity,
    finale: 3.4, // seconds until the wishes card and buttons appear
    screen: 'WESOŁYCH ŚWIĄT!',
    camera: [
      [0, [0, 5.5, 10], [0, 2.0, 0], 7],
      [3.2, [0, 3.1, 7.6], [0, 2.0, 0], 6.2],
      [20, [0, 2.8, 7.2], [0, 2.0, 0], 6.2],
    ],
    captions: [[0.3, 3.2, 'ALE NAJPIERW KOLACJA!', 'gold']],
    sounds: [[0, 'carol'], [0.4, 'say', 'Ale najpierw kolacja!'], [0.6, 'cheer'], [3.4, 'say', 'Wesołych Świąt!']],
    update(s, t) {
      s.hype = 0.35;
      s.frontRopes = false;
      s.table.visible = true;
      s.table.position.set(0, 0, 1.0);
      s.K.at(-1.5, -0.4, 0.35);
      s.T.at(1.5, -0.4, -0.35);
      s.N.at(0, -1.1, 0, 0.35); // on a step, so the wafers don't cover him
      for (const [p, o] of [[s.K, 0], [s.T, 1.5], [s.N, 3]]) {
        p.face('happy');
        p.hat.visible = true;
        p.body.rotation.z = Math.sin(t * 1.8 + o) * 0.04;
        p.head.rotation.z = Math.sin(t * 1.8 + o) * 0.06;
      }
      // Nobody stops them this time
      s.K.hold('wafer');
      s.T.hold('wafer');
      s.K.main.rotation.set(-1.6, 0, 0);
      s.T.main.rotation.set(-1.15, 0, 0);
      for (const p of [s.K, s.T]) p.off.rotation.set(-2.5 + Math.sin(t * 5) * 0.25, 0, p.side * -0.4);
      s.N.armL.rotation.set(0, 0, 2.5 + Math.sin(t * 5) * 0.2);
      s.N.armR.rotation.set(0, 0, -2.5 + Math.sin(t * 5) * 0.2);
      s.croc.visible = true;
      s.croc.position.set(0.6, 5.7 + Math.sin(t * 1.4) * 0.15, -5.8);
      s.croc.rotation.set(0.12, 0.5 + Math.sin(t * 0.7) * 0.1, 0);
      s.croc.scale.setScalar(0.62);
      s.tung.visible = true;
      s.tung.sign.visible = false;
      s.tung.position.set(-3.0, Math.abs(Math.sin(t * 3)) * 0.06, -2.0);
      s.tung.rotation.set(0, 0.25, 0);
      s.tralalero.visible = true;
      s.tralalero.position.set(3.0, 0.4 + Math.abs(Math.sin(t * 3 + 1)) * 0.06, -2.0);
      s.tralalero.rotation.y = -0.6;
      s.belt.visible = true;
      s.belt.scale.setScalar(0.5);
      s.belt.position.set(0, 0.62, 2.02);
      s.belt.rotation.set(0, 0, 0);
      // The washing-up is still waiting
      s.dishes.visible = true;
      s.dishes.position.set(-2.6, 0, 2.5);
      s.dishes.scale.setScalar(0.6);
      for (let i = 1; i < 7; i++) s.presents.push(-3.0 + i, 0.3, 2.75 + (i % 2) * 0.3, 0, (i % 3) * 0.3 - 0.3, 0, 0.6);
      s.shift = smooth((t - 3.0) / 1.2);
    },
  },
];
