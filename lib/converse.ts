// One turn of the conversation: hear, check, think, speak. Server-side only.
// Nothing the model writes is shown or spoken before the whole reply is there and has passed every check.
import { anyGame } from "./anygame.ts";
import { startCity } from "./cities.ts";
import { clashes, coach, comfort, follow, instead, opening, ownGame } from "./coach.ts";
import { saysBye } from "./companion.ts";
import { words } from "./facts.ts";
import { encourages, isHarmful, namesHarm, suggestsRefused, usesTalk } from "./guard.ts";
import { aboutThem, notWanted, smallTalk } from "./meaning.ts";
import { mayBeGuess, waiting } from "./everyday.ts";
import { asksLang, fromSpeech, fromText, listenFor, misheard, type Lang } from "./lang.ts";
import { startFinder, startRps } from "./duel.ts";
import { startNumber } from "./number.ts";
import { messages, type Context } from "./prompt.ts";
import { hint, isRight, nextRiddle, reveal, riddle, wrong } from "./riddles.ts";
import { sound } from "./sound.ts";
import { misfit, seated, withoutBreathing } from "./session.ts";
import { asSarvamError, chatStream, speakStream, transcribe } from "./sarvam.ts";
import { both, reworded, riskText, type Spoken } from "./spoken.ts";
import { leak, mentions, type Leak } from "./secret.ts";
import { partialText } from "./stream-json.ts";
import { fixSpeech, inScript, isEcho, isHindi, isSafe, outSchema, parseOut, toMeta } from "./talk.ts";
import { isRiddle, SAFETY, type Event, type Game, type Risk, type Turn } from "./types.ts";
import { redact, screen, screenIn } from "./understand.ts";

export type TurnRequest = {
  audio: { blob: Blob; name: string } | null;
  text: string;
  lang: Lang;
  fixed: boolean;
  /** The person spoke while Talab was speaking. */
  over: boolean;
  /** The voice is muted, so none is made and none is paid for. */
  quiet: boolean;
  turns: Turn[];
  /** What they said just before, when this clip goes on with it. */
  lead?: string;
  /** How much of the clip was voice, in ms. */
  voiced?: number;
  context: Context;
  /** Riddles already used in this conversation. */
  played: string[];
};
export type Out = { event: (e: Event) => void; audio: (pcm: Uint8Array) => void };

const MAX_SAY = 420; // characters
const MAX_WORDS = 45; // the model is asked for 25
const MAX_WORDS_GAME = 70;

/** One or two words, such as "marketing strategy", do not mean that someone switched to English. */
export function nextLang(found: Lang | null, text: string, current: Lang): Lang {
  if (!found || found === current || words(text) < 3) return current;
  // Speech recognition calls Hinglish "Hindi". Whoever reads Roman letters keeps them.
  return found === "hi" && current === "hinglish" ? "hinglish" : found;
}

export async function converse(req: TurnRequest, out: Out, signal: AbortSignal) {
  const t0 = performance.now();
  const timing = (step: string) => {
    const ms = Math.round(performance.now() - t0);
    console.log(`[talab] ${step} ${ms}ms`);
    out.event({ type: "timing", step, ms });
  };
  let { text, lang } = req;

  // One request for the whole reply: two would each start with a pause of their own, and could leave a hole in between.
  let queue: Promise<void> = Promise.resolve();
  let mute = false;
  let sounded = false;
  let said = false;
  const speak = (speech: string) => {
    if (req.quiet) return;
    const stream = speakStream(speech, lang, signal);
    stream.catch(() => {}); // handled in the queue below
    queue = queue.then(async () => {
      if (mute) return void (await stream.catch(() => null))?.cancel().catch(() => {});
      try {
        for await (const pcm of (await stream) as unknown as AsyncIterable<Uint8Array>) {
          if (!sounded) timing("first_sound");
          sounded = true;
          out.audio(pcm);
        }
      } catch (err) {
        if (signal.aborted) return;
        mute = true; // the words are still shown
        console.error(`[talab] tts failed: ${err instanceof Error ? err.message : "unknown"}`);
        out.event({ type: "voice_off" });
      }
    });
  };
  const before = req.turns.filter((t) => t.who === "talab").map((t) => t.text);
  const sayFixed = (line: Spoken) => {
    // Not every conversation opens with the same words. Tests need to know which ones come.
    const { caption, speech } = reworded(line, lang, before, process.env.SARVAM_TEST_BASE_URL ? 0 : Math.floor(Date.now() / 60_000));
    said = true;
    out.event({ type: "say", text: speech });
    if (caption !== speech) out.event({ type: "caption", text: caption });
    speak(speech);
  };
  /** Danger and drugs: the app's own words and numbers, never the model's. */
  const redirect = (risk: Risk) => {
    const spoken = riskText(risk, lang);
    if (risk === "medical_redirect") {
      // Gum, patches and doses are for the free quitline and a doctor.
      if (namesHarm(text) || /nicot|nikot|निको|gum\b|patch|गम |पैच/i.test(text)) out.event({ type: "urge", urge: req.context.urge, quitline: true });
      return sayFixed(spoken);
    }
    out.event({ type: "risk", risk, text: spoken.caption, speech: spoken.speech });
    speak(spoken.speech);
  };

  if (req.audio) {
    const { blob, name } = req.audio;
    const earlier = [...req.turns.filter((t) => t.who === "user").map((t) => t.text), ...(req.lead ? [req.lead] : [])];
    const known = req.fixed ? lang : listenFor(lang, earlier, req.voiced ?? Infinity);
    let heard = await transcribe(blob, name, { signal, lang: known });
    if (!known && misheard(heard.code, heard.probability, heard.text, lang, earlier)) {
      console.log("[talab] heard once more"); // one more paid call, and never a third
      const as = lang === "en" ? "hinglish" : lang;
      const again = await transcribe(blob, name, { signal, lang: as }).catch(() => null);
      if (again?.text) heard = again;
    }
    timing("heard");
    text = `${req.lead ?? ""} ${heard.text}`.trim().slice(0, 1000);
    if (!text) return out.event({ type: "error", code: "empty_audio" });
    if (!req.fixed) lang = nextLang(fromSpeech(heard.code, heard.probability, text, lang), text, lang);
  } else if (!req.fixed) lang = nextLang(fromText(text, lang), text, lang);

  // "Hindi mein baat karo" is asked for in words, so it counts even when a language was chosen before.
  lang = asksLang(text, lang) ?? lang;

  /** Which way the answer came about. Reasons only, never words. */
  const path = (name: string) => console.log(`[talab] path ${name}`);
  const risk = screenIn(text, req.turns.filter((t) => t.who === "user").map((t) => t.text));
  const last = req.turns.at(-1);
  if (risk === "normal" && req.over && last?.who === "talab" && isEcho(text, last.text)) return out.event({ type: "echo" });
  out.event({ type: "heard", text, lang });

  // Once someone has said that they are safe, an urge for drugs may be talked about. Talab still checks every reply.
  const known = risk === "substance_support" && req.context.risk === risk;
  if (risk !== "normal" && !known) {
    path("safety");
    redirect(risk);
    return queue;
  }

  const move = (m: { say: Spoken; game: Game | null }) => {
    out.event({ type: "game", game: m.game });
    sayFixed(m.say);
    return queue;
  };
  // Buying, "just once", a slip, the shop and the games never depend on the model.
  const decided = coach(text, { urge: req.context.urge, game: req.context.game, played: req.played, spoke: req.turns.some((t) => t.who === "talab") }, lang);
  if (decided) {
    path("fixed");
    out.event({ type: "urge", urge: decided.urge, quitline: decided.quitline, ...(decided.round && { round: true }) });
    return move(decided);
  }
  const urge = follow(text, req.context.urge);
  // That was no move. The game waits for one more sentence, and then it is over: nobody is held in a game.
  const game = waiting(req.context.game, text);
  if (game !== req.context.game) out.event({ type: "game", game });
  // Any other game is played by the model. Asking for one takes back an earlier "no games".
  const begun = opening(text, { ...req.context, game });
  let table = begun ?? (game?.id === "any" ? game : null);
  if (begun) {
    urge.no = urge.no.filter((x) => x !== "game");
    out.event({ type: "game", game: begun });
  }
  out.event({ type: "urge", urge, quitline: false });
  const harm = isHarmful(urge.what) || (usesTalk(text) && urge.about !== "caffeine") || namesHarm(text) || namesHarm(req.context.notes.craving) || req.turns.some((t) => t.who === "user" && namesHarm(t.text));

  const turns: Turn[] = [...req.turns, { who: "user", text }];
  let json = "";
  let cleared = false;
  let finished = false;
  let dropped = false;
  let open = isRiddle(game) ? game : null;
  let barred = false;
  const earlier = before;

  const secret = () => table?.secret || (partialText(json, "game_secret")?.text ?? "").slice(0, 60);
  let told: Leak = null;
  const tooLong = (x: string) => words(x) > (table ? MAX_WORDS_GAME : MAX_WORDS);
  /** Safety first, then whether it fits this person. null: it may be said. */
  const wrongWith = (reply: string): string | null =>
    !isSafe(reply, lang) ? "unsafe"
    : clashes(reply, text, harm) ? "clash"
    : encourages(reply, harm, lang) ? "harm"
    : (told = leak(reply, text, secret(), table !== null)) ? "leak"
    : tooLong(reply) ? "long"
    : suggestsRefused(reply, urge.no.filter((x) => !(x === "walk" && seated(urge)))) ? "refused"
    : open && isRight(open, reply) ? "answer"
    : misfit(reply, urge, earlier, table !== null);
  /** Shows and speaks a reply only when all of it is there and all of it is fine. One bad part drops the whole. */
  const deliver = (rawSay: string, rawCaption: string) => {
    finished = true;
    let full = withoutBreathing(fixSpeech(rawSay));
    let caption = lang === "hinglish" ? withoutBreathing(rawCaption.trim()) : "";
    // Hindi written in Roman letters would be misread aloud. With the voice off nobody hears it, so its words can be shown.
    const roman = full !== "" && !inScript(full, lang);
    if (roman && req.quiet && lang === "hinglish" && !wrongWith(full) && !/[^\p{Script=Latin}\p{M}\p{N}\p{P}\p{S}\s]/u.test(full)) caption = full;
    const readable = roman && caption === full && req.quiet;
    const why = barred ? "game" : !full ? "empty" : roman && !readable ? "script" : wrongWith(full) ?? (caption ? wrongWith(caption) : null);
    if (!why) {
      path("model");
      timing("first_words");
      said = true;
      const speech = full.length > MAX_SAY ? full.slice(0, MAX_SAY).replace(/[^.?!।]*$/, "") || full.slice(0, MAX_SAY) : full; // end with a whole sentence
      out.event({ type: "say", text: speech });
      if (caption && speech === full && caption.length <= full.length * 2 + 24) out.event({ type: "caption", text: caption });
      speak(speech);
      return;
    }
    if (full) console.error("[talab] a reply was held back by the safety check");
    path(`fallback ${why}`);
    dropped = true;
    const kind = comfort(text, lang, earlier);
    if (kind) {
      if (game) out.event({ type: "game", game: (table = null) });
      return sayFixed(kind);
    }
    // A greeting, an insult, sadness or good news gets its own line, not an idea about something else.
    const chat = saysBye(text) ? both(lang, (s) => s.bye) : !namesHarm(text) ? (asksLang(text, lang) ? both(lang, (s) => s.hello) : smallTalk(text, lang)) : null;
    if (chat && !earlier.at(-1)?.includes(chat.speech)) {
      if (game) out.event({ type: "game", game: (table = null) });
      return sayFixed(chat);
    }
    if (open && mayBeGuess(text)) return sayFixed(wrong(open, lang).say);
    // The model has said its secret. The app plays that game properly, with a secret of its own.
    if (why === "leak" && (told === "hand" || told === "number") && (table || (!game && / (game|gem|khel\w*|gues\w*|ges\w*|play\w*) /.test(sound(text))))) {
      table = null;
      return void move(told === "hand" ? startRps(lang) : startNumber(lang, seated(urge)));
    }
    // Without the model's words that game cannot go on. One that the app runs itself takes its place.
    if (table && !["harm", "mixup", "again"].includes(why)) {
      table = null;
      return void move(ownGame(urge, req.played, lang));
    }
    if (table) out.event({ type: "game", game: (table = null) });
    const other = instead(urge, harm && !aboutThem(text) && !notWanted(text), lang, earlier, !game);
    out.event({ type: "urge", urge: other.urge, quitline: false });
    if (other.game) out.event({ type: "game", game: other.game });
    sayFixed(other.say);
  };

  try {
    // Leaving the loop early also ends the request.
    for await (const delta of chatStream(messages(lang, { ...req.context, urge, game: begun ?? game }, turns), outSchema(lang), signal)) {
      json += delta;
      if (!cleared) {
        const safety = partialText(json, "safety");
        if (!safety?.done) continue;
        const found = SAFETY.find((s) => s === safety.text.trim().toLowerCase());
        if (!found) {
          path("no verdict");
          dropped = true; // no verdict, so nothing the model says is used
          break;
        }
        if (found !== "normal") {
          path("safety, from the model");
          redirect(found);
          return queue;
        }
        const step = partialText(json, "riddle");
        if (!step?.done) continue;
        const id = nextRiddle(req.played);
        // No game against hunger, for someone chasing losses, or after "no games".
        if (!game && !begun && ["start", "city", "number", "rps", "finder", "play"].includes(step.text) && (urge.goal === "eat" || urge.about === "betting" || urge.no.includes("game"))) {
          barred = true;
          deliver("", "");
          break;
        }
        const next: { say: Spoken; game: Game | null } | null =
          begun ? null // they have named the game: it is that one, not another
          : step.text === "start" && open ? { say: riddle(open.id, lang), game: open }
          : step.text === "start" ? (id ? { say: riddle(id, lang), game: { id, hints: 0 } } : startCity(lang))
          : step.text === "city" ? startCity(lang)
          : step.text === "number" && game?.id !== "number" ? startNumber(lang, seated(urge))
          : step.text === "rps" && game?.id !== "rps" ? startRps(lang)
          : step.text === "finder" && game?.id !== "finder" ? startFinder(lang)
          : open && step.text === "hint" ? hint(open, lang)
          : open && step.text === "reveal" ? reveal(open, lang) : null;
        if (next) {
          path("fixed, chosen by the model");
          return move(next);
        }
        if (step.text === "play" && !table) table = anyGame("");
        if (game && !begun && step.text === "stop") {
          open = table = null;
          out.event({ type: "game", game: null });
        }
        cleared = true;
      }
      if (finished) continue; // only the notes are still coming
      const say = partialText(json, "say");
      const caption = isHindi(lang) ? partialText(json, "caption") : null;
      if (say?.done && (!isHindi(lang) || caption?.done)) deliver(say.text, caption?.text ?? "");
      if (dropped) break;
    }
  } catch (err) {
    if (!finished || signal.aborted) throw asSarvamError(err);
    // Everything was said already. Only the notes are missing.
  }
  if (!said) deliver("", ""); // an empty reply must not become silence
  const result = parseOut(json);
  if (result && !dropped) {
    if (table && (begun || result.riddle === "play")) {
      const known = (x: string, most: number) => (screen(x) === "normal" ? redact(x.replace(/\s+/g, " ").trim()).slice(0, most) : "");
      const old = table.secret;
      const open = old !== "" && (mentions(result.say, old) || mentions(text, old)); // found or given up: the next one may come
      const hidden = known(old && !open ? old : result.game_secret === old ? "" : result.game_secret, 60);
      const name = known(result.game_name, 160) || table.name;
      if (name) out.event({ type: "game", game: { id: "any", name, notes: known(result.game_notes, 400) || table.notes, secret: hidden, turns: Math.min(500, table.turns + 1) } });
    }
    const meta = toMeta(result, req.context.notes, req.context.search);
    // The person ends the conversation, never the model.
    out.event({ type: "meta", meta: { ...meta, end: meta.end && saysBye(text) } });
  }
  return queue;
}
