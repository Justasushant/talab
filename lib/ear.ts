// The microphone during a conversation. It is open only while the screen says so, it records only while
// someone speaks, and nothing leaves the device before that.
import { every } from "./ticker.ts";
import { Vad } from "./vad.ts";

const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const STEP_MS = 30;
const WINDOW = 1024; // samples for one loudness
const PRE_ROLL_S = 0.45; // the recorder hears everything this much later, so the first syllable is not lost

export const canListen = () =>
  typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia && TYPES.some((t) => MediaRecorder.isTypeSupported(t));

type Open = { stream: MediaStream; ctx: AudioContext; delayed: MediaStream; gate: GainNode; stop: () => void; type: string };

export class Ear {
  /** "deaf": Talab is speaking. The mic stays open, but its sound goes nowhere, so Talab's own voice is never recorded. */
  private state: "open" | "deaf" = "open";
  get mode() {
    return this.state;
  }
  set mode(mode: "open" | "deaf") {
    if (mode === "deaf" && this.state === "open") this.drop();
    this.state = mode;
    if (this.now) this.now.gate.gain.value = mode === "deaf" ? 0 : 1;
  }
  level = 0;
  private vad = new Vad();
  private now: Open | null = null;
  private rec: MediaRecorder | null = null;
  private run = 0;
  private ending = false; // tapped: the last words are still in the delay
  private on: { start: () => void; end: (clip: Blob | null, voiced: number) => void; lost: () => void };

  constructor(on: Ear["on"]) {
    this.on = on;
  }
  get isOpen() {
    return this.now !== null;
  }

  /** Rejects with "unsupported", "denied" or "cancelled". */
  async open(): Promise<void> {
    if (this.now) return;
    const run = ++this.run;
    const type = canListen() ? TYPES.find((t) => MediaRecorder.isTypeSupported(t)) : undefined;
    if (!type) throw new Error("unsupported");
    // iPhones otherwise turn the sound down while the microphone is on.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "play-and-record";
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      throw new Error(run !== this.run ? "cancelled" : "denied");
    }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (run !== this.run) {
      release(); // closed while the permission question was open
      throw new Error("cancelled");
    }
    const ctx = new AudioContext();
    void ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    // Only the band of a voice counts, not a fan or traffic.
    const low = new BiquadFilterNode(ctx, { type: "highpass", frequency: 120 });
    const high = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 3800 });
    const meter = new AnalyserNode(ctx, { fftSize: 32_768 }); // keeps the last 0.7 s
    source.connect(low).connect(high).connect(meter);
    const later = new DelayNode(ctx, { delayTime: PRE_ROLL_S, maxDelayTime: 1 });
    const out = ctx.createMediaStreamDestination();
    const gate = new GainNode(ctx, { gain: this.state === "deaf" ? 0 : 1 }); // before the delay, so what it still holds is silence
    source.connect(gate).connect(later).connect(out);

    const wave = new Float32Array(meter.fftSize);
    let last = performance.now();
    const stop = every(STEP_MS, () => {
      const at = performance.now();
      const ms = at - last;
      last = at;
      if (ctx.state !== "running") return void ctx.resume().catch(() => {});
      meter.getFloatTimeDomainData(wave);
      // A busy phone calls this late. What was said meanwhile is looked at piece by piece, or a short answer would be lost.
      const known = Math.min(ms, (wave.length / ctx.sampleRate) * 1000);
      const pieces = Math.max(1, Math.round(known / STEP_MS));
      for (let i = pieces; i > 0; i--) {
        const to = wave.length - Math.round(((i - 1) * known * ctx.sampleRate) / pieces / 1000);
        const rms = Math.sqrt(wave.subarray(Math.max(0, to - WINDOW), to).reduce((s, x) => s + x * x, 0) / WINDOW);
        this.level = Math.min(1, rms * 6);
        if (this.mode === "deaf" || this.ending) return;
        const event = this.vad.step(rms, known / pieces);
        if (event === "start") this.record();
        else if (event === "end") return this.finish();
      }
    });
    stream.getAudioTracks()[0].onended = () => {
      if (this.now?.stream === stream) {
        this.close();
        this.on.lost();
      }
    };
    this.vad.reset();
    this.now = { stream, ctx, delayed: out.stream, gate, stop, type };
  }

  private record() {
    const { delayed, type } = this.now!;
    const rec = new MediaRecorder(delayed, { mimeType: type, audioBitsPerSecond: 32_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      if (this.rec !== rec) return; // the microphone was closed: drop what was said
      this.rec = null;
      const { longEnough, voiced } = this.vad;
      this.on.end(longEnough ? new Blob(parts, { type: type.split(";")[0] }) : null, voiced);
    };
    this.rec = rec;
    rec.start();
    this.on.start();
  }

  /** Throws away a sentence that has begun. */
  private drop() {
    const rec = this.rec;
    this.rec = null;
    this.ending = false;
    if (rec?.state === "recording") rec.stop();
    this.vad.reset();
  }

  /** Ends the current sentence, by itself after a pause or because of a tap. */
  finish(tapped = false) {
    const { rec } = this;
    if (rec?.state !== "recording" || this.ending) return;
    const stop = () => {
      if (this.rec !== rec) return;
      this.ending = this.vad.speaking = false;
      if (rec.state === "recording") rec.stop();
    };
    if (!tapped) return stop();
    // The recorder hears everything a little later. Without this wait, a tap would cut off the last word.
    this.ending = true;
    setTimeout(stop, PRE_ROLL_S * 1000 + 50);
  }

  /** Releases the microphone at once. The browser's own recording sign goes out. */
  close() {
    this.run++;
    this.level = 0;
    const [now, rec] = [this.now, this.rec];
    this.now = this.rec = null;
    this.ending = false;
    if (rec && rec.state !== "inactive") rec.stop();
    if (!now) return;
    now.stop();
    now.stream.getTracks().forEach((t) => t.stop());
    void now.ctx.close();
    this.vad.reset();
  }
}
