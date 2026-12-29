// Does Talab hear everything that was said, in the right language, and does it know a move in a game from ordinary talk?
import assert from "node:assert/strict";
import { test } from "node:test";
import { answerCity, findCity, isCityId, playedCity, startCity } from "../lib/cities.ts";
import { coach } from "../lib/coach.ts";
import { startFinder, startRps } from "../lib/duel.ts";
import { waiting } from "../lib/everyday.ts";
import { fromText, LANG_IDS, listenFor, misheard, type Lang } from "../lib/lang.ts";
import { startNumber } from "../lib/number.ts";
import { COACH } from "../lib/strings/coach.ts";
import { PLAIN } from "../lib/strings/plain.ts";
import { NO_URGE, type Game } from "../lib/types.ts";
import { Vad } from "../lib/vad.ts";
import { session } from "./mock.ts";

// ---- The microphone ----
/** How loud four spoken sentences are, every 30 ms. 100 is a normal syllable. Only loudness: no voice can be made from it. */
const SPEECH = [
  [7,12,79,84,80,77,80,57,9,1,57,95,102,103,63,117,99,95,95,93,89,93,106,109,107,98,94,91,91,89,87,84,81,76,70,64,49,29,22,11,4,7,4,4,2,2,0,0,0,0,0,0,0,19,42,8,14,13,11,52,140,132,122,141,127,109,15,12,22,120,121,120,126,97,48,100,99,106,111,114,106,97,30,13,94,92,38,75,80,88,74,65,57,49,44,30,26,24,20,9],
  [80,78,81,77,33,2,0,0,0,34,118,157,137,29,8,36,97,127,100,100,87,21,21,49,46,7,1,0,6,49,30,25,22,18,13,5,0,0,0,0,0,0,0,0,4,31,85,118,119,85,119,108,116,107,112,93,86,21,17,24,112,49,6,1,47,100,110,120,101,93,11,11,60,84,73,41,11,10,51,39,32,31,17,9],
  [7,7,86,92,99,96,105,87,25,17,121,69,13,14,80,126,101,109,100,104,35,2,0,10,1,0,1,7,5,11,110,116,119,114,145,123,35,84,117,13,5,83,101,105,110,99,63,101,95,83,75,51,70,50,36,23,21,20,14,2,0,0,0,0,0,0,0,0,0,0,6,19,131,140,98,135,71,47,4,0,0,0,0,0,0,0,0,0,0,14,70,130,139,65,7,6,116,125,116,130,105,27,42,90,71,5,5,1,3,86,78,57,50,44,27,11,2,0,0,0,0,0,0,0,0,0,0,22,85,115,38,7,13,5,83,108,107,122,52,9,5,85,86,72,74,83,86,30,3,9,24,28,28,11,15],
  [10,22,25,101,104,31,4,10,9,18,116,126,112,109,124,106,55,55,89,117,96,55,129,105,24,7,127,54,6,6,106,79,89,101,75,43,27,30,40,37,26,7,1,0,0,0,0,0,0,9,131,126,92,84,93,100,94,62,90,100,95,113,100,106,36,14,9,109,100,15,0,5,65,106,113,120,121,100,74,9,7,71,80,70,50,13,14,50,84,43,31,35,23,16,14,1,0,0,0,0,0,0,0,14,71,89,62,80,26,14,52,69,97,113,94,99,100,113,101,88,21,5,9,103,38,12,12,82,87,105,98,90,90,88,47,30,1,13,64,77,68,48,59,58,71,67,53,53,30,10,25,24,14,6],
];
let seed = 7;
const some = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Sentences with pauses between them, spoken at `voice`, in a room with `noise`. What part of the speech was recorded, in how many turns? */
function hear(voice: number, noise: number, pauses: number[]) {
  const levels: [level: number, talk: boolean][] = [];
  const add = (x: number, talk: boolean) => levels.push([Math.hypot(x, noise * (0.85 + 0.3 * some())), talk]);
  const rest = (ms: number) => { for (let i = 0; i < ms; i += 30) add(0, false); };
  rest(2400);
  pauses.forEach((ms, i) => { SPEECH[i % SPEECH.length].forEach((x) => add((x / 100) * voice, true)); rest(ms); });
  const vad = new Vad(), PRE = 15; // the recorder starts 0.45 s back
  const kept = new Set<number>();
  let from = 0, turns = 0, thrown = 0;
  levels.forEach(([x], i) => {
    const e = vad.step(x, 30);
    if (e === "start") from = i - PRE;
    if (e !== "end") return;
    if (!vad.longEnough) return void thrown++;
    turns++;
    for (let j = from; j <= i - PRE; j++) kept.add(j);
  });
  const talk = levels.flatMap(([, t], i) => (t ? [i] : []));
  return { part: talk.filter((i) => kept.has(i)).length / talk.length, turns, thrown };
}
test("a soft voice and a voice in a noisy room are heard from the first to the last word", () => {
  for (const [voice, noise] of [[0.006, 0.0005], [0.012, 0.0005], [0.012, 0.004], [0.03, 0.004], [0.1, 0.004], [0.035, 0.012], [0.1, 0.012]]) {
    const { part, turns, thrown } = hear(voice, noise, [3000]);
    assert.ok(part > 0.97 && turns === 1 && thrown === 0, `voice ${voice}, noise ${noise}: ${Math.round(part * 100)}% in ${turns}`);
  }
});
test("thinking for a second does not end a longer sentence, and 25 seconds without a stop are one turn", () => {
  assert.deepEqual([hear(0.05, 0.002, [1150, 1150, 1150, 3000]).turns, hear(0.05, 0.002, [150, 150, 150, 150, 150, 3000]).turns], [1, 1]);
  assert.ok(hear(0.05, 0.002, [150, 150, 150, 150, 150, 3000]).part > 0.98);
});
test("rooms without a voice send nothing", () => {
  const rooms: Record<string, (t: number) => number> = { hiss: () => 0.0006 * (0.7 + 0.6 * some()), fan: () => 0.02 * (0.85 + 0.3 * some()), "a fan switched on": (t) => (t < 5 ? 0.001 : 0.03) * (0.85 + 0.3 * some()), clicks: (t) => (t % 3 < 0.06 ? 0.2 : 0.001) };
  for (const [name, level] of Object.entries(rooms)) {
    const vad = new Vad();
    for (let t = 0; t < 60; t += 0.03) assert.ok(!(vad.step(level(t), 30) === "end" && vad.longEnough), name);
  }
});

// ---- The language ----
test("Hindi is not taken for Urdu or Marathi, and another language is still found", () => {
  const hindi = ["मुझे बहुत बोर हो रहा है"];
  assert.equal(listenFor("hinglish", hindi, 900), "hinglish", "a short answer is heard in the language of the talk");
  assert.equal(listenFor("hinglish", hindi, 6000), null, "a long one may be another language");
  assert.equal(listenFor("hinglish", [], 900), null, "nothing is known at the start");
  assert.equal(listenFor("en", ["I am bored today"], 900), null);
  const again = (code: string | null, p: number | null, text: string, lang: Lang = "hinglish", before = hindi) => misheard(code, p, text, lang, before);
  assert.ok(again("ur-IN", 0.95, "مجھے سگریٹ چاہیے"));
  assert.ok(again("mai-IN", 0.9, "हमरा सिगरेट चाही"));
  assert.ok(again("mr-IN", 0.6, "मला कळत नाही"));
  assert.ok(!again("hi-IN", 0.4, "कुछ नहीं") && !again("ta-IN", 0.97, "எனக்கு போர் அடிக்குது") && !again("en-IN", 0.6, "I am tired") && !again(null, null, "कुछ नहीं"));
});

// ---- Games and talk ----
const TALK = ["bore ho raha", "achha suno", "kuch nahi", "haan bolo", "kya hua", "bahut garmi hai", "thak gaya", "kaise ho", "theek hai", "अच्छा सुनो", "कुछ नहीं", "yaar boss ne daant diya", "gaana sunao", "hello", "okay", "arre yaar", "good morning", "aaj office mein bahut kaam tha", "kal exam hai mera", "कल रात सोया नहीं", "I am tired", "delhi mein bahut garmi hai", "main Mumbai ja raha hu kal", "Jaipur mein meri behen rehti hai", "light chali gayi", "ladka kaun hai", "ruko zara", "neend aa rahi", "tension hai yaar", "mummy bula rahi hai"];
const say = (x: string, game: Game, lang: Lang = (fromText(x, "hinglish") ?? "hinglish")) => coach(x, { urge: structuredClone(NO_URGE), game, played: [], spoke: true }, lang);
test("ordinary talk is no move in any game", () => {
  const { game: city } = startCity("hinglish", 1);
  const games: Game[] = [city, startNumber("hinglish", false, 17).game, startRps("hinglish", 0).game!, startFinder("hinglish").game!];
  const wrong = games.flatMap((g) => TALK.map((x) => [g.id, x, say(x, g)?.say.caption])).filter(([, , said]) => said);
  assert.deepEqual(wrong, []);
});
test("real moves still count", () => {
  const { game } = startCity("hinglish", 1);
  const used: Game = { ...game, used: ["bhopal"] };
  for (const x of ["Lucknow", "लखनऊ", "mera Leh", "latur bolta hu", "hmm Lakhimpur", "l se Lucknow", "achha Lucknow", "लुधियाना है", "ab lonavala"]) assert.notDeepEqual(say(x, used)?.game && (say(x, used)!.game as typeof game).used, used.used, x);
  assert.match(say("Lapatganj", used)!.say.caption, /nahi pata/);
  assert.equal(say("hint do", used)?.game?.id, "city");
  assert.match(say("haan yahi hai", startFinder("hinglish").game!)!.say.caption, /25/);
  assert.ok(say("pathar", startRps("hinglish", 0).game!) && say("25", startNumber("hinglish", false, 17).game));
});
test("every city on the list can be played, however common its name is as a word", () => {
  for (const id of ["gaya", "puri", "una", "mau", "leh", "kota", "mandi", "satna", "sagar", "delhi", "newyork"].filter(isCityId)) assert.equal(playedCity(id), findCity(id), id);
  assert.equal(answerCity(startCity("hinglish", 1).game, "kal delhi ja raha hu", "hinglish"), null);
});
test("a game waits for one other sentence, and then it is over", async () => {
  const game = startCity("hinglish", 1).game;
  const once = waiting(game, "boss ne daanta");
  assert.equal(once?.id, "city");
  assert.equal(waiting(once, "bahut kaam hai"), null);
  assert.equal(waiting(game, "hmm sochne do"), game, "thinking does not count");
  const talk = session();
  await talk("city game khelte hain");
  await talk("aaj boss ne sabke saamne daanta", { say: "अरे, क्या बोला?", caption: "Arre, kya bola?" });
  await talk("bola kaam slow hai mera", { say: "ये तो बुरा लगा होगा।", caption: "Yeh toh bura laga hoga." });
  const after = await talk("kuch nahi", { say: "ठीक है, मैं यहीं हूँ।", caption: "Theek hai, main yahin hoon." });
  assert.equal(after.game, null);
  assert.doesNotMatch(after.caption, /sheher|nahi pata/i);
});
test("a wrong guess keeps the riddle open, talk does not", () => {
  const riddle: Game = { id: "shadow", hints: 0 };
  for (const x of ["कुत्ता", "क्या ये पेड़ है", "shayad ghadi hai", "is it a tree", "chaand"]) assert.equal(waiting(riddle, x), riddle, x);
  for (const x of ["kya hua", "boss ne daanta", "bahut kaam hai", "hello"]) assert.notEqual(waiting(riddle, x), riddle, x);
});
test("'let us talk about something else' ends the game", () => {
  for (const x of ["mujhe kuch aur baat karni hai", "ek baat puchhu tumse", "topic badlo", "can we talk about something else"]) assert.equal(say(x, startCity("hinglish", 1).game)?.say.caption, PLAIN[fromText(x, "hinglish") ?? "hinglish"].tell, x);
  assert.equal(LANG_IDS.filter((l) => !PLAIN[l].tell).length, 0);
});
test("fluent, formal Hindi is understood", () => {
  const plain = (x: string) => coach(x, { urge: structuredClone(NO_URGE), game: null, played: [], spoke: true }, "hi")?.say.caption ?? null;
  assert.ok(plain("धूम्रपान करने की तीव्र इच्छा हो रही है")?.startsWith(COACH.hi.first ?? "अरे"));
  assert.equal(plain("मैं सिगरेट लेने जा रहा था पर रास्ते से वापस आ गया"), PLAIN.hi.proud);
  for (const x of ["आप कौन हैं और क्या करते हैं", "अरे सुनो, मुझे कुछ और बात करनी थी तुमसे", "तुम्हारे साथ खेलने में मज़ा आया, चलो कुछ और बात करते हैं"]) assert.equal(plain(x), null, x);
});
