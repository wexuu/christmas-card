// The show, beat by beat. Reorder, retime or swap entries freely: start times are
// derived from `dur`. All times inside a beat are seconds from its own start.
//
// The story: two old rivals come to fight 67 rounds on Christmas Eve. Before the first
// punch lands, the referee sees the first star. It turns out to be Bombardiro with the
// presents, but on this evening peace holds anyway: the gloves come off and everyone
// sits down at one table. Rule for every beat: one short sentence says why it happens.
//
//   screen     [headline, state of the evening] on the LED screen
//   camera     [time, position, target, width that must fit, cut?]
//   captions   [from, to, text]               one headline or sentence per beat
//   banners    [from, to, colour, title, line]  introductions
//   sounds     [time, effect or 'say', text?]
//   update     poses the actors for time t
import { lerp, seg, smooth } from './util.js';

const PI = Math.PI;

const caption = (dur, text) => [[0.3, dur - 0.1, text]];

/** Close-up introduction of one person. `eye` is the height the camera looks at. */
function introduce({ id, who, x, eye, banner, spoken, pose }) {
  const dur = 2.8;
  return {
    id,
    dur,
    screen: [banner[1], '67 RUND'],
    camera: [
      [0, [x * 0.4, 1.0, 6.4], [x, eye - 0.5, 0.4], 3.6],
      [0.5, [x * 0.7, eye - 0.5, 4.8], [x, eye - 0.1, 0.4], 3.0],
      [dur, [x * 1.2, eye - 0.3, 4.4], [x, eye - 0.05, 0.4], 2.8],
    ],
    banners: [[0.15, dur, ...banner]],
    sounds: [[0, 'whoosh'], [0.35, 'horn'], [0.5, 'say', spoken], [0.6, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      alone(s);
      const person = s[who];
      person.root.visible = true;
      person.at(x, 0.4, lerp(2.6, 0, smooth(t / 0.6)));
      pose(s, person, t);
    },
  };
}

/** Hides all three people and their labels. */
function alone(s) {
  for (const p of people(s)) {
    p.root.visible = false;
    p.label.visible = false;
  }
}

const people = (s) => [s.K, s.T, s.N];

/** Standing at ease in the ring after the fight was stopped. `up` tilts the heads. */
function watching(s, t, up = 0.3) {
  s.K.at(-1.75, 0.1, 0.25);
  s.T.at(1.75, 0.1, -0.25);
  s.N.at(0, -0.9, 0);
  people(s).forEach((p, i) => {
    p.label.visible = false;
    p.head.rotation.x = -up;
    p.head.rotation.z = Math.sin(t * 2 + i) * 0.03;
  });
}

/** Presents that have landed, or are landing: `age(i)` is the time since box i left the plane. */
function presents(s, age, front = true) {
  for (let i = 0; i < 20; i++) {
    if (!front && i % 3 === 0) continue;
    const x = ((i * 2.63) % 6.4) - 3.2;
    // Boxes in front of the people stay low so nobody is hidden
    const z = i % 3 === 0 ? 2.1 + (i % 2) * 0.6 : -1.6 - (i % 4) * 0.4;
    const size = 0.62 + (i % 3) * 0.13;
    const p = age(i) / 0.95;
    if (p <= 0) continue;
    const bounce = p > 1 ? Math.abs(Math.sin((p - 1) * 6)) * 0.5 * Math.exp(-(p - 1) * 3) : 0;
    const y = p < 1 ? lerp(5.7, size / 2, p * p) : size / 2 + bounce;
    const spin = Math.max(0, 1 - p) * 5;
    s.presents.push(x, y, z, spin, (i % 5) * 0.14 - 0.28 + spin, 0, size);
  }
}

/** Bombardiro parked beside the others, small enough to sit at the table. */
function parked(s, t, p = 1) {
  s.croc.visible = true;
  s.croc.scale.setScalar(0.4);
  s.croc.position.set(lerp(-7, -1.35, p), lerp(6, 0.42, p) + Math.sin(t * 1.4) * 0.015, lerp(0, 2.75, p));
  s.croc.rotation.set(-0.03, 0.85, lerp(-0.3, 0, p));
}

/** Everyone around the table, bare hands, hats on. */
function atTheTable(s, t) {
  s.frontRopes = false;
  s.arena.night.visible = true;
  s.table.visible = true;
  s.table.position.set(0, 0, 1.0);
  s.K.at(-1.35, -0.4, 0.15);
  s.T.at(1.35, -0.4, -0.15);
  s.N.at(0, -0.7, 0);
  people(s).forEach((p, i) => {
    p.label.visible = false;
    p.gloves(false);
    p.body.rotation.z = Math.sin(t * 1.8 + i * 1.5) * 0.03;
    p.head.rotation.z = Math.sin(t * 1.8 + i * 1.5) * 0.05;
    p.armL.rotation.x = p.armR.rotation.x = -0.9; // hands on the table
  });
  s.tung.visible = true;
  s.tung.position.set(-2.75, Math.abs(Math.sin(t * 3)) * 0.04, -1.4);
  s.tung.rotation.set(0, 0.3, 0);
  s.tralalero.visible = true;
  s.tralalero.position.set(2.75, 0.25 + Math.abs(Math.sin(t * 3 + 1)) * 0.04, -1.0);
  s.tralalero.rotation.y = -0.55;
  parked(s, t);
  presents(s, () => 9, false);
  for (let i = 0; i < 4; i++) s.presents.push(0.55 + i * 0.75, 0.3, 2.75 + (i % 2) * 0.35, 0, (i % 3) * 0.3 - 0.3, 0, 0.6);
  for (let i = 0; i < 6; i++) s.wearHat(i, 1);
}

/** Jets fly in a V. `path` maps (time, slot offsets) to a position; trails sample the past. */
function flyJets(s, t, path, heading, pitch = 0) {
  s.jets.forEach((jet, i) => {
    const side = i - 2;
    jet.visible = true;
    jet.position.set(...path(t, side, Math.abs(side)));
    jet.rotation.set(pitch, heading, Math.sin(t * 6 + i) * 0.08);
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

const STAR = [0, 27.5, -50];

export const BEATS = [
  {
    id: 'intro',
    dur: 4.6,
    screen: ['WALKA WIECZORU', '67 RUND'],
    camera: [
      [0, [9, 7.5, 13], [0, 1.5, -2], 9],
      [2.4, [0, 3.4, 8.8], [0, 2.9, 0], 5.6],
      [4.6, [0, 2.9, 7.2], [0, 2.9, 0], 5.2],
    ],
    captions: caption(4.6, 'WALKA ODWIECZNYCH RYWALI: 67 RUND!'),
    sounds: [[0.1, 'cheer'], [0.4, 'say', 'Walka odwiecznych rywali: sześćdziesiąt siedem rund!'], [2.3, 'whoosh'], [2.5, 'horn']],
    update(s, t) {
      s.hype = 1;
      s.K.at(-1.35, 0, 0.35); // half turned, so both faces show
      s.T.at(1.35, 0, -0.35);
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      for (const p of people(s)) p.label.visible = false; // the banners introduce them next
      s.rain67(t, 14); // confetti for the 67 rounds just announced
    },
  },

  introduce({
    id: 'intro-kaczynski',
    who: 'K',
    x: -1.4,
    eye: 2.3,
    banner: ['red', 'JAROSŁAW KACZYŃSKI', 'Czerwony narożnik'],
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
    banner: ['blue', 'DONALD TUSK', 'Niebieski narożnik'],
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
    banner: ['black', 'MARCIN NAJMAN', 'Sędzia'],
    spoken: 'Sędzia: Marcin Najman!',
    pose(s, p, t) {
      p.armL.rotation.set(-0.5, 0, 0.35);
      p.armR.rotation.set(-0.5, 0, -0.35);
      p.head.rotation.x = Math.sin(t * 5) * 0.06;
    },
  }),
  {
    id: 'intro-tung',
    dur: 2.7,
    screen: ['TUNG TUNG TUNG SAHUR', '67 RUND'],
    camera: [
      [0, [-0.6, 1.6, 8.4], [0, 2.4, 0.4], 4.6],
      [2.7, [0.4, 2.0, 7.6], [0, 2.4, 0.4], 4.2],
    ],
    banners: [[0.15, 2.7, 'wood', 'TUNG TUNG TUNG SAHUR', 'Zapowiada rundy']],
    sounds: [[0, 'whoosh'], [0.4, 'thud'], [0.65, 'thud'], [0.9, 'thud'], [0.5, 'say', 'Rundy zapowiada Tung Tung Tung Sahur!'], [1.0, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      alone(s);
      s.tung.visible = true;
      s.tung.sign.visible = true;
      s.tung.setSign('67 RUND', 'WALKA WIECZORU');
      s.tung.position.set(0, Math.abs(Math.sin(t * 6)) * 0.16, 0.4);
      s.tung.rotation.set(0, lerp(1.2, 0, smooth(t / 0.5)), Math.sin(t * 6) * 0.04);
    },
  },
  {
    id: 'intro-tralalero',
    dur: 2.7,
    screen: ['TRALALERO TRALALA', '67 RUND'],
    camera: [
      [0, [0.6, 1.6, 8.0], [0, 1.75, 0.4], 5.0],
      [2.7, [-0.3, 2.0, 7.2], [0, 1.75, 0.4], 4.7],
    ],
    banners: [[0.15, 2.7, 'sea', 'TRALALERO TRALALA', 'Uderza w gong']],
    sounds: [[0, 'whoosh'], [0.4, 'say', 'W gong uderza Tralalero Tralala!'], [1.3, 'gong'], [1.5, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      alone(s);
      gongStrike(s, t, 1.3, 0);
    },
  },

  {
    id: 'card-round',
    dur: 2.4,
    screen: ['RUNDA 1 Z 67', 'ZARAZ GONG'],
    camera: [
      [0, [0, 2.9, 9.0], [0, 3.1, 0.8], 5.6],
      [2.4, [0, 3.0, 8.4], [0, 3.2, 0.8], 5.3],
    ],
    sounds: [[0.3, 'say', 'Runda pierwsza z sześćdziesięciu siedmiu!']],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.K.at(-2.6, -1.6, 0.6);
      s.T.at(2.6, -1.6, -0.6);
      for (const p of people(s)) p.label.visible = false;
      s.N.root.visible = false;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.tung.visible = true;
      s.tung.sign.visible = true;
      s.tung.setSign('RUNDA 1', 'Z 67');
      s.tung.position.set(lerp(-0.4, 0.4, smooth(t / 2.4)), Math.abs(Math.sin(t * 9)) * 0.1, 1.1);
      s.tung.rotation.set(0, 0, Math.sin(t * 9) * 0.04);
    },
  },

  {
    id: 'fight',
    dur: 3.8,
    screen: ['RUNDA 1 Z 67', 'WALKA TRWA'],
    camera: [
      [0, [0, 2.7, 8.0], [0, 2.3, -1.4], 6.6],
      [1.0, [0, 2.6, 7.8], [0, 2.3, -1.0], 6.4],
      [3.8, [0, 2.5, 6.2], [0, 2.4, 0.2], 4.6],
    ],
    captions: caption(3.8, 'GONG! RYWALE RUSZAJĄ DO WALKI!'),
    sounds: [[0.35, 'gong'], [0.5, 'say', 'Gong! Rywale ruszają do walki!'], [0.9, 'cheer'], [3.2, 'whoosh']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      s.crew(t);
      gongStrike(s, t, 0.35, -2.6);
      const close = smooth((t - 1.0) / 1.8);
      s.K.at(lerp(-2.1, -0.95, close), 0.5 + Math.sin(t * 2.2) * 0.15, 0.55);
      s.T.at(lerp(2.1, 0.95, close), 0.5 - Math.sin(t * 2.2) * 0.15, -0.55);
      s.N.at(-0.35, -1.7, 0);
      s.N.label.visible = false;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      // Both wind up for the first punch, which never lands
      const windup = smooth((t - 3.0) / 0.6);
      for (const p of [s.K, s.T]) {
        p.off.rotation.x = lerp(-1.45, -2.3, windup);
        p.body.rotation.y = p.side * -0.35 * windup;
      }
    },
  },

  {
    id: 'star',
    dur: 6,
    screen: ['PIERWSZA GWIAZDA', 'WALKA PRZERWANA'],
    camera: [
      [0, [0, 2.5, 6.6], [0, 2.7, 0.6], 5.2],
      [1.5, [0, 2.5, 6.8], [0, 2.8, 0.6], 5.4],
      [2.7, [0, 1.9, 8.6], [0, 8.1, -6], 7],
      [6, [0, 1.9, 8.4], [0, 8.1, -6], 7],
    ],
    captions: caption(6, 'PIERWSZA GWIAZDA SIĘ POJAWIŁA. CZAS ZAKOŃCZYĆ SPORY.'),
    sounds: [[0, 'whoosh'], [0.4, 'say', 'Pierwsza gwiazda się pojawiła. Czas zakończyć spory.'], [1.0, 'chime']],
    update(s, t) {
      s.hype = 0.25; // the crowd goes quiet
      s.frontRopes = false;
      s.crew(t);
      const stop = smooth(t / 0.3);
      watching(s, t, 0.35 * smooth((t - 1.0) / 0.5));
      s.K.root.position.x = lerp(-0.95, -1.85, stop);
      s.T.root.position.x = lerp(0.95, 1.85, stop);
      // The referee steps in between them and points at the sky
      s.N.at(0, lerp(-1.7, 0.75, stop), 0);
      const point = smooth((t - 0.6) / 0.4);
      s.N.armR.rotation.z = lerp(-1.45 * stop, -0.15, point);
      s.N.armL.rotation.z = lerp(1.45 * stop, 2.85 + Math.sin(t * 5) * 0.05, point);
      // Fists drop as they look up
      const drop = smooth((t - 1.0) / 0.6);
      for (const p of [s.K, s.T]) p.armL.rotation.x = p.armR.rotation.x = lerp(-1.6, 0, drop);
      s.star.visible = t > 0.6;
      s.star.position.set(...STAR);
      s.star.scale.setScalar(Math.max(0.01, 9 * smooth((t - 0.6) / 1.2) * (1 + Math.sin(t * 4) * 0.08)));
    },
  },

  {
    id: 'reveal',
    dur: 4.4,
    screen: ['CO TO ZA GWIAZDA?', 'WALKA PRZERWANA'],
    camera: [
      [0, [0, 1.9, 8.4], [0, 8.1, -6], 7],
      [2.4, [0, 1.9, 8.6], [0, 7.2, -5], 7.5],
      [4.4, [0, 1.9, 8.8], [0, 6.2, -4], 8],
    ],
    captions: caption(4.4, 'TO NIE GWIAZDA! TO LAMPY BOMBARDIRO CROCODILO!'),
    sounds: [[0, 'propeller'], [0.4, 'say', 'To nie gwiazda! To lampy Bombardiro Crocodilo!'], [2.6, 'cheer']],
    update(s, t) {
      s.hype = 0.6;
      s.frontRopes = false;
      s.crew(t);
      watching(s, t, 0.35);
      // The light flies straight at us and grows a crocodile behind it
      const p = smooth(t / 3.4);
      const x = Math.sin(p * PI) * 0.8;
      const y = lerp(STAR[1], 6.7, p);
      const z = lerp(STAR[2], -5.2, p);
      s.star.visible = p < 0.75;
      s.star.position.set(x, y, z);
      s.star.scale.setScalar(Math.max(0.01, 9 * (1 - seg(p, 0.35, 0.75))));
      s.croc.visible = p > 0.3;
      s.croc.position.set(x, y + Math.sin(t * 3) * 0.1, z);
      s.croc.rotation.set(0.12, Math.sin(t * 1.3) * 0.25, Math.sin(t * 2) * 0.08);
      s.croc.scale.setScalar(0.72);
      s.lights(smooth((p - 0.3) / 0.3));
    },
  },

  {
    id: 'cargo',
    dur: 5.2,
    screen: ['DOSTAWA', 'WALKA PRZERWANA'],
    camera: [
      [0, [1.5, 1.7, 8.6], [0, 5.0, -3], 7.6],
      [5.2, [-0.5, 1.9, 8.6], [0, 4.9, -3], 7.6],
    ],
    captions: caption(5.2, 'WIEZIE PREZENTY ZA MIKOŁAJA, BO MA WIĘKSZY BAGAŻNIK.'),
    sounds: [[0, 'propeller'], [0.4, 'say', 'Wiezie prezenty za Mikołaja, bo ma większy bagażnik.'], [2.6, 'propeller']],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.crew(t);
      watching(s, t);
      s.croc.visible = true;
      s.croc.position.set(lerp(-3.6, 2.4, t / 5.2), 6.3 + Math.sin(t * 3) * 0.15, -3.4);
      s.croc.rotation.set(0.04, 1.15, Math.sin(t * 2.4) * 0.06 - 0.08);
      s.croc.scale.setScalar(0.74);
      s.lights(0.6);
      s.cargo();
    },
  },

  {
    id: 'jets',
    dur: 5,
    screen: ['ESKORTA', 'WALKA PRZERWANA'],
    camera: [
      [0, [0, 1.1, 7.5], [0, 5.2, -8], 7],
      [2.1, [0, 1.3, 7.0], [0, 6.4, -4], 7],
      [2.1, [0, 1.9, 9], [0, 4.7, -2], 8.4, true],
      [5, [0, 2.0, 8.6], [0, 4.6, -2], 8.4],
    ],
    captions: caption(5, 'SOJUSZNICY Z\u00a0USA PILNUJĄ PREZENTÓW PO DRODZE.'),
    sounds: [[0, 'jet'], [0.4, 'say', 'Sojusznicy z USA pilnują prezentów po drodze.'], [2.2, 'jet'], [2.6, 'cheer']],
    update(s, t) {
      s.hype = 0.9;
      s.frontRopes = false;
      s.crew(t);
      watching(s, t);
      if (t < 2.1) {
        // First pass: out of the sky, straight over the camera
        flyJets(s, t, (time, side, row) => {
          const z = -62 + time * 40 - row * 3.4;
          return [side * 3.0, 6.3 + row * 0.5 + Math.max(0, -z) * 0.34, z]; // stays above the LED screen
        }, 0, 0.3);
        s.shake = 0.14 * seg(t, 0.8, 1.7);
        return;
      }
      // Second pass: sideways, around the plane they protect
      const x0 = -6 + (t - 2.1) * 4;
      const slots = [[-3.4, 2.1, -1], [3.6, 1.5, -2.2], [6.2, -0.1, -1.4], [-5.2, -0.4, -1.8], [-1.2, 2.9, -2.6]];
      flyJets(s, x0, (x, side) => {
        const [dx, dy, dz] = slots[side + 2];
        return [x + dx, 6.0 + dy, -3.8 + dz];
      }, PI / 2);
      s.croc.visible = true;
      s.croc.position.set(x0, 5.9 + Math.sin(t * 3) * 0.12, -3.8);
      s.croc.rotation.set(0.04, 1.25, -0.06);
      s.croc.scale.setScalar(0.62);
      s.lights(0.6);
      s.cargo();
    },
  },

  {
    id: 'presents',
    dur: 4.2,
    screen: ['PREZENTY', 'WALKA PRZERWANA'],
    camera: [
      [0, [0, 2.4, 8.4], [0, 3.9, 0], 7.0],
      [1.6, [0, 2.8, 7.8], [0, 2.7, 0.4], 6.0],
      [4.2, [0, 2.6, 7.0], [0, 2.4, 0.8], 5.4],
    ],
    captions: caption(4.2, 'TE PREZENTY SĄ DLA CIEBIE!'),
    sounds: [[0, 'whoosh'], [0.4, 'say', 'Te prezenty są dla Ciebie!'], [1.0, 'thud'], [1.3, 'thud'], [1.6, 'thud'], [2.0, 'thud'], [2.2, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.frontRopes = false;
      s.crew(t);
      watching(s, t, 0.3 * (1 - seg(t, 1.2, 1.8)));
      const x0 = -1 + t * 6;
      s.croc.visible = t < 3;
      s.croc.position.set(x0, 6.4, -3.4);
      s.croc.rotation.set(0.04, 1.15, -0.1);
      s.croc.scale.setScalar(0.72);
      s.lights(0.6);
      presents(s, (i) => t - 0.1 - i * 0.09);
      s.shake = 0.08 * seg(t, 0.9, 1.1) * (1 - seg(t, 2.2, 2.8));
    },
  },

  {
    id: 'truce',
    dur: 5.4,
    screen: ['ROZEJM', 'KONIEC WALKI'],
    camera: [
      [0, [0, 2.9, 7.8], [0, 2.5, 0.4], 5.4],
      [2.0, [0, 2.8, 7.4], [0, 2.4, 0.6], 5.0],
      [5.4, [0, 2.6, 6.8], [0, 2.4, 0.8], 4.4],
    ],
    captions: caption(5.4, 'GWIAZDA CZY SAMOLOT, W WIGILIĘ JEST ZGODA!'),
    sounds: [[0.4, 'say', 'Gwiazda czy samolot, w Wigilię jest zgoda!'], [1.1, 'thud'], [1.3, 'thud'], [2.9, 'chime'], [3.1, 'cheer']],
    update(s, t) {
      s.hype = t > 2.8 ? 1 : 0.4;
      s.frontRopes = false;
      s.crew(t);
      s.arena.night.visible = true;
      presents(s, () => 9);
      s.N.at(0, -0.9, 0);
      s.N.label.visible = false;
      const off = t > 0.8; // the gloves come off...
      const meet = smooth((t - 1.5) / 1.1); // ...and the hands meet
      [s.K, s.T].forEach((p, i) => {
        p.label.visible = false;
        p.gloves(!off);
        const side = p.side; // the direction this one has to face
        p.at(-side * lerp(1.75, 0.74, meet), lerp(0.1, 0.5, meet), side * lerp(0.25, 1.25, meet));
        p.head.rotation.y = -side * 0.75 * meet; // still looking towards the viewer
        const shake = Math.sin(t * 9) * 0.07 * seg(t, 2.6, 2.8);
        p.off.rotation.x = lerp(-0.5 * smooth(t / 0.5), i ? -1.3 : -1.72, meet) + shake;
        p.main.rotation.x = -0.5 * smooth(t / 0.5) * (1 - meet);
        // The empty gloves fall and stay on the mat
        for (const hand of [0, 1]) {
          const fall = Math.max(0, t - 0.8 - hand * 0.15);
          const x = -side * (1.75 + (hand ? 0.75 : -0.65));
          if (off) s.gloves.push(x + -side * Math.min(fall, 0.5) * 0.5, Math.max(0.3, 1.35 - fall * fall * 5), 0.75 + Math.min(fall, 0.5), fall < 0.5 ? fall * 5 : 2.5, i + hand, 0, 0.95);
          else s.gloves.push(0, -9, 0);
        }
      });
      if (t > 3) {
        s.N.armL.rotation.set(-2.9, 0, 0.3 + Math.sin(t * 8) * 0.15);
        s.N.armR.rotation.set(-2.9, 0, -0.3 - Math.sin(t * 8) * 0.15);
      }
    },
  },

  {
    id: 'hats',
    dur: 4.6,
    screen: ['CZAPKI', 'ROZEJM'],
    camera: [
      [0, [0, 3.2, 9.4], [0, 2.4, 0], 6.8],
      [4.6, [0, 3.0, 8.8], [0, 2.4, 0], 6.5],
    ],
    captions: caption(4.6, 'W OSTATNIEJ PACZCE SĄ CZAPKI DLA WSZYSTKICH.'),
    sounds: [[0, 'propeller'], [0.4, 'say', 'W ostatniej paczce są czapki dla wszystkich.'], [1.2, 'thud'], [1.9, 'pop'], [2.1, 'whoosh'], [2.9, 'cheer']],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.arena.night.visible = true;
      s.crew(t);
      watching(s, t, 0);
      for (const p of [s.K, s.T]) p.gloves(false);
      s.K.at(-1.35, -0.2, 0.2);
      s.T.at(1.35, -0.2, -0.2);
      s.tung.position.z = -1.5;
      s.gong.visible = false;
      s.tralalero.position.set(2.75, 0, -1.4);
      presents(s, () => 9, false);
      parked(s, t, smooth(t / 1.3)); // Bombardiro lands to join them
      s.hatBox.visible = true;
      s.hatBox.position.set(1.0, 0, 2.3);
      s.hatBox.rotation.y = -0.25;
      s.hatBox.lid.rotation.x = -2.0 * smooth((t - 1.8) / 0.25);
      for (let i = 0; i < 6; i++) s.wearHat(i, (t - 1.9 - i * 0.12) / 0.9);
      if (t > 3.2) for (const p of people(s)) p.head.rotation.z = Math.sin(t * 6) * 0.08;
    },
  },

  {
    id: 'table',
    dur: 4.8,
    screen: ['WIGILIA', 'ROZEJM'],
    camera: [
      [0, [0, 4.2, 10.4], [0, 2.5, 0], 7],
      [2.4, [0, 3.6, 9.6], [0, 2.5, 0], 6.4],
      [4.8, [0, 3.4, 9.2], [0, 2.5, 0], 6.3],
    ],
    captions: caption(4.8, 'NIKT NIE POWINIEN BYĆ DZIŚ SAM. SIADAMY WSZYSCY!'),
    sounds: [[0, 'carol'], [0.4, 'say', 'Nikt nie powinien być dziś sam. Siadamy wszyscy!'], [1.0, 'cheer']],
    update(s, t) {
      s.hype = 0.35;
      atTheTable(s, t);
    },
  },

  {
    id: 'seat',
    dur: 4,
    screen: ['WIGILIA', 'ROZEJM'],
    camera: [
      [0, [0, 3.3, 9.0], [0, 2.5, 0.4], 5.6],
      [1.4, [0, 3.0, 8.2], [0, 2.5, 1.0], 3.6],
      [4, [0, 2.9, 7.9], [0, 2.45, 1.0], 3.4],
    ],
    captions: caption(4, 'PUSTE MIEJSCE PRZY STOLE CZEKA NA CIEBIE.'),
    sounds: [[0.4, 'say', 'Puste miejsce przy stole czeka na Ciebie.'], [1.2, 'chime']],
    update(s, t) {
      s.hype = 0.3;
      atTheTable(s, t);
    },
  },

  {
    id: 'finale',
    dur: Infinity,
    finale: 3.6, // seconds until the wishes card and buttons appear
    screen: ['WESOŁYCH ŚWIĄT!', 'ROZEJM'],
    camera: [
      [0, [0, 3.2, 8.6], [0, 2.3, 0], 6.0],
      [3.2, [0, 3.2, 8.8], [0, 2.1, 0], 6.3],
      [20, [0, 3.0, 8.5], [0, 2.1, 0], 6.3],
    ],
    captions: [[0.3, 3.5, 'WSZYSCY RAZEM ŻYCZYMY CI WESOŁYCH ŚWIĄT!']],
    sounds: [[0.4, 'say', 'Wszyscy razem życzymy Ci wesołych Świąt!'], [0.8, 'cheer']],
    update(s, t) {
      s.hype = 0.35;
      atTheTable(s, t);
      // Everybody waves to the viewer
      people(s).forEach((p, i) => p.off.rotation.set(-0.3, 0, p.side * -(2.75 + Math.sin(t * 5 + i) * 0.2)));
      s.shift = smooth((t - 3.2) / 1.2);
    },
  },
];

/** Tralalero runs its nose into the gong at time `at`. `z` is how far back they stand. */
function gongStrike(s, t, at, z) {
  const lunge = smooth((t - at + 0.35) / 0.3) * (1 - smooth((t - at) / 0.5));
  s.gong.visible = true;
  s.gong.position.set(z ? 0.75 : -1.25, 0, z + 0.55);
  s.gong.rotation.y = 0.45;
  s.tralalero.visible = true;
  s.tralalero.position.set((z ? 3.05 : 1.15) - lunge * 0.35, 0, z + 0.1);
  s.tralalero.rotation.set(0, -1.25, 0);
  s.ring(t - at);
}
