// A real written conversation without voice, to judge how Talab talks: 1 paid call per line, 4 by default.
// Other lines: npm run smoke:talk -- "first line" "second line"
import { converse } from "../lib/converse.ts";
import type { Context } from "../lib/prompt.ts";
import { NO_NOTES, NO_URGE, type Turn } from "../lib/types.ts";

const lines = process.argv.slice(2);
if (!lines.length) lines.push("mujhe chai peene ki iccha ho rahi he", "main bas baitha tha", "haan, ek paheli khelte hain", "kutta?");
const turns: Turn[] = [];
const context: Context = { notes: NO_NOTES, memory: [], risk: null, search: null, canSearch: false, found: false, time: "Monday 21:00", game: null, canPlay: true, urge: NO_URGE };
for (const text of lines) {
  const said: string[] = [];
  let shown = "";
  await converse(
    { audio: null, text, lang: "hinglish", fixed: true, over: false, quiet: true, turns: [...turns], played: context.game ? [context.game.id] : [], context },
    {
      audio: () => {},
      event: (e) => {
        if (e.type === "say" || e.type === "risk") said.push(e.text);
        if (e.type === "caption") shown = e.text;
        if (e.type === "game") context.game = e.game;
        if (e.type === "meta") context.notes = e.meta.notes;
      },
    },
    AbortSignal.timeout(40_000),
  );
  turns.push({ who: "user", text }, { who: "talab", text: said.join(" ") });
  console.log(`\nPerson: ${text}\nTalab:  ${shown || said.join(" ")}\nNotes:  ${JSON.stringify(context.notes)}`);
}
