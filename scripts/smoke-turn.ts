// One real spoken turn with the synthetic test clip: 3 paid calls (hearing, reply, voice).
import { readFileSync, writeFileSync } from "node:fs";
import { converse } from "../lib/converse.ts";
import { NO_NOTES, NO_URGE } from "../lib/types.ts";
import { wav } from "./util.ts";

const sound: Uint8Array[] = [];
await converse(
  {
    audio: { blob: new Blob([readFileSync("tests/fixtures/chai-khaini.webm")], { type: "audio/webm" }), name: "clip.webm" },
    text: "", lang: "hinglish", fixed: false, over: false, quiet: false, turns: [], played: [],
    context: { notes: NO_NOTES, memory: [], risk: null, search: null, canSearch: false, found: false, time: "Monday 21:00", game: null, canPlay: true, urge: NO_URGE },
  },
  { event: (e) => e.type !== "timing" && console.log(e), audio: (pcm) => void sound.push(pcm) },
  AbortSignal.timeout(60_000),
);
writeFileSync("out/smoke-turn.wav", wav(Buffer.concat(sound)));
if (!sound.length) throw new Error("No voice arrived");
console.log("Listen to out/smoke-turn.wav");
