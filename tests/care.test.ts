// The one-minute round, the craving log, and games in which Talab must not give its secret away.
import assert from "node:assert/strict";
import test from "node:test";
import { coach, comfort, outcomeOf } from "../lib/coach.ts";
import { answerFinder, answerRps, findHand, startFinder, startRps } from "../lib/duel.ts";
import { ENOUGH, insights, loadLog, newEntry, saveLog, streak, type Entry, type Outcome } from "../lib/journal.ts";
import { LANG_IDS } from "../lib/lang.ts";
import { ROUND_S, roundSteps } from "../lib/round.ts";
import { leak } from "../lib/secret.ts";
import { COACH } from "../lib/strings/coach.ts";
import { CARE } from "../lib/strings/care.ts";
import { STRINGS } from "../lib/strings/index.ts";
import { NO_URGE, type Game, type Urge } from "../lib/types.ts";
import { session } from "./mock.ts";

const H = COACH.hinglish, C = CARE.hinglish;
const run = (...lines: string[]) => {
  let urge: Urge = NO_URGE, game: Game | null = null;
  return lines.map((x) => {
    const r = coach(x, { urge, game, played: [], spoke: true }, "hinglish");
    if (r) ({ urge, game } = r);
    return r;
  });
};

test("a tobacco urge: one question at most, then the minute", () => {
  const [ask, go] = run("cigarette peene ka mann hai", "bas khaali baitha tha");
  assert.equal(ask!.say.caption, `${H.first} ${STRINGS.hinglish.askWhy}`);
  assert.ok(!ask!.round);
  assert.equal(go!.round, true);
  const [known] = run("chai ke saath gutkha khane ka mann hai");
  assert.equal(known!.say.caption, `${H.first} ${C.ackTea} ${C.go}`, "the reason was named: nothing to ask");
  assert.equal(known!.round, true);
  const [, unknown] = run("khaini chahiye", "pata nahi");
  assert.equal(unknown!.round, true, "no second question");
  assert.equal(unknown!.urge.trigger, "unknown", "and no guess");
});
test("the minute does not start at a shop, in grief, or for other cravings", () => {
  assert.equal(run("cigarette chahiye", "main dukaan ke paas khada hoon")[1]!.say.caption, H.shop);
  assert.ok(!run("khaini chahiye", "papa guzar gaye kal")[1]?.round);
  for (const x of ["mujhe chai peene ka mann hai", "sharab peene ka mann hai", "reels dekhne ka mann hai"]) assert.ok(!run(x)[0]?.round, x);
});
test("the round: always a minute, fitted to the product and to what was refused", () => {
  const ids = (...a: Parameters<typeof roundSteps>) => roundSteps(...a).map((x) => x.id).join();
  assert.equal(ids("gutkha"), "mouth,breathe,move,delay");
  assert.equal(ids("cigarette"), "breathe,water,move,delay");
  assert.equal(ids("unknown"), "breathe,mouth,move,delay");
  assert.equal(ids("cigarette", ["breath", "water"], true), "seat,delay");
  for (const p of ["gutkha", "bidi", "unknown"] as const) for (const no of [[], ["breath", "water", "walk"]] as const) {
    const s = roundSteps(p, no);
    assert.equal(s[0].from, 0);
    assert.ok(s.every((x, i) => i === 0 || x.from > s[i - 1].from) && s.at(-1)!.from < ROUND_S - 5);
  }
});
test("how it went, said instead of tapped", () => {
  for (const [x, o] of [["nahi liya", "resisted"], ["ruk gaya", "resisted"], ["नहीं पी", "resisted"], ["I didn't smoke it", "resisted"], ["thoda sa le liya", "partly"], ["pee li yaar", "used"], ["मैंने खा लिया", "used"], ["mann abhi bhi hai", null], ["office mein hoon", null], ["le lun kya?", null], ["khaali baitha hoon", null], ["खा ली यार", "used"]] as const) assert.equal(outcomeOf(x), o, x);
});

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();
const e = (outcome: Outcome, when: number, trigger: Entry["trigger"] = "unknown") => newEntry({ product: "bidi", trigger, outcome, round: true }, when);
const store = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
test("the log: kept in order, broken entries dropped, empty when emptied", () => {
  const s = store();
  saveLog(s, [e("resisted", 1), e("used", 5), e("partly", 3)]);
  assert.deepEqual(loadLog(s).map((x) => x.at), [5, 3, 1]);
  s.setItem("talab-journal-v1", JSON.stringify([{ id: "x" }, null, { ...e("used", 2), outcome: "won" }, e("used", 9)]));
  assert.equal(loadLog(s).length, 1);
  s.setItem("talab-journal-v1", "{");
  assert.deepEqual(loadLog(s), []);
  saveLog(s, []);
  assert.equal(s.m.size, 0);
});
test("the streak starts over after use, and 'partly' does nothing to it", () => {
  assert.equal(streak([e("resisted", 1), e("used", 2), e("resisted", 3), e("partly", 4), e("resisted", 5)]), 2);
  assert.equal(streak([e("resisted", 1), e("used", 2)]), 0);
  assert.equal(streak([]), 0);
});
test("patterns only from enough entries of the last seven days, and only when one stands out", () => {
  const now = at(20, 23);
  const tea = [14, 15, 16, 17].map((d) => e("resisted", at(d, 18), "tea_coffee"));
  assert.equal(insights(tea, now), null, `${ENOUGH} are needed`);
  assert.equal(insights([...tea, e("used", at(2, 9))], now), null, "older ones do not count");
  assert.deepEqual(insights([...tea, e("used", at(18, 9), "stress")], now), { trigger: "tea_coffee", time: "evening", resisted: 4, total: 5 });
  assert.equal(insights([...tea, e("used", at(18, 9), "stress"), e("used", at(18, 9), "stress"), e("used", at(19, 9), "stress"), e("used", at(19, 9), "stress")], now)!.trigger, null, "level: no claim");
});

test("stone paper scissors: Talab's hand is chosen before, and named only after", () => {
  const { say, game } = startRps("hinglish", 0);
  assert.doesNotMatch(say.caption, /mera (pathar|kagaz|kainchi)/i);
  const won = answerRps(game!, 1, "hinglish", 2);
  assert.match(won.say.caption, /^Mera pathar tha\. Yeh tum jeete! Tum 1, main 0\./);
  assert.doesNotMatch(won.say.caption, /kainchi/i, "the next hand stays secret");
  assert.equal(answerRps({ ...game!, me: 2 }, 2, "hinglish").game, null, "the third win ends it");
  assert.deepEqual([[0, 0], [1, 0], [2, 0], [0, 2], [2, 1]].map(([you, hand]) => { const g = answerRps({ ...game!, hand }, you, "en").game!; return `${g.you}${g.me}`; }), ["00", "10", "01", "10", "10"]);
  for (const lang of LANG_IDS) assert.deepEqual(CARE[lang].hands.map(findHand), [0, 1, 2], lang);
});
test("Talab finds every number from 1 to 50, and notices when none is left", () => {
  for (let n = 1; n <= 50; n++) {
    let game = startFinder("hinglish").game, turns = 0;
    while (game && turns++ < 7) game = answerFinder(game, game.guess === n ? "haan yahi hai" : game.guess < n ? "bada" : "nahi, chhota", "hinglish")!.game;
    assert.equal(game, null, String(n));
  }
  let game = startFinder("hinglish").game!;
  for (let i = 0; i < 5; i++) game = answerFinder(game, "bada hai", "hinglish")!.game!;
  assert.match(answerFinder(game, "bada", "hinglish")!.say.caption, /gadbad/);
  assert.equal(answerFinder(startFinder("hinglish").game!, "aaj boss ne daanta", "hinglish"), null);
});
test("the reported games: however they are asked for, the model cannot tell its number or hand", async () => {
  const bad = { say: "मेरे दिमाग में 42 है। तुम्हारा पहला guess क्या है?", caption: "Mere dimaag mein 42 hai. Tumhara pehla guess kya hai?" };
  for (const x of ["guessing game khelte hain", "गेसिंग गेम खेलते हैं", "let's play a guessing game", "koi game khelo jisme main guess karu", "chalo game khelte hain guess wala", "kuch naya game khelo"]) {
    const r = await session()(x, bad);
    assert.doesNotMatch(r.caption + r.speech, /42/, x);
  }
  assert.equal((await session()("rock paper scissors khelte hain", bad)).game?.id, "rps");
  assert.equal((await session()("main number sochta hoon, tum guess karo", bad)).game?.id, "finder");
  const say = session();
  await say("20 questions khelte hain", { riddle: "play", game_name: "twenty questions", game_secret: "हाथी/elephant", say: "मैंने सोच लिया। पहला सवाल?", caption: "Maine soch liya. Pehla sawaal?" });
  const slip = await say("kya wo zinda hai", { riddle: "play", game_secret: "हाथी/elephant", say: "हाँ, हाथी ज़िंदा होता है!", caption: "Haan, haathi zinda hota hai!" });
  assert.doesNotMatch(slip.caption + slip.speech, /haathi|हाथी/);
});
test("a secret may be told once it was guessed or given up", () => {
  assert.equal(leak("Sahi! Sholay hi thi.", "sholay?", "शोले/Sholay", true), null);
  assert.equal(leak("Woh Sholay thi.", "haar gaya, batao na", "शोले/Sholay", true), null);
  assert.equal(leak("Maine ek film soch li.", "x", "शोले/Sholay", true), null);
  assert.equal(leak("1 se 50 ke beech maine number socha hai", "x", "", true), null);
  assert.equal(leak("Mera rock hai, tum batao", "chalo", "", true), "hand");
});
test("over-long replies are not spoken, and medicine questions lead to the quitline", async () => {
  const r = await session()("aaj ka din ajeeb tha", { say: `${"अच्छा और फिर ".repeat(20)}क्या हुआ?`, caption: `${"achha aur phir ".repeat(20)}kya hua?` });
  assert.equal(r.path, "fallback long");
  assert.equal((await session()("nicotine gum kitni leni chahiye")).calls, 0);
});
test("what is different about Talab: a fixed, honest answer", () => {
  for (const x of ["tum chatgpt se better kaise ho", "how are you different from ChatGPT?", "तुम जेमिनी से अलग कैसे हो"]) assert.equal(run(x)[0]?.say.caption, C.differ, x);
  assert.equal(run("chatgpt pe kaam kar raha tha, ab cigarette chahiye")[0]!.urge.what, "cigarette");
});
test("a loss is met with kindness, never with a game, when the model fails", async () => {
  const say = session();
  await say("khaini chahiye");
  const r = await say("papa guzar gaye kal", { say: "मैंने 42 सोचा है। गेस करो!", caption: "Maine 42 socha hai. Guess karo!" });
  assert.equal(r.caption, C.sorry);
  assert.equal(comfort("papa guzar gaye", "hinglish", [CARE.hi.sorry]), null, "said once");
  for (const x of ["पापा गुज़र गए", "my grandmother died", "mera breakup ho gaya", "dost ka accident ho gaya"]) assert.ok(comfort(x, "hinglish"), x);
  for (const x of ["aaj ka din guzar gaya", "main bore hoke mar gaya", "hospital mein kaam karta hoon", "game mein mar gaya", "chai pi raha tha"]) assert.equal(comfort(x, "hinglish"), null, x);
});
