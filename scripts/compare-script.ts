// 8 paid calls. Same sentences in Roman and Devanagari → TTS → STT without keyterms.
// The STT round trip is a rough proxy for clarity. Listen to out/compare-*.wav to judge.
import { transcribe } from "../lib/sarvam.ts";
import { synth } from "./util.ts";

const pairs = [
  ["Chai ke saath khaini ki talab aa rahi hai. Chalo, ek minute rukte hain, aur thoda paani piyo.",
   "चाय के साथ खैनी की तलब आ रही है। चलो, एक minute रुकते हैं, और थोड़ा पानी पियो।"],
  ["Gutkha ya bidi ki talab ho, toh aaram se teen saansein lo aur dhyaan kisi aur kaam mein lagao.",
   "गुटखा या बीड़ी की तलब हो, तो आराम से तीन साँसें लो और ध्यान किसी और काम में लगाओ।"],
];
for (const [i, [roman, deva]] of pairs.entries()) {
  for (const [name, text] of [["roman", roman], ["devanagari", deva]]) {
    const r = await synth(text, `out/compare-${i + 1}-${name}.wav`);
    const { text: heard } = await transcribe(new Blob([new Uint8Array(r.audio)], { type: "audio/wav" }), "a.wav", { keyterms: false });
    console.log(`\n${i + 1} ${name}: first byte ${r.firstMs}ms, total ${r.totalMs}ms, audio ${r.seconds}s\n  said:  ${text}\n  heard: ${heard}`);
  }
}
