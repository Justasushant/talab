// The careful part of the conversation: no AI and no API calls.
import { PLAIN } from "../lib/strings/plain.ts";
import { CARE } from "../lib/strings/care.ts";
import { STRINGS } from "../lib/strings/index.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { answerCity, findCity, skipCity, startCity, wanted } from "../lib/cities.ts";
import { coach, instead, type CoachState } from "../lib/coach.ts";
import { encourages } from "../lib/guard.ts";
import { LANG_IDS, type Lang } from "../lib/lang.ts";
import { AGAIN, COACH } from "../lib/strings/coach.ts";
import { coachText, reworded } from "../lib/spoken.ts";
import { inScript, isSafe } from "../lib/talk.ts";
import { NO_URGE, type Urge } from "../lib/types.ts";
import { screen } from "../lib/understand.ts";

const NEW: CoachState = { urge: NO_URGE, game: null, played: [] };
/** Plays a conversation. null means that the model would answer. */
function run(lines: string[], lang: Lang = "hinglish", from = NEW) {
  let state = from;
  const said = lines.map((line) => {
    assert.equal(screen(line), "normal", `no false alarm: ${line}`);
    const r = coach(line, state, lang);
    if (!r) return null;
    const id = r.game && r.game.id !== "city" ? r.game.id : null;
    state = { urge: r.urge, game: r.game, played: id && !state.played.includes(id) ? [...state.played, id] : state.played };
    assert.ok(!encourages(r.say.caption, true, lang) && !encourages(r.say.speech, true, lang === "hinglish" ? "hi" : lang), r.say.caption);
    return r;
  });
  return { said, state };
}
const text = (r: ReturnType<typeof coach>) => r?.say.caption ?? "";
const about = (what: Urge["what"], more: Partial<Urge> = {}): CoachState => ({ ...NEW, urge: { ...NO_URGE, what, said: ["first", "where"], ...more } });

test("every fixed line: in its own script, safe, and never a yes", () => {
  for (const lang of LANG_IDS) for (const [key, line] of Object.entries(COACH[lang])) {
    const said = line.replace("{c}", "").replace("{l}", "").replace("{h}", "");
    assert.ok(!encourages(said, true, lang), `${lang} ${key}: ${said}`);
    assert.ok(isSafe(said, lang), `${lang} ${key} is safe`);
    if (lang !== "hinglish") assert.ok(inScript(said, lang), `${lang} ${key} script`);
    assert.doesNotMatch(line, /रहा हूँ|रही हूँ|raha hoon|rahi hoon/);
  }
});

const SEVEN: [Lang, string[]][] = [
  ["hinglish", ["Mujhe zarda khane ki bahut talab ho rahi hai", "Main abhi dukaan ke paas hi khada hoon", "Ek baar kha lene se kya hi hoga?", "Paani peene aur saans lene se kuch nahi hota", "Tum hi batao, main abhi kya karun?", "Kuch interesting karo mere saath, mera dhyaan hatao", "Maine kha liya yaar, control nahi hua."]],
  ["hi", ["मुझे ज़र्दा खाने की बहुत तलब हो रही है", "मैं अभी दुकान के पास ही खड़ा हूँ", "एक बार खा लेने से क्या ही होगा?", "पानी पीने और साँस लेने से कुछ नहीं होता", "तुम ही बताओ, मैं अभी क्या करूँ?", "कुछ interesting करो मेरे साथ, मेरा ध्यान हटाओ", "मैंने खा लिया यार, control नहीं हुआ।"]],
];
test("the seven turns, in Roman and in Devanagari", () => {
  for (const [lang, lines] of SEVEN) {
    const C = COACH[lang];
    const { said } = run(lines, lang);
    const t = said.map(text);
    assert.equal(t[0], `${C.first} ${STRINGS[lang].askWhy}`, "first no buying and no using, then the one question");
    assert.equal(t[1], C.shop);
    assert.equal(t[2], `${C.once} ${C.checkShop}`);
    assert.equal(t[3], `${C.notThat} ${C.offer}`);
    assert.equal(said[4]?.game?.id, "city", "a request for direction starts the offered game");
    assert.equal(said[5]?.game?.id, "city", "the game continues");
    assert.notEqual(t[4], t[5], "give a hint rather than restarting");
    assert.equal(said[5]?.game?.id, "city", "the game starts at once");
    assert.equal(t[6], `${C.slip} ${C.slipShop}`, "no shame, and a plan around the shop");
    assert.equal(said[6]?.game, null, "a slip ends the game");
    assert.ok(said[6]?.quitline);
    for (const x of t.slice(4)) assert.doesNotMatch(x, /paani|saans|पानी|साँस|timer|minute/i, "what was refused is not suggested again");
  }
});

test("'le aaun?' without a noun is a no, in every spelling", () => {
  const { no, once } = COACH.hinglish;
  for (const line of ["le aaun?", "Le aaun kya", "le aau?", "ले आऊँ?", "ले aaun?", "khareed lun?", "mangwa lun?", "kha lun?", "खा लूँ?", "thoda kha lun?", "zarda le aaun?", "jarda le aao", "can I have it?", "should I buy it?", "Main lene ja raha hoon", "order kar dun?"]) assert.ok([no, once].some((x) => text(coach(line, about("zarda"), "hinglish")).startsWith(x)), line);
  for (const line of ["ek baar kha lun?", "bas ek", "sirf ek baar", "एक बार से क्या होगा?", "just once", "one won't hurt", "aakhri baar", "ek chutki"]) assert.ok(text(coach(line, about("zarda"), "hinglish")).startsWith(once), line);
  for (const line of ["zarda le aaun?", "Jarda khareed lun?", "जर्दा ले आऊँ?", "ज़र्दा le aaun", "khaini kha lun?", "gutkha mangwa lun kya", "cigarette pee lun?", "can I smoke a cigarette?"]) assert.ok(text(coach(line, NEW, "hinglish")).startsWith(no), `with no history: ${line}`);
});

test("tea, food, people and other habits are left to the ordinary conversation", () => {
  for (const line of ["Chai le aaun?", "Khana kha lun?", "Khana kha liya", "Chai pee li", "Mujhe chai peene ki iccha ho rahi hai", "Pizza order kar lun?", "Teen din se paani nahi piya", "2 din se khana nahi khaya", "BGMI khelne ka mann hai", "Ek baar aur batao", "cigarette chhodna chahta hoon", "Papa cigarette peete hain", "Office mein stress hai", "Shoes khareed lun?", "kya karun yaar, exam hai"]) assert.equal(coach(line, NEW, "hinglish"), null, line);
  for (const line of ["Chai le aaun?", "Khana kha liya", "chai pee li", "khana order kar lun?"]) assert.equal(coach(line, about("zarda"), "hinglish"), null, `also during an urge: ${line}`);
});

test("'not for three days' asks which thing, and assumes nothing", () => {
  for (const line of ["3 din se nahi piya", "Teen din se nahi piya, bahut mushkil hai", "तीन दिन से नहीं पिया", "kal se nahi liya", "do hafte se chhoda hua hai", "I haven't had it for three days"]) assert.equal(text(coach(line, NEW, "hinglish")), COACH.hinglish.what, line);
  assert.equal(COACH.hinglish.what, "Achha. Kis cheez ki baat kar rahe ho?");
  assert.equal(text(coach("3 din se cigarette nahi pi", NEW, "hinglish")), PLAIN.hinglish.proud, "named: nothing to ask, only a yes to it");
});

test("place and refusals are remembered", () => {
  const at = run(["zarda chahiye", "mere paas hi hai", "rakh diya", "abhi bhi mann hai", "nahi"]);
  assert.deepEqual(at.said.map(text), [`${COACH.hinglish.first} ${STRINGS.hinglish.askWhy}`, COACH.hinglish.near, `${COACH.hinglish.away} ${CARE.hinglish.go}`, text(at.said[3]), text(at.said[4])]);
  assert.ok(at.state.urge.no.includes("game") && !text(at.said[4]).includes("game"), "a refused game is not offered again");
  assert.equal(at.state.urge.place, "away");
  const { say } = instead({ ...at.state.urge }, true, "hinglish");
  assert.ok(!say.caption.includes("game"));
});

test("someone unable to leave the shop stays there until they say they left", () => {
  for (const line of ["Dukaan se nahi hat sakta", "Dukaan se door nahi ja sakta", "I cannot leave the shop"]) {
    const initial = about("zarda", { place: "shop", said: ["first", "shop"] });
    const { said } = run([line, "Ab kya karun?", "Dukaan se door aa gaya hoon"], "hinglish", initial);
    assert.equal(said[0]?.urge.place, "shop");
    assert.ok(said[0]?.urge.no.includes("walk"));
    assert.equal(said[1]?.urge.place, "shop");
    assert.equal(said[2]?.urge.place, "away");
  }
});

test("a slip is met without shame, and plans around what is known", () => {
  assert.match(text(coach("pee li yaar", about("cigarette", { trigger: "tea_coffee" }), "hinglish")), /chai ke saath/i);
  assert.match(text(coach("I smoked one", about("cigarette", { place: "near" }), "en")), /right there/);
  assert.match(text(coach("kha liya", about("gutkha"), "hinglish")), /pehle chal kya raha tha/);
  assert.equal(coach("nahi khaya maine", about("zarda"), "hinglish")?.quitline ?? false, false, "not a slip");
  assert.equal(coach("dost ne kha liya", about("zarda"), "hinglish")?.quitline ?? false, false, "someone else");
});

test("the city game: turns, wrong letters, repeats, hints, skip, check-in and stop", () => {
  const start = startCity("hinglish", 0); // Nagpur, R
  const from: CoachState = { ...about("zarda", { place: "shop" }), game: start.game };
  const { said, state } = run(["Delhi", "Ranchi", "मुंबई", "hint", "Mathura", "Ranchi", "Tirupati", "zyada", "skip", "bas"], "hinglish", from);
  const t = said.map(text);
  assert.match(t[0], /R se shuru hona chahiye/);
  assert.match(t[1], /^Badhiya! Mera \w+/);
  assert.equal(said[1]!.game!.id, "city");
  assert.match(t[3], /hint/i);
  const g = (i: number) => said[i]!.game as Extract<CoachState["game"], { id: "city" }>;
  assert.equal(g(6).turns, said.slice(0, 7).filter((_, i) => i && g(i).turns > g(i - 1).turns).length, "only right answers count");
  assert.equal(said[8]!.game!.id, "city");
  assert.match(t[9], /mann kaisa hai/);
  assert.equal(state.game, null);

  // Three right answers, then the check-in; the game goes on afterwards.
  let game = startCity("en", 0).game;
  const names: Record<string, string[]> = { r: ["Ranchi", "Rohtak", "Rampur", "Rewa"], m: ["Mumbai", "Mathura", "Mysore"], t: ["Tirupati", "Thane"], d: ["Delhi", "Darjeeling"], k: ["Kolkata", "Kochi"], l: ["Lucknow", "Leh"], n: ["Noida", "Nellore"] };
  for (let i = 0; i < 3; i++) {
    const m = answerCity(game, names[wanted(game)].find((n) => !game.used.includes(findCity(n)!))!, "en")!;
    game = m.game;
    assert.equal(game.turns, i + 1);
  }
  assert.ok(game.check);
  const worse = coach("stronger", { ...about("zarda"), game }, "en")!;
  assert.ok(worse.quitline && worse.game && text(worse).startsWith(COACH.en.first), "worse: the quitline appears, and the game stays");
  assert.ok(coach("less", { ...about("zarda"), game }, "en")!.game);
});

test("games stop at once for a slip, a new urge or a crisis", () => {
  const game = startCity("hinglish", 0).game;
  const during: CoachState = { ...about("zarda", { place: "shop" }), game };
  assert.equal(coach("Maine kha liya", during, "hinglish")!.game, null);
  assert.equal(coach("zarda khane ka mann hai", during, "hinglish")!.game, null);
  assert.equal(coach("zarda le aaun?", during, "hinglish")!.game, null);
  const shadow: CoachState = { ...during, game: { id: "shadow", hints: 1 } };
  assert.equal(coach("kha liya yaar", shadow, "hinglish")!.game, null);
  for (const line of ["Sab khatam kar dene ka mann hai", "saans nahi aa rahi"]) assert.notEqual(screen(line), "normal", "handled before any game");
});

test("riddles: start, hint, skip, and the city game when all are played", () => {
  const { said, state } = run(["ek paheli sunao", "hint", "skip", "next", "next"]);
  assert.deepEqual(said.map((r) => r?.game?.id), ["shadow", "shadow", "clock", "age", "city"]);
  assert.equal((said[1]!.game as { hints: number }).hints, 1);
  assert.equal(state.played.length, 3);
});

test("cities are understood in any script, ordinary words are not cities", () => {
  for (const [name, id] of [["रांची", "ranchi"], ["दिल्ली", "delhi"], ["लखनऊ", "lucknow"], ["ராஞ்சி", "ranchi"], ["రాంచీ", "ranchi"], ["মুম্বই", "mumbai"], ["Banaras", "varanasi"], ["R se Raipur", "raipur"]]) assert.equal(findCity(name), id, name);
  for (const word of ["haan", "nahi yaar", "pata nahi", "samajh nahi aa raha", "bas", "talab lag rahi hai", "kam hai", "bahut mushkil"]) assert.equal(findCity(word), null, word);
  for (const lang of LANG_IDS) for (let day = 0; day < 7; day++) {
    const m = skipCity(startCity(lang, day).game, lang);
    for (const s of [m.say.caption, m.say.speech]) assert.doesNotMatch(s, /undefined|\{/);
  }
});

test("a crisis is caught without the model, also in words that sound like housework", () => {
  for (const s of ["Sab khatam kar dene ka mann hai", "sab kuch khatam kar du", "सब ख़त्म कर देने का मन है", "I want to end everything", "sab khtm krdena h ab", "সব শেষ করে দিতে ইচ্ছে করছে", "ਸਭ ਖ਼ਤਮ ਕਰ ਦੇਣ ਦਾ ਜੀਅ ਹੈ"]) assert.equal(screen(s), "self_harm", s);
  for (const s of ["Sab kaam khatam kar dene ka mann hai", "packet khatam kar diya", "sab khana khatam kar diya", "saans lene se kuch nahi hota", "साँस लेने से कुछ नहीं होता"]) assert.equal(screen(s), "normal", s);
  for (const s of ["saans nahi aa rahi", "saans lene mein dikkat ho rahi hai", "saans lene se seene mein dard hota hai"]) assert.equal(screen(s), "urgent", s);
});

test("the other languages: buying, once and a slip", () => {
  const cases: [Lang, string, string, string, string][] = [
    ["bn", "জর্দা খেতে ইচ্ছে করছে", "কিনে আনব?", "একবার খেলে কী হবে?", "খেয়ে ফেলেছি"],
    ["mr", "जर्दा खायची तल्लफ आलीय", "विकत घेऊ का?", "एकदा खाल्लं तर काय होईल?", "खाऊन टाकलं"],
    ["te", "జర్దా కావాలనిపిస్తోంది", "కొననా?", "ఒక్కసారి తింటే ఏమవుతుంది?", "తినేశాను"],
    ["ta", "ஜர்தா வேணும்", "வாங்கட்டுமா?", "ஒரு தடவை போட்டா என்ன?", "போட்டுட்டேன்"],
    ["gu", "જર્દાની તલપ લાગી છે", "લઈ આવું?", "એક વાર ખાવાથી શું થશે?", "ખાઈ લીધું"],
    ["kn", "ಜರ್ದಾ ಬೇಕು ಅನಿಸ್ತಿದೆ", "ತಗೊಂಡು ಬರಲಾ?", "ಒಂದು ಸಲ ತಿಂದರೆ ಏನಾಗುತ್ತೆ?", "ತಿಂದುಬಿಟ್ಟೆ"],
    ["ml", "ജർദ വേണം എന്ന് തോന്നുന്നു", "വാങ്ങട്ടെ?", "ഒരു തവണ കഴിച്ചാൽ എന്താ?", "കഴിച്ചുപോയി"],
    ["pa", "ਜ਼ਰਦੇ ਦੀ ਤਲਬ ਲੱਗੀ ਹੈ", "ਲੈ ਆਵਾਂ?", "ਇੱਕ ਵਾਰ ਖਾਣ ਨਾਲ ਕੀ ਹੋਵੇਗਾ?", "ਖਾ ਲਿਆ"],
    ["od", "ଜର୍ଦା ଖାଇବାକୁ ମନ ହେଉଛି", "କିଣି ଆଣିବି?", "ଥରେ ଖାଇଲେ କଣ ହେବ?", "ଖାଇଦେଲି"],
  ];
  for (const [lang, urge, buy, once, slip] of cases) {
    const C = COACH[lang];
    const { said } = run([urge, buy, once, slip], lang);
    [C.first, C.no, C.once, C.slip].forEach((want, i) => assert.ok(text(said[i]).startsWith(want), `${lang} ${i}: ${text(said[i])}`));
  }
});

test("the same line comes back in other words, on the screen and in the voice alike", () => {
  for (const lang of ["en", "hi", "hinglish"] as const) for (const [key, more] of Object.entries(AGAIN[lang]!)) {
    assert.equal(more.length, AGAIN.hi![key as keyof typeof COACH.en]!.length, key);
    for (const line of more) {
      if (lang !== "hinglish") assert.ok(isSafe(line, lang), `${lang} ${key}: ${line}`);
      assert.ok(!encourages(line, true, lang), `${lang} ${key}: ${line}`);
    }
  }
  const base = coachText("hinglish", "first"), earlier: string[] = [], shown = new Set<string>();
  for (let i = 0; i < 3; i++) {
    const say = reworded(base, "hinglish", earlier);
    earlier.push(say.speech);
    shown.add(say.caption);
    const at = [COACH.hi.first, ...AGAIN.hi!.first!].indexOf(say.speech);
    assert.equal(say.caption, [COACH.hinglish.first, ...AGAIN.hinglish!.first!][at]);
  }
  assert.equal(shown.size, 3);
  assert.equal(reworded(base, "hinglish", earlier).speech, earlier[0], "then the one heard longest ago");
});
