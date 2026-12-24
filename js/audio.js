// All sound is synthesised with Web Audio. The melodies are traditional and in the
// public domain: "Jingle Bells" for the fight and "Silent Night" for the finale.

const NOTE = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, _: null };
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const tune = (text) => text.trim().split(/\s+/).map((token) => {
  const [note, beats] = token.split(':');
  return [NOTE[note], Number(beats)];
});

const SONGS = {
  jingle: {
    bpm: 168,
    drums: true,
    wave: 'square',
    notes: tune(`E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4
      F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2
      E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4
      F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4`),
  },
  carol: {
    bpm: 96,
    drums: false,
    wave: 'triangle',
    notes: tune(`G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3
      A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3
      D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6`),
  },
};

export class Sound {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  /** Must be called from a user gesture, otherwise browsers keep audio locked. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      const limiter = this.ctx.createDynamicsCompressor();
      this.master.connect(limiter).connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = 0.32;
      this.music.connect(this.master);
      const length = this.ctx.sampleRate * 2;
      this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.03);
    if (muted) window.speechSynthesis?.cancel();
  }

  /** Pauses everything while the tab is in the background. */
  setPaused(paused) {
    if (paused) {
      this.ctx?.suspend();
      window.speechSynthesis?.cancel();
    } else {
      this.ctx?.resume();
    }
  }

  // ---- building blocks

  #tone(type, from, to, at, length, volume, out = this.master) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  #hiss(filter, from, to, at, length, volume, attack = 0.01, out = this.master) {
    const src = this.ctx.createBufferSource();
    const biquad = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = this.noise;
    src.loop = true;
    biquad.type = filter;
    biquad.frequency.setValueAtTime(from, at);
    biquad.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(biquad).connect(gain).connect(out);
    src.start(at, Math.random());
    src.stop(at + length + 0.05);
  }

  // ---- effects used by beats.js

  play(effect, text) {
    if (!this.ctx) return;
    if (effect === 'say') this.#say(text);
    else if (effect === 'carol') this.song('carol');
    else this.#effects[effect]?.(this.ctx.currentTime + 0.01);
  }

  #effects = {
    bell: (t) => {
      for (const hit of [0, 0.28, 0.56]) {
        for (const [f, v] of [[880, 0.3], [1320, 0.16], [2217, 0.1]]) this.#tone('sine', f, f, t + hit, 0.9, v);
      }
    },
    whoosh: (t) => this.#hiss('bandpass', 300, 2600, t, 0.5, 0.5, 0.25),
    slap: (t) => {
      this.#hiss('highpass', 1800, 700, t, 0.13, 0.8);
      this.#tone('sine', 190, 50, t, 0.2, 0.7);
    },
    thud: (t) => {
      this.#tone('sine', 130, 40, t, 0.28, 0.8);
      this.#hiss('lowpass', 900, 200, t, 0.12, 0.4);
    },
    horn: (t) => {
      for (const at of [0, 0.16, 0.32]) {
        for (const f of [466, 587, 698]) this.#tone('sawtooth', f, f * 0.98, t + at, at === 0.32 ? 0.5 : 0.13, 0.11);
      }
    },
    whistle: (t) => {
      for (let i = 0; i < 9; i++) this.#tone('square', 2350 + (i % 2) * 190, 2350 + (i % 2) * 190, t + i * 0.045, 0.06, 0.1);
    },
    cheer: (t) => {
      this.#hiss('bandpass', 700, 1100, t, 2.4, 0.4, 0.5);
      this.#hiss('bandpass', 1700, 1300, t, 2.0, 0.18, 0.4);
    },
    jet: (t) => {
      this.#hiss('lowpass', 250, 2600, t, 2.2, 0.9, 1.4);
      this.#tone('sawtooth', 95, 48, t + 0.5, 1.7, 0.3);
    },
    propeller: (t) => {
      for (let i = 0; i < 46; i++) this.#tone('sawtooth', 74, 60, t + i * 0.075, 0.07, 0.2 * Math.sin((i / 46) * Math.PI) + 0.01);
    },
    crack: (t) => {
      this.#hiss('highpass', 3200, 1800, t, 0.05, 0.8, 0.002);
      this.#hiss('highpass', 2600, 1500, t + 0.07, 0.06, 0.6, 0.002);
    },
  };

  #say(text) {
    const synth = window.speechSynthesis;
    if (!synth || this.muted) return;
    // Another language's voice would mangle Polish, so stay silent without one.
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('pl'));
    if (!voice) return;
    synth.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = 'pl-PL';
    line.rate = 1.2;
    line.pitch = 1.1;
    synth.speak(line);
  }

  // ---- music

  song(id) {
    if (!this.ctx) return;
    this.stopSong();
    const song = SONGS[id];
    const beat = 60 / song.bpm;
    let index = 0;
    let next = this.ctx.currentTime + 0.1;
    let count = 0;
    const schedule = () => {
      while (next < this.ctx.currentTime + 0.4) {
        const [midi, beats] = song.notes[index];
        const length = beats * beat;
        if (midi) {
          this.#tone(song.wave, hz(midi), hz(midi), next, length * 0.95, 0.3, this.music);
          this.#tone('triangle', hz(midi - 24), hz(midi - 24), next, length * 0.9, 0.5, this.music);
        }
        if (song.drums) {
          for (let b = 0; b < beats; b++) {
            const at = next + b * beat;
            if (count++ % 2 === 0) this.#tone('sine', 150, 42, at, 0.18, 0.9, this.music);
            else this.#hiss('highpass', 5000, 7000, at, 0.07, 0.45, 0.005, this.music);
          }
        }
        next += length;
        index = (index + 1) % song.notes.length;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 100);
  }

  stopSong() {
    clearInterval(this.timer);
  }
}
