// Plays the list of beats from beats.js. Seeking works because each frame is
// rebuilt from the clock; only one-shot sounds depend on playing through a cue.

export class Timeline {
  constructor(beats) {
    let start = 0;
    this.beats = beats.map((beat) => {
      const placed = { ...beat, start };
      start += beat.dur;
      return placed;
    });
    this.time = 0;
    this.sounds = this.beats.flatMap((b) => (b.sounds ?? []).map(([at, ...cue]) => [b.start + at, ...cue]));
    this.finaleStart = this.beats.at(-1).start;
  }

  get beat() {
    return this.beats.findLast((b) => this.time >= b.start) ?? this.beats[0];
  }

  seek(time) {
    this.time = Math.max(0, time);
  }

  /** Moves the clock and calls onSound for every cue passed on the way. */
  advance(dt, onSound) {
    const before = this.time;
    this.time += dt;
    for (const [at, ...cue] of this.sounds) if (at >= before && at < this.time) onSound(...cue);
  }

  /** Poses the stage and returns the texts that should be on screen now. */
  apply(stage) {
    const { beat } = this;
    const t = this.time - beat.start;
    stage.reset();
    stage.arena.setScreen(...beat.screen);
    beat.update(stage, t);
    stage.shot(beat.camera, t);
    const current = (list) => list?.findLast(([from, to]) => t >= from && t < to);
    return {
      beat: beat.id,
      caption: current(beat.captions),
      banner: current(beat.banners),
      finished: Boolean(beat.finale) && t >= beat.finale,
    };
  }
}
