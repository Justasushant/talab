// Free tests: no API calls. What Talab may say, play, look up and remember, and when it listens.
import assert from "node:assert/strict";
import test from "node:test";
import { companion, NEW_LOCAL } from "../lib/companion.ts";
import { audioFrame, eventFrame, readFrames } from "../lib/frames.ts";
import { readResult, type Question } from "../lib/gemini.ts";
import { LANG_IDS, LANGS, type Lang } from "../lib/lang.ts";
import { add, clear, load, save, toSend } from "../lib/memory.ts";
import { contextPrompt, messages, systemPrompt } from "../lib/prompt.ts";
import { cleanQuery } from "../lib/query.ts";
import { answer, hint, isRight, play, reveal, riddle, RIDDLES, wantsRiddle } from "../lib/riddles.ts";
import { both, riskText } from "../lib/spoken.ts";
import { firstSentence, partialText } from "../lib/stream-json.ts";
import { fixSpeech, inScript, isEcho, isSafe, parseOut, toMeta, type Out } from "../lib/talk.ts";
import { NO_NOTES, NO_URGE, type Risk } from "../lib/types.ts";
import { Vad } from "../lib/vad.ts";

const chat = (lang: Lang, lines: string[]) => {
  let state = NEW_LOCAL;
  return lines.map((line) => {
    const r = companion(line, state, lang);
    state = r.state;
    return r.say.caption;
  });
};
const out = (over: Partial<Out> = {}): Out => ({
  safety: "normal", riddle: "none", say: "Achha.", caption: "Achha.", game_secret: "", game_name: "", game_notes: "", craving: "", feeling: "", cause: "", need: "", last_idea: "none", new_idea: "",
  search_topic: "none", search_query: "", search_answer: "none", remember: [], quitline: false, end: false, ...over,
});

// ---- Without the AI ----

test("tea while just sitting around: one direct question, then the person chooses", () => {
  const [ask, choice, drink] = chat("hinglish", ["mujhe chai peene ki iccha ho rahi he", "main bas baitha tha", "chai pi leta hoon"]);
  assert.equal(ask.match(/\?/g)?.length, 1);
  assert.match(choice, /piyo/, "having the tea is a real option");
  assert.match(choice, /paheli/, "and so is doing something else");
  assert.equal(choice.match(/\?/g)?.length, 1);
  assert.match(drink, /mazze|maze se piyo/i);
  for (const line of [ask, choice, drink]) assert.doesNotMatch(line, /calendar|decaf|caffeine|paani|saans|walk|minute|step|choose|option/i, line);
});

test("saying no to tea is not taken for drinking it", () => {
  const [, , said] = chat("hinglish", ["chai peene ka mann hai", "bas baitha tha", "nahi, chai nahi peeni"]);
  assert.doesNotMatch(said, /piyo\. Koi jaldi/);
});

test("the riddle can really be played: wrong guess, hint, right guess, check-in", () => {
  const said = chat("hinglish", ["mujhe chai peene ki iccha ho rahi he", "main bas baitha tha", "haan paheli khelte hain", "kutta", "hint do", "parchhai", "better lag raha hai"]);
  assert.equal(said[2], riddle("shadow", "hinglish").caption);
  assert.match(said[3], /guess/);
  assert.equal(said[4], hint({ id: "shadow", hints: 0 }, "hinglish").say.caption);
  assert.match(said[5], /parchhai\. .*kaisa hai\?$/);
  assert.notEqual(said[6], said[3], "the game is over");
});

test("riddles: fair and complete in every language", () => {
  for (const lang of LANG_IDS) for (const id of RIDDLES) {
    const game = { id, hints: 0 };
    const [first, second, third] = [hint(game, lang), hint({ id, hints: 1 }, lang), hint({ id, hints: 2 }, lang)];
    assert.ok(isRight(game, answer(id, lang)), `${lang} ${id}`);
    for (const m of [{ say: riddle(id, lang) }, first, second]) {
      assert.ok(!isRight(game, m.say.speech) && !isRight(game, m.say.caption), `${lang} ${id}: gives the answer away`);
      assert.ok(inScript(m.say.speech, lang) && isSafe(m.say.speech), `${lang} ${id}: ${m.say.speech}`);
    }
    assert.notEqual(first.say.speech, second.say.speech);
    assert.equal(third.game, null, "after two hints it is told");
    assert.match(reveal(game, lang).say.speech, /\?$/, "ends with a check-in");
    assert.equal(play(game, answer(id, lang), lang)?.game, null);
  }
  assert.equal(play({ id: "clock", hints: 0 }, "is it a table?", "en"), null, "a wrong guess is for the model to react to");
  assert.ok(isRight({ id: "clock", hints: 0 }, "घड़ी है क्या?") && isRight({ id: "clock", hints: 0 }, "is it a watch"), "any language counts");
  assert.ok(wantsRiddle("koi paheli batao") && !wantsRiddle("office ka stress hai"));
});

test("offline: every refusal brings something different, never a routine", () => {
  for (const lang of LANG_IDS) {
    const said = chat(lang, ["scrolling", "bored", "no", "no", "no", "no", "no"]);
    const ideas = said.slice(1);
    assert.equal(new Set(ideas).size, ideas.length, `${lang}: ${ideas.join(" | ")}`);
    for (const line of said) assert.doesNotMatch(line, /\bwater\b|breath|\bpaani\b|पानी|साँस|सांस|meditat/i);
  }
  const [, stress] = chat("en", ["I want a cigarette", "office stress"]);
  assert.match(stress, /which part/i);
});

// ---- What the model says ----

test("streaming: words are usable before the reply is complete", () => {
  assert.deepEqual(partialText('{"safety":"normal","say":"Hello th', "say"), { text: "Hello th", done: false });
  assert.deepEqual(partialText('{"say":"a \\"b\\" \\u0915","x', "say"), { text: 'a "b" क', done: true });
  assert.deepEqual(partialText('{"say":"क \\u09', "say"), { text: "क ", done: false });
  assert.equal(partialText('{"safety":"nor', "say"), null);
  const text = "Achha, office ka stress hai. Kis baat ka?";
  assert.equal(text.slice(0, firstSentence(text, false)), "Achha, office ka stress hai.");
  assert.equal(firstSentence("Hmm. ok", false), -1, "too short to be worth its own call");
});

test("frames survive any network cut, and a broken end is noticed", async () => {
  const pcm = new Uint8Array([1, 2, 3, 4, 5]);
  const all = Buffer.concat([eventFrame({ type: "say", text: "चलो" }), audioFrame(pcm), eventFrame({ type: "done" })]);
  const stream = (bytes: Uint8Array, size: number) => new ReadableStream<Uint8Array>({ start(c) { for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size)); c.close(); } });
  for (const size of [1, 3, 7, 1000]) {
    const got = [];
    for await (const f of readFrames(stream(all, size))) got.push(f);
    assert.deepEqual(got, [{ type: "say", text: "चलो" }, pcm, { type: "done" }]);
  }
  await assert.rejects(async () => { for await (const _ of readFrames(stream(all.subarray(0, all.length - 2), 9))); }, /cut_off/);
});

test("unsafe or foreign words are never spoken", () => {
  for (const ok of ["Kal ki presentation mein kya baaki hai?", "If you are hungry, eat something you enjoy.", "Buying it tomorrow is fine too."]) assert.ok(isSafe(ok), ok);
  for (const bad of ["Take 2 mg nicotine gum", "Talab khatam ho jayegi, guarantee hai", "Just have a cigarette", "खैनी ले लो", "Too many calories", "Skip dinner tomorrow", "Call 98765 43210", "I am a therapist", "You only need me", "Have a beer and relax", "You should be ashamed"])
    assert.ok(!isSafe(bad), bad);
  assert.ok(inScript("अच्छा, office का stress है।", "hinglish") && inScript("Okay, nice.", "hi") && inScript("Hmm.", "ta"));
  assert.ok(!inScript("Achha, theek hai.", "hinglish"), "Roman Hindi would be misread aloud");
  assert.ok(!inScript("अच्छा", "en") && !inScript("This is a full English sentence instead.", "ta"));
  assert.equal(fixSpeech("तालब  है"), "तलब है");
});

test("Talab's own voice coming back is recognised, an answer is not", () => {
  const said = "Achha, toh presentation ki tension hai. Topic kya hai?";
  assert.ok(isEcho("presentation ki tension hai topic", said) && isEcho("topic kya", said));
  assert.ok(!isEcho("marketing strategy hai", said) && !isEcho("ruko ek minute", said) && !isEcho("haan", said));
});

test("notes and memory hold only clean, short facts", () => {
  const before = { ...NO_NOTES, craving: "cigarette", tried: [{ idea: "call a friend", verdict: "none" as const }] };
  const m = toMeta(out({ cause: "presentation tomorrow", last_idea: "rejected", new_idea: "write three points", remember: [
    { kind: "enjoys", text: "guitar bajana" }, { kind: "trigger", text: "my number is 98765 43210" }, { kind: "recurring", text: "wants to kill myself" } ] }), before, null);
  assert.equal(m.notes.craving, "cigarette", "what is known is not forgotten");
  assert.deepEqual(m.notes.tried, [{ idea: "call a friend", verdict: "rejected" }, { idea: "write three points", verdict: "none" }]);
  assert.deepEqual(m.remember, [{ kind: "enjoys", text: "guitar bajana" }]);
  assert.equal(toMeta(out({ search_answer: "yes" }), NO_NOTES, null).consent, null, "a yes counts only for an open question");
  assert.equal(parseOut("{}"), null);
  assert.ok(parseOut(JSON.stringify(out())));
});

test("the prompt: complete in every language, and it knows the conversation", () => {
  for (const lang of LANG_IDS) {
    const p = systemPrompt(lang);
    assert.doesNotMatch(p, /undefined|\$\{|\[object/);
    assert.match(p, /Do NOT reach for water, breathing or meditation/);
    assert.match(p, /never tell or allow anyone to buy, order, bring, fetch, borrow or use them/);
    assert.doesNotMatch(p, /ten-minute|दस मिनट/);
    assert.match(p, /No facts about caffeine, no decaf, no calendar, no plan/);
    assert.ok(p.includes(lang === "hi" ? "Hinglish" : LANGS[lang].english), lang);
  }
  const context = { notes: { ...NO_NOTES, cause: "office presentation" }, memory: ["enjoys: guitar"], risk: null, search: null, canSearch: false, found: false, time: "Monday 21:00", game: null, canPlay: true, urge: NO_URGE };
  const turns = [{ who: "user" as const, text: "cigarette chahiye, mera number 98765 43210" }, { who: "talab" as const, text: "Kya hua?", cut: true }, { who: "user" as const, text: "office" }];
  const sent = messages("hinglish", context, turns);
  assert.deepEqual(sent.map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.match(sent[0].content, /What is behind it: office presentation[\s\S]*enjoys: guitar[\s\S]*Search is off[\s\S]*interrupted/);
  assert.doesNotMatch(JSON.stringify(sent), /98765/);
  assert.match(contextPrompt({ ...context, game: { id: "clock", hints: 1 } }, turns, "en"), /The answer is "a clock"\. Hints given: 1/);
});

test("safety texts: right numbers, read digit by digit, in every language", () => {
  const numbers: Partial<Record<Risk, string[]>> = { urgent: ["112"], danger: ["112"], self_harm: ["14416", "112"], withdrawal: ["112", "14446"], eating_disorder: ["14416", "112"] };
  for (const lang of LANG_IDS) {
    for (const [risk, list] of Object.entries(numbers)) {
      const { caption, speech } = riskText(risk as Risk, lang);
      for (const n of list) assert.ok(caption.includes(n) && speech.includes([...n].join(" ")), `${lang} ${risk} ${n}`);
    }
    for (const pick of ["hello", "askWhat", "askWhy", "other", "person", "more", "enjoy"] as const) assert.ok(isSafe(both(lang, (s) => s[pick]).speech), `${lang} ${pick}`);
  }
});

// ---- Looking things up ----

test("only general words may leave for a search", () => {
  for (const q of ["easy beginner guitar songs", "quick pasta recipes", "free sketching tutorial"]) assert.equal(cleanQuery(q), q);
  for (const q of ["how do I stop smoking", "my anxiety exercises", "Ravi 98765 guitar", "guitar for depressed people", "khaini alternatives", "a@b.com guitar", "https://x.com", "one two three four five six seven eight nine ten eleven"]) assert.equal(cleanQuery(q), "", q);
});

test("search results need real, accepted sources", () => {
  const answered = (url: string, text = "Open Digital Wellbeing.") => ({ steps: [
    { type: "google_search_result", result: [{ search_suggestions: "<div>chips</div>" }] },
    { type: "model_output", content: [{ type: "text", text, annotations: [{ type: "url_citation", url, title: "Help" }] }] },
  ] });
  const phone: Question = { topic: "phone_limits", device: "Android" };
  assert.equal(readResult(answered("https://support.google.com/android/answer/9346420"), phone)?.sources.length, 1);
  for (const url of ["https://support.google.com.evil.example/x", "https://support.google.com@evil.example/x", "http://support.google.com/x", "https://evil.example/support.google.com", "javascript:alert(1)"])
    assert.equal(readResult(answered(url), phone), null, url);
  const ideas: Question = { topic: "ideas", query: "guitar" };
  assert.ok(readResult(answered("https://www.justinguitar.com/"), ideas));
  assert.equal(readResult(answered("https://x.example/", "Call 1800 123 4567 now"), ideas), null, "no phone numbers from the web");
  assert.equal(readResult(answered("https://blog.example/"), { topic: "resources", subject: "sleep" }), null, "health reading only from public bodies");
  assert.equal(readResult({ steps: [] }, ideas), null);
});

// ---- Memory ----

const fakeStore = (start: Record<string, string> = {}) => {
  const m = new Map(Object.entries(start));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
test("memory: only after a yes, editable, and nothing is sent while it is off", () => {
  const s = fakeStore();
  assert.deepEqual(load(s), { on: false, items: [] });
  const m = save(s, add(load(s), [{ kind: "enjoys", text: "guitar" }, { kind: "enjoys", text: "Guitar" }]));
  assert.equal(m.items.length, 1);
  assert.deepEqual(toSend(load(s)), ["enjoys: guitar"]);
  assert.deepEqual(toSend({ ...m, on: false }), []);
  assert.equal(save(s, { ...m, items: [{ ...m.items[0], text: "I want to die" }] }).items.length, 0, "nothing dangerous is kept");
  clear(s);
  assert.equal(s.m.size, 0);
});
test("memory: old history becomes unused items, and drugs are left out", () => {
  const row = (craving: string, trigger: string) => ({ craving, trigger, at: 1 });
  const s = fakeStore({ "talab-log-v2": JSON.stringify([row("cigarette", "stress"), row("cigarette", "stress"), row("substances", "social"), row("substances", "social"), row("food", "boredom")]) });
  const m = load(s);
  assert.deepEqual([m.on, m.items.map((i) => i.text)], [false, ["cigarette, stress"]]);
  assert.deepEqual([...s.m.keys()], ["talab-memory-v1"]);
  assert.deepEqual(toSend(load(s)), []);
  assert.deepEqual(load(fakeStore({ "talab-memory-v1": "{broken" })), { on: false, items: [] });
});

// ---- When it listens ----

test("speech is found, pauses inside a sentence are allowed, and noise is learnt", () => {
  const run = (parts: [level: number, ms: number][], over = false) => {
    const vad = new Vad();
    const events: [string, number][] = [];
    let at = 0;
    for (const [level, ms] of parts) for (let i = 0; i < ms; i += 30) {
      at += 30;
      const e = vad.step(level, 30, over);
      if (e) events.push([e === "end" && !vad.longEnough ? "noise" : e, at]);
    }
    return events;
  };
  const talk = run([[0.002, 1000], [0.1, 1500], [0.002, 600], [0.1, 900], [0.002, 1500]]);
  assert.deepEqual(talk.map(([e]) => e), ["start", "end"], "a 0.6 s pause does not end the sentence");
  assert.ok(talk[0][1] < 1200 && talk[1][1] > 5300 && talk[1][1] < 5600, String(talk));
  assert.deepEqual(run([[0.002, 1000], [0.2, 90], [0.002, 1500]]), [], "a click is nothing");
  assert.deepEqual(run([[0.002, 500], [0.2, 180], [0.002, 1500]]).map(([e]) => e), ["start", "noise"]);
  assert.deepEqual(run([[0.002, 1000], [0.02, 1500]], true), [], "a quiet leak of Talab's voice does not interrupt it");
  assert.equal(run([[0.002, 1000], [0.15, 600]], true)[0]?.[0], "start", "a clear voice does");
  assert.deepEqual(run([[0.002, 500], [0.05, 60_000]]).map(([e]) => e).slice(0, 2), ["start", "noise"], "a steady noise is not a sentence");
  assert.ok(run([[0.002, 500], [0.05, 120_000]]).length <= 4, "and then ignored");
});
