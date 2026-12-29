// One player for every sound, so two voices can never overlap. It plays raw 16-bit PCM while it is
// still arriving and keeps the last reply in memory, so hearing it again costs nothing.
const RATE = 24000; // must match SAMPLE_RATE in lib/sarvam.ts
const LEAD_S = 0.06;
/** How much must have arrived before the voice starts. If it runs dry once, the next pause is a single one, and long enough. */
const READY_S = 0.4;
const READY_MOST_S = 1.6;
const PIECE_S = 0.1; // smaller pieces are joined, because every join can be heard
const REWIND_S = 0.3; // go back a little after a false interruption
const STUCK_MS = 2500; // sound that has not moved for this long is not coming

const CUES = { listen: [587, 784], end: [587, 440], step: [523] };
const CALM = [196, 293.7, 392]; // a soft chord while the microphone opens

export class Player {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private meter: AnalyserNode | null = null;
  private wave = new Float32Array(512);
  private chunks: Float32Array<ArrayBuffer>[] = [];
  private nodes = new Set<AudioBufferSourceNode>();
  private at = 0;
  private plan: { samples: Float32Array<ArrayBuffer>; at: number }[] = [];
  private waiting: Float32Array<ArrayBuffer>[] = []; // has arrived, is not scheduled yet
  private ready = READY_S;
  private dry = false;
  /** Silence inside the current reply, in ms, because the sound came too slowly. */
  gap = 0;
  private rest: Float32Array<ArrayBuffer>[] | null = null; // what is still to be said while the voice is held
  private run = 0; // changes on every stop, so a cancelled download cannot start playing
  private muted = false;
  private carry = new Uint8Array(0);
  private onStart: () => void = () => {};
  private idle: (heard?: boolean) => void = () => {};

  /** Call inside a tap, otherwise the browser may block sound. */
  async unlock(onlyIfUsed = false) {
    if (onlyIfUsed && !this.ctx) return;
    this.ctx ??= new AudioContext({ sampleRate: RATE, latencyHint: "balanced" });
    if (!this.gain) {
      this.gain = this.ctx.createGain();
      this.gain.gain.value = this.muted ? 0 : 1;
      this.meter = this.ctx.createAnalyser();
      this.meter.fftSize = 512;
      this.gain.connect(this.meter);
      this.meter.connect(this.ctx.destination);
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
  }

  get blocked() {
    return this.ctx?.state !== "running";
  }

  /** How loud the voice is right now, 0 to 1. */
  level(): number {
    if (!this.meter || this.nodes.size === 0) return 0;
    this.meter.getFloatTimeDomainData(this.wave);
    return Math.min(1, Math.sqrt(this.wave.reduce((s, x) => s + x * x, 0) / this.wave.length) * 4.5);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.gain) this.gain.gain.value = muted ? 0 : 1;
  }

  /** Short generated cues. They need no file and no network, and sound the same in every language. */
  cue(kind: keyof typeof CUES) {
    if (this.blocked || this.muted) return;
    const ctx = this.ctx!;
    CUES[kind].forEach((hz, i) => {
      const at = ctx.currentTime + i * 0.16;
      const tone = ctx.createOscillator();
      const vol = ctx.createGain();
      tone.frequency.value = hz;
      vol.gain.setValueAtTime(0, at);
      vol.gain.linearRampToValueAtTime(0.14, at + 0.02);
      vol.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
      tone.connect(vol).connect(this.gain!);
      tone.start(at);
      tone.stop(at + 0.32);
    });
  }

  /** The opening sound. Made here, so it is there at once, without a file or a network. */
  calm() {
    if (this.blocked || this.muted) return;
    const ctx = this.ctx!, at = ctx.currentTime;
    for (const hz of CALM) {
      const tone = ctx.createOscillator(), vol = ctx.createGain();
      tone.frequency.value = hz;
      vol.gain.setValueAtTime(0, at);
      vol.gain.linearRampToValueAtTime(0.035, at + 0.25);
      vol.gain.linearRampToValueAtTime(0, at + 1.4);
      tone.connect(vol).connect(this.gain!);
      tone.start(at);
      tone.stop(at + 1.45);
    }
  }

  get hasSound() {
    return this.chunks.length > 0;
  }

  private halt() {
    this.nodes.forEach((n) => {
      n.onended = null;
      n.stop();
    });
    this.nodes.clear();
    this.plan = [];
    this.waiting = [];
    this.dry = false;
    this.at = 0;
  }

  get held() {
    return this.rest !== null;
  }

  /** Quiet at once, because someone started to speak. It may turn out to be a cough: then `release` goes on. */
  hold() {
    if (this.rest) return;
    const now = this.ctx?.currentTime ?? 0;
    const left = this.plan
      .filter((p) => p.at + p.samples.length / RATE > now)
      .map((p) => p.samples.subarray(Math.max(0, Math.floor((now - p.at - REWIND_S) * RATE))));
    this.rest = [...left, ...this.waiting];
    this.halt();
  }

  release() {
    const rest = this.rest;
    if (!rest) return;
    this.rest = null;
    rest.forEach((c) => this.schedule(c));
    if (this.nodes.size === 0) this.idle();
  }

  stop() {
    this.run++;
    this.halt();
    this.rest = null;
    this.idle();
    this.idle = () => {};
  }

  clear() {
    this.stop();
    this.chunks = [];
  }

  /** Schedules what has arrived, once there is enough of it. `all`: nothing more is coming. */
  private pump(all = false) {
    if (this.waiting.length === 0) return;
    const now = this.ctx!.currentTime;
    const have = this.waiting.reduce((n, c) => n + c.length, 0);
    const empty = this.at <= now + 0.01;
    if (empty && this.at > 0 && !this.dry) {
      this.dry = true;
      this.ready = Math.min(READY_MOST_S, this.ready * 2);
    }
    if (!all && have / RATE < (empty ? this.ready : PIECE_S)) return;
    const joined = new Float32Array(have);
    let from = 0;
    for (const c of this.waiting) {
      joined.set(c, from);
      from += c.length;
    }
    this.waiting = [];
    const [first, ended] = [this.at === 0, this.at];
    this.schedule(joined);
    if (this.dry) this.gap += Math.round((this.at - joined.length / RATE - ended) * 1000);
    this.dry = false;
    const run = this.run;
    if (first) setTimeout(() => run === this.run && this.onStart(), LEAD_S * 1000);
  }
  /** The reply has arrived completely. */
  flush() {
    if (!this.rest) this.pump(true);
  }

  private schedule(samples: Float32Array<ArrayBuffer>) {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, samples.length, RATE);
    buffer.copyToChannel(samples, 0);
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(this.gain!);
    if (this.at < ctx.currentTime) this.at = Math.ceil((ctx.currentTime + LEAD_S) * RATE) / RATE;
    node.start(this.at);
    this.plan.push({ samples, at: this.at });
    this.at += buffer.duration;
    this.nodes.add(node);
    node.onended = () => {
      this.nodes.delete(node);
      if (this.nodes.size === 0) this.idle();
    };
  }

  /** Starts a new reply. Sound can then be pushed as it arrives. `onStart` fires as the first of it is heard. */
  begin(onStart: () => void) {
    this.clear();
    this.carry = new Uint8Array(0);
    this.gap = 0;
    this.onStart = onStart;
  }

  push(value: Uint8Array) {
    const bytes = new Uint8Array(this.carry.length + value.length);
    bytes.set(this.carry);
    bytes.set(value, this.carry.length);
    const even = bytes.length - (bytes.length % 2);
    this.carry = bytes.slice(even);
    if (!even) return;
    const view = new DataView(bytes.buffer, 0, even);
    const samples = new Float32Array(even / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
    this.chunks.push(samples);
    if (this.rest) return void this.rest.push(samples);
    this.waiting.push(samples);
    this.pump();
  }

  replay(): Promise<boolean> {
    this.stop();
    this.chunks.forEach((c) => this.schedule(c));
    return this.finished();
  }

  /** Resolves when everything pushed so far has been heard, or when playback is stopped. False: the device played nothing. */
  finished(): Promise<boolean> {
    this.flush();
    if (this.nodes.size === 0 && !this.rest) return Promise.resolve(true);
    const ctx = this.ctx!;
    const tail = Math.min(300, (ctx.outputLatency || 0) * 1000); // still in the speaker: the microphone must not hear it
    let [clock, since] = [ctx.currentTime, performance.now()];
    return new Promise((done) => {
      // A phone call or a busy sound system can suspend the output. Without this, Talab would "speak" for ever.
      const watch = setInterval(() => {
        if (this.rest || ctx.currentTime !== clock) return void ([clock, since] = [ctx.currentTime, performance.now()]);
        void ctx.resume().catch(() => {});
        if (performance.now() - since < STUCK_MS) return;
        this.halt();
        this.idle(false);
      }, 250);
      this.idle = (heard = true) => {
        clearInterval(watch);
        setTimeout(() => done(heard), tail);
      };
    });
  }
}
