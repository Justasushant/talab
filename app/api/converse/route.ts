import { z } from "zod";
import { callsLeft } from "@/lib/budget.ts";
import { converse, type TurnRequest } from "@/lib/converse.ts";
import { audioFrame, eventFrame } from "@/lib/frames.ts";
import { errorCode, fail, guard, readLimited } from "@/lib/http.ts";
import { LANG_IDS } from "@/lib/lang.ts";
import { cleanQuery, isSubject } from "@/lib/query.ts";
import { isCityId } from "@/lib/cities.ts";
import { nextRiddle, RIDDLES } from "@/lib/riddles.ts";
import { ABOUTS, CRAVINGS, GOALS, LIMITS, NO_URGE, PLACES, REFUSABLE, SAFETY, STEPS, TOPICS, TRIGGERS, VERDICTS } from "@/lib/types.ts";
import { redact, screen } from "@/lib/understand.ts";

export const maxDuration = 60;

const AWAY = z.number().int().min(0).max(9).optional();
const EXT: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/wav": "wav" };
const MAX_BYTES = 900_000; // 28 s of browser audio is normally under 200 KB

const short = (n: number) => z.string().trim().max(n);
const NUM = z.number().int().min(1).max(50);
const State = z.strictObject({
  text: short(800).default(""),
  lang: z.enum(LANG_IDS),
  fixed: z.boolean().default(false),
  over: z.boolean().default(false),
  quiet: z.boolean().default(false),
  lead: short(800).default(""),
  voiced: z.number().int().min(0).max(60_000).default(60_000),
  turns: z.array(z.strictObject({ who: z.enum(["user", "talab"]), text: short(1000).min(1), cut: z.boolean().optional() })).max(24).default([]),
  notes: z.strictObject({
    craving: short(100), feeling: short(100), cause: short(100), need: short(100),
    tried: z.array(z.strictObject({ idea: short(100), verdict: z.enum(VERDICTS) })).max(8),
  }),
  memory: z.array(short(100).min(1)).max(12).default([]),
  risk: z.enum(SAFETY).exclude(["normal"]).nullable().default(null),
  search: z.strictObject({ topic: z.enum(TOPICS), query: short(80) }).nullable().default(null),
  found: z.boolean().default(false),
  time: short(40).default(""),
  game: z.union([
    z.strictObject({ id: z.enum(RIDDLES), hints: z.number().int().min(0).max(2), away: AWAY }),
    z.strictObject({ id: z.literal("city"), hints: z.number().int().min(0).max(2), turns: z.number().int().min(0).max(500), used: z.array(z.string().max(24).refine(isCityId)).min(1).max(60), check: z.boolean(), away: AWAY }),
    z.strictObject({ id: z.literal("number"), answer: NUM, low: NUM, high: NUM, turns: z.number().int().min(0).max(500), hints: z.number().int().min(0).max(3), away: AWAY }),
    z.strictObject({ id: z.literal("rps"), hand: z.number().int().min(0).max(2), you: z.number().int().min(0).max(3), me: z.number().int().min(0).max(3), turns: z.number().int().min(0).max(500), away: AWAY }),
    z.strictObject({ id: z.literal("finder"), low: z.number().int().min(1).max(100), high: z.number().int().min(1).max(100), guess: z.number().int().min(1).max(100), turns: z.number().int().min(0).max(500), away: AWAY }),
    z.strictObject({ id: z.literal("any"), name: z.string().max(160), notes: z.string().max(400), secret: z.string().max(60), turns: z.number().int().min(0).max(500) }),
  ]).nullable().default(null),
  urge: z.strictObject({
    what: z.enum(CRAVINGS), place: z.enum(PLACES), trigger: z.enum(TRIGGERS),
    no: z.array(z.enum(REFUSABLE)).max(REFUSABLE.length), said: z.array(z.enum(STEPS)).max(14),
    about: z.enum(ABOUTS), limits: z.array(z.enum(LIMITS)).max(LIMITS.length), goal: z.enum(GOALS),
  }).default(NO_URGE),
  played: z.array(z.enum(RIDDLES)).max(3).default([]),
});

/** Speech (multipart) or typed text (JSON) in, a stream of words and sound out. Nothing is stored. */
export async function POST(req: Request) {
  const voice = (req.headers.get("content-type") ?? "").startsWith("multipart/form-data");
  const refused = await guard(req, "turn", voice ? 3 : 2);
  if (refused) return refused;
  const sent = await readLimited(req, MAX_BYTES).catch(() => undefined);
  if (sent === null) return fail("too_large", 413);
  if (!sent) return fail("bad_request", 400);

  let raw: unknown = null;
  let audio: TurnRequest["audio"] = null;
  if (voice) {
    const form = await sent.formData().catch(() => null);
    const file = form?.get("audio");
    if (!(file instanceof Blob)) return fail("bad_request", 400);
    const type = file.type.split(";")[0].trim();
    if (!EXT[type]) return fail("unsupported_audio", 415);
    if (file.size < 1000) return fail("empty_audio", 422);
    audio = { blob: new Blob([file], { type }), name: `clip.${EXT[type]}` };
    raw = await Promise.resolve(form!.get("state")).then((s) => JSON.parse(String(s))).catch(() => null);
  } else raw = await sent.json().catch(() => null);
  const parsed = State.safeParse(raw);
  if (!parsed.success || (!audio && !parsed.data.text)) {
    // Names of the fields only, never what was in them.
    console.error(`[talab] turn refused: bad_request ${parsed.success ? "text" : [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "body")))].join(",")}`);
    return fail("bad_request", 400);
  }
  const { text, lang, fixed, over, quiet, lead, voiced, turns, notes, memory, risk, search, found, time, game, played, urge } = parsed.data;

  // These come from the browser, so they are checked again before the model sees them.
  const ok = (s: string) => (screen(s) === "normal" ? redact(s) : "");
  const canSearch = await callsLeft("search").then((n) => n > 0, () => false);
  const openSearch = search && (search.topic === "phone_limits" || (search.topic === "resources" ? isSubject(search.query) : cleanQuery(search.query) !== "")) ? search : null;
  const request: TurnRequest = {
    audio, text, lang, fixed, over, quiet, lead, voiced, turns, played,
    context: {
      game: game?.id === "any" ? { ...game, name: ok(game.name), notes: ok(game.notes), secret: ok(game.secret) } : game, urge, canPlay: nextRiddle(played) !== null,
      notes: { craving: ok(notes.craving), feeling: ok(notes.feeling), cause: ok(notes.cause), need: ok(notes.need), tried: notes.tried.map((t) => ({ ...t, idea: ok(t.idea) })).filter((t) => t.idea) },
      memory: memory.map(ok).filter(Boolean), risk, found, canSearch, search: openSearch,
      time: /^[\w ,:]*$/.test(time) ? time : "",
    },
  };

  const gone = new AbortController();
  const signal = AbortSignal.any([req.signal, gone.signal]);
  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (bytes: Uint8Array) => {
        if (!signal.aborted) out.enqueue(bytes);
      };
      try {
        await converse(request, { event: (e) => send(eventFrame(e)), audio: (pcm) => send(audioFrame(pcm)) }, signal);
        send(eventFrame({ type: "done" }));
      } catch (err) {
        if (!signal.aborted) send(eventFrame({ type: "error", code: errorCode("turn", err).code }));
      }
      if (!signal.aborted) out.close();
    },
    cancel: () => gone.abort(),
  });
  return new Response(body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
}
