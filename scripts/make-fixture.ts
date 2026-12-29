// 1 paid call. Synthetic test utterance (no real person's voice is stored in the repo).
import { execFileSync } from "node:child_process";
import { synth } from "./util.ts";
await synth("चाय पी रहा हूँ, खैनी खाने का मन कर रहा है।", "out/chai-khaini.wav");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", "out/chai-khaini.wav", "-c:a", "libopus", "-b:a", "32k", "tests/fixtures/chai-khaini.webm"]);
