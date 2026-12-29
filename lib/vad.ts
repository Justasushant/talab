// Decides when someone starts and stops talking, from loudness alone. No audio and no browser here, so it can be tested.
// Measured with recorded speech in quiet and noisy rooms: see tests/listening.test.ts.
const START_MS = 120;
/** While Talab is talking, a cough or a leak of Talab's own voice must not count as cutting in. */
const START_OVER_MS = 280;
/** A pause that ends the turn. "Haan" is answered soon; whoever tells a story gets time to think. */
const END_MS = 1000;
const END_LONG_MS = 1400;
const LONG_MS = 1300;
const MIN_SPEECH_MS = 210;
export const MAX_SPEECH_MS = 27_500; // Sarvam takes up to 30 s
/** A soft voice or a phone held away. Louder than the hiss of a quiet room. */
const QUIETEST = 0.0035;
const QUIETEST_OVER = 0.01;

export class Vad {
  speaking = false;
  private floor = 0.0015; // the room's own noise
  private loud = 0;
  private quiet = 0;
  private spoken = 0;
  private total = 0;
  private peak = 0;
  private top = 0; // the loudest moment, smoothed so that a click does not count
  private even = 0;
  // The quietest moment of the last two to four seconds. A voice has gaps between syllables, a fan has none.
  private low = { before: 0, now: Infinity, ms: 0 };

  /** `level` is the RMS of the last `ms` milliseconds. */
  step(level: number, ms: number, over = false): "start" | "end" | null {
    const low = this.background(level, ms);
    this.even += (level - this.even) * Math.min(1, ms / 60);
    const threshold = over ? Math.max(QUIETEST_OVER, this.floor * 3) * 2.5 : Math.max(QUIETEST, this.floor * 2.2);
    if (!this.speaking) {
      if (level > threshold) this.loud += ms;
      else {
        this.loud = Math.max(0, this.loud - ms * 2);
        // Only what is as even as a room teaches the floor. A soft voice does not: it would make itself unheard.
        const room = Math.min(level, Math.max(low * 1.5, this.floor * 1.05));
        this.floor += (room - this.floor) * Math.min(1, ms / (room < this.floor ? 200 : 1500));
      }
      if (this.loud < (over ? START_OVER_MS : START_MS)) return null;
      Object.assign(this, { speaking: true, spoken: this.loud, total: this.loud, quiet: 0, loud: 0, peak: level, top: this.even });
      return "start";
    }
    this.total += ms;
    this.peak = Math.max(level, this.peak * 0.99);
    this.top = Math.max(this.top, this.even);
    if (level > Math.max(QUIETEST, this.floor * 2.2) * 0.75 && level > this.peak * 0.08 && level > low * 1.6) {
      this.spoken += ms;
      this.quiet = 0;
    } else this.quiet += ms;
    if (this.quiet < (this.spoken < LONG_MS ? END_MS : END_LONG_MS) && this.total < MAX_SPEECH_MS) return null;
    // A noise that never stopped was not speech: learn it, so that it does not trigger again.
    const most = this.total >= MAX_SPEECH_MS;
    if (most && this.quiet === 0 && this.top < low * 2) this.floor = Math.max(this.floor, level / 2);
    // The same for a fan or an engine that was taken for a voice.
    this.floor = Math.max(this.floor, low * 0.7);
    if (this.top < low * 2) this.spoken = 0;
    this.speaking = false;
    return "end";
  }

  private background(level: number, ms: number): number {
    const { low } = this;
    low.now = Math.min(low.now, level);
    low.ms += ms;
    const quietest = Math.min(low.before, low.now);
    if (low.ms >= 2000) this.low = { before: low.now, now: Infinity, ms: 0 };
    return quietest;
  }

  get longEnough() {
    return this.spoken >= MIN_SPEECH_MS;
  }

  /** How much of the sentence was voice, in ms. */
  get voiced() {
    return Math.round(this.spoken);
  }

  /** The noise of the room is kept: it is the same room. */
  reset() {
    Object.assign(this, { speaking: false, loud: 0, quiet: 0, spoken: 0, total: 0, peak: 0, top: 0, even: 0, low: { before: 0, now: Infinity, ms: 0 } });
  }
}
