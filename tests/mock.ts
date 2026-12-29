// A whole conversation through the real server path, with a stand-in for Sarvam on this machine. No key, no network, no paid calls.
import { createServer } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { converse } from "../lib/converse.ts";
import type { Lang } from "../lib/lang.ts";
import { NO_NOTES, NO_URGE, type Event, type Game, type Turn, type Urge } from "../lib/types.ts";

type Reply = Record<string, unknown> | "down";
let next: Reply = {};
export const seen = { llm: 0, tts: [] as string[], system: "" };

const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c)).on("end", () => {
    if (req.url!.includes("chat")) {
      seen.llm++;
      seen.system = JSON.parse(body).messages[0].content;
      if (next === "down") return void res.writeHead(500, { "Content-Type": "application/json" }).end("{}");
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      const json = JSON.stringify({ safety: "normal", riddle: "none", game_secret: "", say: "", caption: "", craving: "", feeling: "", cause: "", need: "", last_idea: "none", new_idea: "", search_topic: "none", search_query: "", search_answer: "none", remember: [], quitline: false, end: false, ...next });
      for (let i = 0; i < json.length; i += 40) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: json.slice(i, i + 40) } }] })}\n\n`);
      res.end("data: [DONE]\n\n");
    } else {
      seen.tts.push(JSON.parse(body).text);
      res.writeHead(200, { "Content-Type": "audio/pcm" }).end(Buffer.alloc(480));
    }
  });
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
server.unref();
const log = join(mkdtempSync(join(tmpdir(), "talab-")), "calls.log");
Object.assign(process.env, { SARVAM_TEST_BASE_URL: `http://127.0.0.1:${(server.address() as { port: number }).port}`, SARVAM_API_KEY: "test-only", PAID_CALLS_ENABLED: "true", SARVAM_CALL_LOG: log, SARVAM_CALL_LIMIT: "100000" });

export type Answer = { caption: string; speech: string; spoken: string[]; path: string; calls: number; risk: string | null; urge: Urge; game: Game | null; lang: Lang; system: string };

export function session(lang: Lang = "hinglish", { quiet = false } = {}) {
  const turns: Turn[] = [];
  let urge = NO_URGE, game: Game | null = null, now = lang;
  /** `model`: what the stand-in answers if it is asked. */
  return async function say(text: string, model: Reply = { say: "अच्छा। और बताओ?", caption: "Achha. Aur batao?" }): Promise<Answer> {
    next = model;
    const before = { llm: seen.llm, tts: seen.tts.length };
    let speech = "", caption = "", path = "", risk: string | null = null;
    const print = console.log, error = console.error;
    console.error = () => {};
    console.log = (line: string) => void (/ path /.test(line) && (path = line.replace("[talab] path ", "")));
    try {
      await converse({ audio: null, text, lang: now, fixed: false, over: false, quiet, turns: turns.slice(-16), played: [],
        context: { notes: NO_NOTES, memory: [], risk: null, search: null, canSearch: false, found: false, time: "Monday 21:00", game, urge, canPlay: true } },
      { audio: () => {}, event: (e: Event) => {
        if (e.type === "heard") now = e.lang;
        else if (e.type === "say") speech = speech ? `${speech} ${e.text}` : e.text;
        else if (e.type === "caption") caption = caption ? `${caption} ${e.text}` : e.text;
        else if (e.type === "urge") urge = e.urge;
        else if (e.type === "game") game = e.game;
        else if (e.type === "risk") { risk = e.risk; caption = e.text; speech = e.speech; }
      } }, AbortSignal.timeout(10_000));
    } finally { console.log = print; console.error = error; }
    turns.push({ who: "user", text }, { who: "talab", text: speech });
    return { caption: caption || speech, speech, spoken: seen.tts.slice(before.tts), path, calls: seen.llm - before.llm, risk, urge, game, lang: now, system: seen.system };
  };
}
