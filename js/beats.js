// The show, beat by beat. Reorder, retime or swap entries freely: start times are
// derived from `dur`. All times inside a beat are seconds from its own start.
//
//   screen     headline on the LED screen
//   camera     [time, position, target, width that must fit, cut?]
//   captions   [from, to, text, style?]      big meme captions
//   banners    [from, to, corner, title, line]  fighter introductions
//   sounds     [time, effect or 'say', text?]
//   update     poses the actors for time t
import { clamp, lerp, seg, smooth } from './util.js';

const PI = Math.PI;

/** Tung Tung Tung Sahur carries the round card across the ring. */
function roundCard(id, lines, spoken) {
  return {
    id,
    dur: 2.4,
    screen: lines[1],
    camera: [
      [0, [0, 2.6, 8.2], [0, 2.7, 0.8], 5.4],
      [2.4, [0, 2.7, 7.4], [0, 2.8, 0.8], 5.0],
    ],
    sounds: [[0.05, 'bell'], [0.3, 'say', spoken]],
    update(s, t) {
      s.hype = 0.8;
      s.frontRopes = false;
      s.K.at(-2.7, -1.6, 0.6);
      s.T.at(2.7, -1.6, -0.6);
      s.N.root.visible = false;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.tung.visible = true;
      s.tung.setSign(lines);
      const x = lerp(-0.45, 0.45, smooth(t / 2.4));
      s.tung.position.set(x, Math.abs(Math.sin(t * 9)) * 0.12, 1.1);
      s.tung.rotation.set(0, 0, Math.sin(t * 9) * 0.05);
    },
  };
}

/** Close-up introduction of one person; the others wait in the background. */
function introduce({ id, who, x, dur, banner, spoken, pose }) {
  return {
    id,
    dur,
    screen: banner[1],
    camera: [
      [0, [x * 0.4, 1.0, 6.4], [x, 2.0, 0.4], 3.4],
      [0.5, [x * 0.7, 1.5, 4.6], [x, 2.3, 0.4], 2.6],
      [dur, [x * 1.2, 1.7, 4.3], [x, 2.35, 0.4], 2.5],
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
      if (t > 1.4) person.face('happy');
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
  s.frontRopes = false;
  s.N.label.visible = false; // the caption needs that space
  s.N.at(0, lerp(-1.9, 0.9, p), 0);
  s.N.armL.rotation.z = 1.45 * p;
  s.N.armR.rotation.z = -1.45 * p;
  s.N.head.rotation.y = p * Math.sin(t * 5) * 0.35;
  s.K.root.position.x = lerp(-1.35, -2.0, p);
  s.T.root.position.x = lerp(1.35, 2.0, p);
}

/** Jets fly in a V. `path` maps (time, slot offsets) to a position; trails sample the past. */
function flyJets(s, t, path, heading) {
  s.jets.forEach((jet, i) => {
    const side = i - 2;
    const row = Math.abs(side);
    const place = (time) => path(time, side, row);
    jet.visible = true;
    jet.position.set(...place(t));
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

export const BEATS = [
  {
    id: 'intro',
    dur: 5,
    screen: 'WALKA WIECZORU',
    camera: [
      [0, [9, 7.5, 13], [0, 1.5, -2], 9],
      [2.6, [0, 3.6, 8.5], [0, 3.0, 0], 5],
      [5, [0, 3.0, 6.4], [0, 3.1, 0], 4.6],
    ],
    captions: [[0.3, 2.4, 'GALA WIGILIJNA', 'gold'], [2.6, 5, 'WALKA O RODZYNKI!', 'red']],
    sounds: [[0.1, 'cheer'], [0.3, 'say', 'Dobry wieczór państwu! Gala wigilijna!'], [2.5, 'whoosh'], [2.7, 'horn']],
    update(s, t) {
      s.hype = 1;
      celebrate(s, s.K, t);
      celebrate(s, s.T, t + 0.3);
      s.belt.visible = true;
      s.belt.position.set(0, lerp(9, 4.75, smooth((t - 1.4) / 1.4)) + Math.sin(t * 2) * 0.08, 0.7);
      s.belt.rotation.set(0, Math.sin(t * 1.8) * 0.35, 0);
      s.belt.scale.setScalar(0.8);
      s.rain67(t, 14);
    },
  },

  introduce({
    id: 'intro-kaczynski',
    who: 'K',
    x: -1.4,
    dur: 3.4,
    banner: ['red', 'JAROSŁAW KACZYŃSKI', 'Czerwony narożnik · sernik BEZ rodzynek'],
    spoken: 'W czerwonym narożniku: Jarosław Kaczyński!',
    pose: celebrate,
  }),
  introduce({
    id: 'intro-tusk',
    who: 'T',
    x: 1.4,
    dur: 3.4,
    banner: ['blue', 'DONALD TUSK', 'Niebieski narożnik · sernik Z rodzynkami'],
    spoken: 'W niebieskim narożniku: Donald Tusk!',
    pose: celebrate,
  }),
  introduce({
    id: 'intro-najman',
    who: 'N',
    x: 0,
    dur: 3.4,
    banner: ['black', 'MARCIN NAJMAN', 'Sędzia · przerwie walkę, zanim się zacznie'],
    spoken: 'Sędziuje Marcin Najman! Ręcznik już ma przygotowany.',
    pose(s, p, t) {
      p.armL.rotation.z = 0.5;
      p.armR.rotation.set(-2.4 + Math.sin(t * 9) * 0.25, 0, -0.2);
      s.towels[0].visible = true;
      s.towels[0].position.set(p.root.position.x - 0.9, 3.5 + Math.sin(t * 9) * 0.15, 1.1);
      s.towels[0].rotation.set(0.9, 0, Math.sin(t * 9) * 0.4);
    },
  }),

  roundCard('card-67', ['RUNDA', '67'], 'Runda sześćdziesiąta siódma! Poprzednich nie było.'),

  {
    id: 'six-seven',
    dur: 5.6,
    screen: '67  67  67',
    camera: [
      [0, [0, 2.6, 7.6], [0, 2.1, 0], 6.2],
      [2.6, [0, 2.0, 6.6], [0, 2.2, 0], 5.9],
      [2.6, [2.6, 2.6, 7], [0, 2.0, 0], 5.2, true],
      [5.6, [-1.6, 2.6, 7], [0, 2.0, 0], 5.2],
    ],
    captions: [[0.2, 2.6, 'SIX SEVEN!', 'gold'], [2.8, 5.4, 'OGIEŃ PIEROGOWY!', 'red']],
    sounds: [[0.2, 'say', 'Six seven!'], [0.2, 'horn'], [1.4, 'horn'], [3.35, 'slap'], [3.75, 'slap'], [4.2, 'slap'], [4.6, 'slap'], [4.7, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.rain67(t, 30);
      if (t < 2.6) {
        s.K.at(-1.6, 0, 0.2);
        s.T.at(1.6, 0, -0.2);
        s.N.label.visible = false;
        s.sixSeven(s.K, t);
        s.sixSeven(s.T, t, PI);
        s.N.at(0, -1.9, 0);
        s.N.armL.rotation.z = s.N.armR.rotation.z = Math.sin(t * 8) * 0.4;
        return;
      }
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      for (let i = 0; i < 8; i++) {
        const fromK = i % 2 === 0;
        const p = (t - 2.8 - i * 0.24) / 0.6;
        const dir = fromK ? 1 : -1;
        if (p > 0 && p < 1) {
          s.pierogi.push(dir * lerp(-1.2, 1.2, p), 2.3 + Math.sin(p * PI) * 0.8, 0.55, t * 9, i, t * 6, 1.15);
        } else if (p >= 1) {
          // Bounced off, now resting on the mat
          const b = clamp((p - 1) * 1.2);
          s.pierogi.push(dir * (1.2 - b * (0.3 + i * 0.09)), lerp(2.3, 0.12, b * b), 0.55 + b * (0.5 + (i % 3) * 0.4), 0, i, 0, 1.15);
        }
        const arm = (fromK ? s.K : s.T).armL;
        if (p > -0.25 && p < 0.25) arm.rotation.x = -2.3 + (p + 0.25) * 2.4;
      }
      s.hit(s.T, t, 3.4, 'MLASK!', 0.6);
      s.hit(s.K, t, 3.64, 'MLASK!', 0.6);
      s.hit(s.T, t, 4.36, 'PLASK!', 0.7);
      s.hit(s.K, t, 4.6, 'PLASK!', 0.7);
    },
  },

  {
    id: 'najman-stop',
    dur: 2.6,
    screen: 'PRZERWA',
    camera: [
      [0, [0, 2.4, 7], [0, 2.0, 0], 5.4],
      [0.7, [0, 2.3, 5.4], [0, 2.4, 0.9], 3.2],
      [2.6, [0, 2.3, 4.6], [0, 2.5, 0.9], 2.9],
    ],
    captions: [[0.3, 2.5, 'STOP! ZA MAŁO CEBULKI!', 'red']],
    sounds: [[0.1, 'whistle'], [0.5, 'say', 'Stop! Za mało cebulki!']],
    update(s, t) {
      s.guard(s.K, t * 0.3);
      s.guard(s.T, t * 0.3, 2);
      refereeStops(s, t, 0.05);
      s.punch = 0.12 * Math.max(0, 1 - Math.abs(t - 0.4) * 4);
    },
  },

  {
    id: 'jets',
    dur: 4.8,
    screen: 'UWAGA! NISKO!',
    camera: [
      [0, [0, 1.1, 7.5], [0, 5.2, -8], 7],
      [2.3, [0, 1.3, 7.0], [0, 6.4, -4], 7],
      [2.3, [0, 2.0, 9], [0, 4.0, -2], 7.5, true],
      [4.8, [0, 2.2, 8.4], [0, 3.8, -2], 7.5],
    ],
    captions: [[0.3, 2.2, 'KTO ZAMÓWIŁ MYŚLIWCE?!', 'gold'], [2.5, 4.6, 'BRRRRRRT!', 'red']],
    sounds: [[0, 'jet'], [2.4, 'jet'], [2.6, 'cheer']],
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
        p.body.position.y -= duck * 0.35;
        p.head.rotation.x = -0.4 * duck;
        p.armL.rotation.x = p.armR.rotation.x = lerp(p.armL.rotation.x, -2.6, duck);
        p.label.visible = false;
        if (duck > 0.4) p.face('hit');
      }
    },
  },

  roundCard('card-karp', ['RUNDA:', 'KARP'], 'Następna runda: karp!'),

  {
    id: 'carp',
    dur: 5.6,
    screen: 'KARP VS KARP',
    camera: [
      [0, [-2.0, 2.4, 7], [0, 2.0, 0], 5.2],
      [2.2, [0, 2.2, 6.2], [0, 2.1, 0], 4.9],
      [4.0, [1.8, 2.4, 6.6], [0, 2.1, 0], 5.0],
      [4.4, [0, 2.3, 5.6], [0, 2.3, 0.6], 4.0],
      [5.6, [0, 2.3, 5.0], [0, 2.4, 0.9], 3.4],
    ],
    captions: [[0.2, 1.5, 'KARP COMBO!', 'gold'], [4.2, 5.6, 'STOP! KARP CHCE PRZERWY!', 'red']],
    sounds: [[1.0, 'slap'], [2.0, 'slap'], [2.9, 'slap'], [3.5, 'slap'], [3.6, 'cheer'], [4.2, 'whistle'], [4.4, 'say', 'Stop! Karp chce przerwy!']],
    update(s, t) {
      s.hype = 1;
      for (const [p, o] of [[s.K, 0], [s.T, 2]]) {
        s.guard(p, t, o);
        p.hold('carp');
      }
      if (t > 4.1) refereeStops(s, t, 4.1);
      s.swing(s.K, t, 1.0);
      s.swing(s.T, t, 2.0);
      s.swing(s.K, t, 2.9);
      s.swing(s.T, t, 3.5);
      s.hit(s.T, t, 1.0, 'PLASK!');
      s.hit(s.K, t, 2.0, 'MLASK!');
      s.hit(s.T, t, 2.9, 'BĘC!', 1.1);
      s.hit(s.K, t, 3.5, 'PLASK!', 1.1);
    },
  },

  {
    id: 'bombardiro',
    dur: 5.4,
    screen: 'BOMBARDIRO!',
    camera: [
      [0, [2.5, 1.6, 8.5], [0, 5.2, -3], 7.5],
      [2.4, [0, 2.0, 8.5], [0, 4.2, -1], 7.5],
      [2.9, [0, 3.0, 7.8], [0, 2.4, 0], 5.6],
      [5.4, [0, 2.6, 6.8], [0, 2.0, 0.4], 5.2],
    ],
    captions: [[0.3, 2.5, 'BOMBARDIRO CROCODILO', 'gold'], [2.8, 5.2, 'NALOT PREZENTÓW!', 'red']],
    sounds: [[0, 'propeller'], [0.4, 'say', 'Bombardiro Crocodilo!'], [2.0, 'whoosh'], [2.7, 'thud'], [3.0, 'thud'], [3.3, 'thud'], [3.7, 'thud'], [4.0, 'cheer']],
    update(s, t) {
      s.hype = 1;
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      s.croc.visible = true;
      // Flies in from the left, turned a little towards the camera
      s.croc.position.set(lerp(-13, 15, t / 4.6), 6.0 + Math.sin(t * 3) * 0.25, -3.2);
      s.croc.rotation.set(0.06, 1.05, Math.sin(t * 2.4) * 0.12 - 0.18);
      s.croc.scale.setScalar(0.95);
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
      const look = 1 - seg(t, 2.4, 3);
      for (const p of [s.K, s.T, s.N]) {
        p.head.rotation.x = -0.45 * look;
        if (t > 3) p.face('happy');
      }
      if (t > 3) {
        celebrate(s, s.K, t);
        celebrate(s, s.T, t + 0.2);
      }
      s.shake = 0.1 * seg(t, 2.5, 2.7) * (1 - seg(t, 3.6, 4.2));
    },
  },

  roundCard('card-zmywanie', ['RUNDA: KTO ZMYWA', 'PO WIGILII'], 'Runda decydująca: kto zmywa po Wigilii!'),

  {
    id: 'dishes',
    dur: 6,
    screen: 'KTO ZMYWA?',
    camera: [
      [0, [2.0, 2.6, 7], [0, 2.1, 0], 5.4],
      [2.5, [0, 2.4, 6.4], [0, 2.2, 0], 5.2],
      [2.5, [0, 2.2, 5.6], [0, 2.3, 0], 4.5, true],
      [6, [0, 2.2, 5.0], [0, 2.4, 0], 4.3],
    ],
    captions: [[0.2, 2.3, 'CHOINKA +5 DO IGIEŁ', 'gold'], [2.9, 4.2, 'OPŁATEK ODRZUCONY!', 'red'], [4.5, 5.9, 'NAJPIERW ZMYWANIE!', 'red']],
    sounds: [[1.0, 'slap'], [1.9, 'slap'], [3.3, 'sad'], [4.8, 'sad']],
    update(s, t) {
      s.guard(s.K, t);
      s.guard(s.T, t, 2);
      if (t < 2.5) {
        s.K.hold('tree');
        s.T.hold('tree');
        s.swing(s.K, t, 1.0);
        s.swing(s.T, t, 1.9);
        s.hit(s.T, t, 1.0, 'IGŁY!');
        s.hit(s.K, t, 1.9, 'ŁUP!');
        return;
      }
      const kOffers = t < 4.3;
      const [giver, other] = kOffers ? [s.K, s.T] : [s.T, s.K];
      const local = kOffers ? t - 2.5 : t - 4.3;
      const reach = smooth(local / 0.4);
      giver.hold('wafer');
      giver.face('happy');
      giver.main.rotation.set(lerp(-1.45, -1.6, reach), 0, 0);
      giver.off.rotation.set(0, 0, giver.side * -0.15);
      giver.root.position.x += (kOffers ? 0.35 : -0.35) * reach;
      // Arms crossed-ish, chin up, shaking the head
      const no = smooth((local - 0.4) / 0.2);
      other.armL.rotation.set(-1.25, 0, -0.75);
      other.armR.rotation.set(-1.0, 0, 0.75);
      other.head.rotation.set(-0.18 * no, Math.sin(local * 11) * 0.5 * no, 0);
    },
  },

  {
    id: 'towel',
    dur: 4,
    screen: 'RĘCZNIK!',
    camera: [
      [0, [0, 2.6, 6.2], [0, 2.5, 0.4], 4.6],
      [1.4, [0, 2.4, 6.8], [0, 2.3, 0.4], 5.4],
      [4, [0, 2.4, 5.6], [0, 2.4, 0.6], 5.2],
    ],
    captions: [[0.3, 2, 'RĘCZNIK ZA OBU!', 'red'], [2.2, 3.9, 'WYGRYWA… BARSZCZ!', 'gold']],
    sounds: [[0.1, 'whistle'], [0.3, 'say', 'Ręcznik! Za obu!'], [0.7, 'whoosh'], [2.1, 'bell'], [2.2, 'cheer']],
    update(s, t) {
      s.hype = 1;
      refereeStops(s, t, 0);
      const throwing = smooth((t - 0.4) / 0.35);
      s.N.armL.rotation.set(-2.6 * (1 - throwing), 0, 1.45 * throwing);
      s.N.armR.rotation.set(-2.6 * (1 - throwing), 0, -1.45 * throwing);
      if (t > 2) {
        s.N.face('happy');
        celebrate(s, s.N, t);
      }
      [s.K, s.T].forEach((p, i) => {
        const side = i ? 1 : -1;
        const fly = seg(t, 0.55, 1.15);
        const towel = s.towels[i];
        towel.visible = true;
        towel.position.set(
          lerp(side * 1.0, p.root.position.x, fly),
          lerp(3.1, 3.02, fly) + Math.sin(fly * PI) * 1.3,
          lerp(1.1, 0.35, fly),
        );
        // Lands draped over the brim of the hat
        towel.rotation.set(lerp(3, 0.25, fly), 0, side * lerp(4, 0.12, fly));
        if (fly >= 1) p.face(t < 2 ? 'hit' : 'happy');
      });
      if (t > 2) s.rain67(t, 20);
    },
  },

  {
    id: 'finale',
    dur: Infinity,
    finale: 3.4, // seconds until the wishes card and buttons appear
    screen: 'WESOŁYCH ŚWIĄT!',
    camera: [
      [0, [0, 5.5, 10], [0, 2.0, 0], 7],
      [3.2, [0, 3.1, 7.4], [0, 1.9, 0], 5.8],
      [20, [0, 2.8, 7.0], [0, 1.9, 0], 5.8],
    ],
    captions: [[0.3, 3.2, 'REMIS! WSZYSCY GŁODNI!', 'gold']],
    sounds: [[0, 'carol'], [0.4, 'cheer'], [3.4, 'say', 'Wesołych Świąt!']],
    update(s, t) {
      s.hype = 0.35;
      s.frontRopes = false;
      s.table.visible = true;
      s.table.position.set(0, 0, 1.0);
      s.K.at(-1.45, -0.35, 0.35);
      s.T.at(1.45, -0.35, -0.35);
      s.N.at(0, -0.95, 0, 0.55); // on a step, so the wafers don't cover him
      for (const [p, o] of [[s.K, 0], [s.T, 1.5], [s.N, 3]]) {
        p.face('happy');
        p.body.rotation.z = Math.sin(t * 1.8 + o) * 0.05;
        p.head.rotation.z = Math.sin(t * 1.8 + o) * 0.08;
      }
      // At last the wafers meet in the middle
      s.K.hold('wafer');
      s.T.hold('wafer');
      for (const p of [s.K, s.T]) {
        p.main.rotation.set(-1.25, 0, 0);
        p.off.rotation.set(-2.6 + Math.sin(t * 5) * 0.25, 0, p.side * -0.4);
      }
      s.N.armL.rotation.set(0, 0, 2.5 + Math.sin(t * 5) * 0.2);
      s.N.armR.rotation.set(0, 0, -2.5 + Math.sin(t * 5) * 0.2);
      s.croc.visible = true;
      s.croc.position.set(0.4, 5.1 + Math.sin(t * 1.4) * 0.15, -5.4);
      s.croc.rotation.set(0.12, 0.35 + Math.sin(t * 0.7) * 0.1, 0);
      s.croc.scale.setScalar(0.85);
      s.tung.visible = true;
      s.tung.setSign(FINAL_SIGN);
      s.tung.position.set(-2.9, Math.abs(Math.sin(t * 3)) * 0.06, -2.2);
      s.tung.rotation.set(0, 0.25, 0);
      s.tung.sign.visible = false;
      s.tralalero.visible = true;
      s.tralalero.position.set(2.9, Math.abs(Math.sin(t * 3 + 1)) * 0.06, -2.0);
      s.tralalero.rotation.y = -0.5;
      s.belt.visible = true;
      s.belt.scale.setScalar(0.5);
      s.belt.position.set(0, 0.62, 2.02);
      s.belt.rotation.set(0, 0, 0);
      for (let i = 0; i < 7; i++) s.presents.push(-3.0 + i, 0.3, 2.75 + (i % 2) * 0.3, 0, (i % 3) * 0.3 - 0.3, 0, 0.6);
      s.shift = smooth((t - 3.0) / 1.2);
    },
  },
];

const FINAL_SIGN = ['KONIEC', '67'];
