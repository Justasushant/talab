import { mkdirSync, writeFileSync } from "node:fs";
import { SAMPLE_RATE, speakStream } from "../lib/sarvam.ts";

mkdirSync("out", { recursive: true });

export function wav(pcm: Buffer, rate = SAMPLE_RATE): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export async function synth(text: string, file: string) {
  const t0 = performance.now();
  const stream = await speakStream(text, "hinglish");
  let first = 0;
  const chunks: Uint8Array[] = [];
  for await (const c of stream) {
    first ||= performance.now() - t0;
    chunks.push(c);
  }
  const total = performance.now() - t0;
  const pcm = Buffer.concat(chunks);
  const audio = wav(pcm);
  writeFileSync(file, audio);
  return {
    audio, chunks: chunks.length, head: pcm.subarray(0, 4).toString("latin1"),
    firstMs: Math.round(first), totalMs: Math.round(total),
    seconds: +(pcm.length / 2 / SAMPLE_RATE).toFixed(2),
  };
}
