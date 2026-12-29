// 1 paid call. Verifies bulbul:v4-flash over HTTP streaming.
import { synth } from "./util.ts";
const r = await synth("चलो, एक minute रुकते हैं। आराम से तीन साँसें लो।", "out/smoke-tts.wav");
console.log("TTS ok", { firstByteMs: r.firstMs, totalMs: r.totalMs, chunks: r.chunks, audioSeconds: r.seconds, head: r.head });
if (r.seconds < 1) throw new Error("Audio is too short");
if (r.head === "RIFF") throw new Error("Stream has a WAV header; the player expects raw PCM");
