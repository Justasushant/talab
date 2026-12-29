// 1 paid call. Verifies saaras:v4 codemix on a WebM/Opus clip, the format Chrome records.
import { readFileSync } from "node:fs";
import { transcribe } from "../lib/sarvam.ts";
const file = process.argv[2] ?? "tests/fixtures/chai-khaini.webm";
const t0 = performance.now();
const { text } = await transcribe(new Blob([readFileSync(file)], { type: "audio/webm" }), "clip.webm");
console.log("STT ok", { ms: Math.round(performance.now() - t0), transcript: text });
if (!text) throw new Error("Empty transcript");
