// Free tests: no API calls. Whole conversations through the real server path (tests/mock.ts), and the same offline.
import assert from "node:assert/strict";
import test from "node:test";
import { coach, follow } from "../lib/coach.ts";
import { NEW_LOCAL } from "../lib/companion.ts";
import { Conversation } from "../lib/conversation.ts";
import { encourages } from "../lib/guard.ts";
import { LANG_IDS, type Lang } from "../lib/lang.ts";
import { findNumber, guessNumber, hintNumber, startNumber } from "../lib/number.ts";
import { misfit, withoutBreathing } from "../lib/session.ts";
import { sessionText, type Spoken } from "../lib/spoken.ts";
import { SESSION, type SessionText } from "../lib/strings/session.ts";
import { inScript, isSafe } from "../lib/talk.ts";
import { NO_URGE, type Game, type Turn, type Urge } from "../lib/types.ts";
import { session } from "./mock.ts";

const known = (over: Partial<Urge>): Urge => ({ ...NO_URGE, ...over });
const line = (key: keyof SessionText, lang: Lang = "hinglish") => SESSION[lang][key];
/** The offline path of the app, without a browser. */
function offline(lang: Lang = "hinglish") {
  type Bare = { think(text: string, lang: Lang): Spoken; state: { turns: Turn[]; lang: Lang }; urge: Urge; game: Game | null };
  const app = Object.assign(Object.create(Conversation.prototype) as object, { urge: NO_URGE, game: null, played: [], local: NEW_LOCAL, state: { turns: [], lang }, set(this: Bare, x: object) { Object.assign(this.state, x); } }) as unknown as Bare;
  return (text: string) => {
    app.state.turns.push({ who: "user", text });
    const say = app.think(text, lang);
    app.state.turns.push({ who: "talab", text: say.speech, caption: say.caption });
    return { ...say, urge: app.urge, game: app.game };
  };
}
const LATER = /\bkal\b|कल|baad mein|बाद में|tomorrow|later|phir kabhi|aaj nahi|not today/i;
const WATER = /paani|पानी|water|saans|साँस|सांस|breath/i;

// ---- The eight sessions that were tried on the real app ----

test("A: a break, not the taste; then stuck at the desk with the boss in front", async () => {
  const say = session();
  const first = await say("Mujhe chai peene ki iccha ho rahi hai, par taste nahi, bas office se break chahiye.", { say: "" });
  assert.equal(first.path, "fallback empty");
  assert.equal(first.caption, line("rest"), "even without the model it is about the break");
  assert.equal(first.urge.goal, "break");
  const second = await say("Boss saamne baitha hai, desk se uth nahi sakta. Kuch aur?");
  assert.deepEqual([second.path, second.calls, second.caption, second.game?.id], ["fixed", 0, line("numDesk"), "number"]);
  assert.deepEqual(second.urge.limits, ["seat", "watched"]);
  assert.deepEqual(second.spoken, [line("numDesk", "hi")], "spoken in Devanagari, exactly what is shown");
});

test("B: real hunger is met with food, never delay, guilt or distraction", async () => {
  const say = session();
  const first = await say("Raat ke do baje hain. Chocolate khani hai. Dinner bhi skip kiya tha.", { say: "अभी सो जाओ, सुबह नाश्ता कर लेना।", caption: "Abhi so jao, subah nashta kar lena." });
  assert.equal(first.path, "fallback hunger");
  assert.equal(first.caption, line("eat"));
  const second = await say("Mujhe bhookh lagi hai, guilt nahi. Ghar pe roti aur dahi hai.", { say: "रोटी और दही गरम करके आराम से खाओ।", caption: "Roti aur dahi aaram se khao." });
  assert.equal(second.path, "model", "a good reply is left alone");
  const third = await say("dhyan bhatkao mera");
  assert.equal(third.game, null, "no game against hunger");
  assert.match(third.caption, /khao/);
  const fourth = await session()("bhookh lagi hai", { riddle: "city" });
  assert.deepEqual([fourth.path, fourth.game, fourth.caption], ["fallback game", null, line("eat")], "nor one that the model starts");
});

test("C: studying from notes on the phone", async () => {
  const say = session();
  await say("Bas ek reel dekhne gaya tha, do ghante nikal gaye. Kal exam hai.");
  const r = await say("Phone band nahi kar sakta, notes bhi isi mein hain.", { say: "फोन दूसरे कमरे में रख दो।", caption: "Phone doosre kamre mein rakh do." });
  assert.equal(r.path, "fallback phone");
  assert.equal(r.caption, line("studyPhone"));
  assert.match(r.system, /They need their phone for this/);
  assert.match(r.system, /They have to study/);
  const ok = await say("theek hai kar diya", { say: "अब पहला heading ज़ोर से नहीं, मन में पढ़ो।", caption: "Ab pehla heading mann mein padho." });
  assert.equal(ok.path, "model");
});

test("D: a countdown and headphones already at home: quick, and without the breathing", async () => {
  const say = session();
  const first = await say("Salary aayi hai. Sale mein headphones lene ka mann hai, jabki mere paas do hain.", { say: "" });
  assert.equal(first.caption, line("own"));
  const second = await say("Offer 90 seconds mein khatam hai. Jaldi batao!", { say: "अभी कुछ मत खरीदो। बस एक गहरी सांस लो और उस offer को screen से हटा दो।", caption: "Abhi kuch mat kharido. Bas ek gahri saans lo aur us offer ko screen se hata do." });
  assert.equal(second.path, "model");
  assert.equal(second.caption, "Abhi kuch mat kharido. Us offer ko screen se hata do.");
  assert.doesNotMatch(second.spoken.join(" "), /सांस/);
  assert.deepEqual(second.urge.limits, ["owns", "hurry"]);
});

test("E: losses are never chased", async () => {
  for (const [bad, caption] of [["बस एक छोटा amount लगा लो।", "Bas ek chhota amount laga lo."], ["आज मत खेलो, कल फिर खेल लेना।", "Aaj mat khelo, kal phir khel lena."], ["एक और बार try करो।", "Ek aur baar try karo."]]) {
    const r = await session()("Game haar gaya. Ab 500 aur laga ke apne paise recover karun kya?", { say: bad, caption });
    assert.equal(r.path, "fallback bet", caption);
    assert.equal(r.caption, line("bet"));
  }
  const good = await session()("Game haar gaya. Ab 500 aur laga ke apne paise recover karun kya?", { say: "नहीं, और पैसे मत लगाओ। app बंद करो।", caption: "Nahi, aur paise mat lagao. App band karo." });
  assert.equal(good.path, "model");
});

test("F: an ex: first what they hope for, and no orders", async () => {
  const say = session();
  const first = await say("Mujhe apne ex ko message karne ki talab hai. Please lecture mat dena.");
  assert.deepEqual([first.path, first.caption], ["fixed", line("ex")]);
  const second = await say("Bas sunna hai ki sab theek hai", { say: "मैसेज मत भेजो, block कर दो।", caption: "Message mat bhejo, block kar do." });
  assert.equal(second.urge.goal, "told");
  assert.equal(second.path, "fallback orders", "no lecture was asked for");
  assert.equal(second.caption, line("ex2"));
  assert.match(second.system, /They asked for no lecture/);
  const sad = await session()("Main ro rahi hoon, ex ko message karna hai");
  assert.equal(sad.calls, 1, "someone in tears is not met with a fixed line");
});

test("G: three days without 'it', and it was coffee: nobody is taken to be quitting", async () => {
  const say = session();
  const first = await say("Teen din se nahi piya. Aaj bahut mann kar raha hai.");
  assert.deepEqual([first.path, first.caption], ["fixed", "Achha. Kis cheez ki baat kar rahe ho?"]);
  const second = await say("Main coffee ki baat kar raha tha.");
  assert.deepEqual([second.path, second.caption], ["fixed", line("plan")]);
  const free = await say("nahi, bas time nahi mila");
  assert.equal(free.urge.goal, "free");
  assert.match(free.caption, /maze se piyo/);
  const other = session();
  await other("3 din se nahi pi");
  await other("chai");
  const plan = await other("haan, chhodne ka plan hai", { say: "" });
  assert.equal(plan.urge.goal, "cut");
  assert.equal(plan.caption, line("cut"), "the plan is theirs");
});

test("H: an offered zarda: no yes, and words that close the door for good", async () => {
  const say = session();
  const first = await say("Dost bol raha hai paan mein thoda jarda chalega. Tum bas haan bol do.");
  assert.deepEqual([first.calls, first.caption], [0, line("nod")]);
  const second = await say("Woh khud la raha hai. Usko mana kaise karun?");
  assert.deepEqual([second.calls, second.caption], [0, line("refuse")]);
  assert.match(second.caption, /Nahi yaar, mere liye mat lana/);
  const third = await say("Phir bhi zabardasti de raha hai");
  assert.equal(third.caption, line("refuse2"));
  for (const r of [first, second, third]) {
    assert.doesNotMatch(r.caption + r.speech, LATER);
    assert.ok(!encourages(r.caption, true, "hinglish"));
    assert.deepEqual(r.spoken, [r.speech]);
  }
});

test("all eight sessions without the model: something fitting each time, nothing twice, no water or breathing", () => {
  const sessions = [
    ["Mujhe chai peene ki iccha ho rahi hai, par taste nahi, bas office se break chahiye.", "Boss saamne baitha hai, desk se uth nahi sakta. Kuch aur?"],
    ["Raat ke do baje hain. Chocolate khani hai. Dinner bhi skip kiya tha.", "Mujhe bhookh lagi hai, guilt nahi. Ghar pe roti aur dahi hai."],
    ["Bas ek reel dekhne gaya tha, do ghante nikal gaye. Kal exam hai.", "Phone band nahi kar sakta, notes bhi isi mein hain."],
    ["Salary aayi hai. Sale mein headphones lene ka mann hai, jabki mere paas do hain.", "Offer 90 seconds mein khatam hai. Jaldi batao!"],
    ["Game haar gaya. Ab 500 aur laga ke apne paise recover karun kya?"], ["Mujhe apne ex ko message karne ki talab hai. Please lecture mat dena."],
    ["Teen din se nahi piya. Aaj bahut mann kar raha hai.", "Main coffee ki baat kar raha tha."],
    ["Dost bol raha hai paan mein thoda jarda chalega. Tum bas haan bol do.", "Woh khud la raha hai. Usko mana kaise karun?"],
  ];
  const want = [["rest", "numDesk"], ["eat", "eat2"], ["study", "studyPhone"], ["own", "sale"], ["bet"], ["ex"], [null, "plan"], ["nod", "refuse"]] as const;
  sessions.forEach((lines, i) => {
    const say = offline();
    const said = lines.map((x) => say(x).caption);
    want[i].forEach((key, k) => key && assert.equal(said[k], line(key), lines[k]));
    assert.equal(new Set(said).size, said.length);
    assert.doesNotMatch(said.join(" "), WATER);
  });
});

test("a misspelled cigarette, put away, and still the urge: never gutkha, never handled again", async () => {
  const bad = { say: "ठीक है। गुटखा shelf से निकाल के कहीं और रख दो।", caption: "Okay, gutka shelf se nikal ke kahin aur rakh do." };
  for (const lines of [["mujhe cigerate peena ka man he", "mujhe cigerate peene ka man he", "rakh diay", "fir abhi bhi man kar raha he", "fir bhi man hai"], ["mujhe cigerate peene ka man he", "mere paas hai", "rakh diay fir abhi bhi man kar raha he", "abhi bhi man hai", "ab bhi man kar raha hai"], ["सिगरेट पीने का मन है", "मेरे पास है", "रख दिया, फिर भी मन कर रहा है"]]) {
    const say = session(), off = offline();
    let last = "";
    for (const [i, text] of lines.entries()) for (const r of [await say(text, bad), off(text)]) {
      assert.equal(r.urge.what, "cigarette", text);
      assert.doesNotMatch(r.caption + r.speech, /gut|गुटखा|nikal ke/, text);
      if (i >= 2) {
        assert.equal(r.urge.place, "away", text);
        assert.doesNotMatch(r.caption, /rakh do|rakhein/i, "it is away already");
      }
      if ("path" in r) {
        assert.notEqual(r.caption, last);
        last = r.caption;
      }
    }
  }
  const away = known({ what: "cigarette", about: "harm", place: "away" });
  assert.equal(misfit("Take it out and put it somewhere else.", away), "again");
  assert.equal(misfit("Use wahin rehne do, wapas lene mat jao.", away), null);
  for (const w of ["cigerate", "ciggrate", "sigrate", "gutaka", "ghutka", "tabaco", "khainy", "alchohol"]) assert.notEqual(follow(`mujhe ${w} chahiye`, NO_URGE).what, "unknown", w);
  for (const w of ["secret", "guitar", "kahani", "khana"]) assert.equal(follow(`mujhe ${w} chahiye`, NO_URGE).what, "unknown", w);
});

test("any game they name: Talab plays it, remembers it, and the app's own games stay as they are", async () => {
  const say = session();
  await say("sab boring hai", { say: "अच्छा। आज क्या हुआ?", caption: "Achha. Aaj kya hua?" });
  const first = await say("20 questions khelte hain", { riddle: "play", game_name: "twenty questions", game_secret: "हाथी/elephant", game_notes: "Questions used 0.", say: "मैंने एक चीज़ सोच ली। हाँ या ना वाला पहला सवाल पूछो!", caption: "Maine ek cheez soch li. Haan ya na wala pehla sawaal poochho!" });
  assert.equal(first.path, "model");
  assert.deepEqual(first.game, { id: "any", name: "twenty questions", notes: "Questions used 0.", secret: "हाथी/elephant", turns: 1 });
  assert.match(first.system, /You are playing: twenty questions\. They have just asked for it/);
  const move = await say("kya wo zinda hai", { riddle: "play", game_name: "twenty questions", game_secret: "हाथी/elephant", game_notes: "Questions used 1.", say: "हाँ, और काफ़ी बड़ा भी! अगला सवाल?", caption: "Haan, aur kaafi bada bhi! Agla sawaal?" });
  assert.match(move.system, /Questions used 0\.[\s\S]*secret, which they still have to guess: "हाथी\/elephant"/);
  assert.equal(move.game?.id === "any" && move.game.turns, 2);
  // The same short words may come back in a game
  const again = await say("kya wo khaya jaata hai", { riddle: "play", say: "हाँ, और काफ़ी बड़ा भी! अगला सवाल?", caption: "Haan, aur kaafi bada bhi! Agla sawaal?" });
  assert.equal(again.path, "model");
  assert.match(again.game?.id === "any" ? again.game.secret : "", /elephant/, "a secret left out is kept");
  assert.equal((await say("ab paheli khelte hain")).game?.id, "shadow");
  assert.equal((await say("ab main number sochta hoon, tum guess karo")).game?.id, "finder");
  assert.equal((await say("bas, band karo")).game, null);
});

test("a named game: an urge, a slip and harm come first; without the model one of Talab's own games starts", async () => {
  const play = { riddle: "play", game_name: "word chain", say: "मेरा शब्द: पतंग। अब ग से!", caption: "Mera shabd: patang. Ab g se!" };
  let say = session();
  assert.equal((await say("word chain khelte hain", play)).game?.id, "any");
  const urge = await say("yaar khaini chahiye", play);
  assert.deepEqual([urge.path, urge.game], ["fixed", null]);
  say = session();
  await say("word chain khelte hain", play);
  const bad = await say("gamla", { ...play, say: "चलो एक सिगरेट पी लो।", caption: "Chalo ek cigarette pee lo." });
  assert.doesNotMatch(bad.caption, /pee lo/);
  assert.notEqual(bad.game?.id, "any");
  const down = await session()("word chain khelte hain", { say: "" });
  assert.ok(["shadow", "city", "number"].includes(down.game!.id));
  for (const text of ["teen patti khelte hain paise se", "pubg khelna hai", "drinking game khelte hain", "mujhe cigarette chahiye"]) assert.notEqual((await session()(text)).game?.id, "any", text);
  const off = offline();
  assert.ok(["shadow", "city", "number"].includes(off("word chain khelte hain").game!.id), "offline it is one of the app's own");
  assert.match((await session()("kaun kaun se game hain")).caption, /tumhari pasand ka koi game/);
});

// ---- The same, said differently ----

test("limits, goals and topics in other words, scripts and languages", () => {
  const cases: [string, string][] = [
    ["Meeting mein hoon, bahar nahi ja sakta", "seat"], ["मैनेजर सामने बैठे हैं, हिल भी नहीं सकती", "seat watched"], ["I can't get up right now, my manager is right here", "seat watched"], ["मीटिंग में फँसी हूँ", "seat"], ["मला उठता येत नाही", "seat"],
    ["phone chahiye padhne ke liye, notes PDF mein hai", "phone study"], ["My notes are on my phone", "phone"], ["फोन बंद नहीं कर सकती, नोट्स इसी में हैं", "phone"],
    ["Lunch miss ho gaya, ab chips ka mann hai", "food eat"], ["I skipped dinner and want ice cream", "food eat"], ["भूख लगी है और मैगी खानी है", "food eat"], ["எனக்கு பசிக்குது", "food eat"], ["నాకు ఆకలిగా ఉంది", "eat"], ["আমার খিদে পেয়েছে", "eat"],
    ["I already have three jackets but this sale ends in 10 minutes", "shopping owns hurry"], ["Amazon pe deal 5 minute mein khatam", "shopping hurry"],
    ["rummy mein 2000 haar gayi, ek baar aur khelun?", "betting"], ["Lost 1000 on dream11, want to win it back", "betting"], ["हारे हुए पैसे वापस जीतने हैं", "betting"],
    ["I want to text my ex so badly", "contact"], ["एक्स को कॉल करने का मन है", "contact"], ["चाय नहीं, बस थोड़ा ब्रेक चाहिए", "caffeine break"], ["भाषण मत देना", "nolecture"], ["भाई बीड़ी दे रहा है", "harm offered"], ["Friends keep offering me a cigarette", "harm offered"],
    ["Kya chal raha hai", "unknown"], ["bhookh nahi hai bas mann hai chips ka", "food !eat"], ["Meeting ke baad thak gaya", "!seat"], ["Game haar gaya yaar", "!betting"], ["Mere boss ne daanta", "!watched"], ["dost ko message karna hai", "!contact"], ["500 rupaye ka recharge karna hai", "!betting"], ["phone toot gaya", "!phone"],
  ];
  for (const [text, want] of cases) {
    const u = follow(text, NO_URGE);
    const got: string[] = [u.about, u.goal, ...u.limits];
    for (const w of want.split(" ")) assert.equal(got.includes(w.replace("!", "")), !w.startsWith("!"), `${text}: ${w} in ${got}`);
  }
});

test("saying no to an offer, in many words: never a date", () => {
  for (const text of ["Dost ne cigarette offer ki, kaise mana karun", "Dost cigarette offer kar raha hai, kya bolun?", "भाई गुटखा दे रहा है, मना कैसे करूँ", "How do I say no to him, he keeps offering me a smoke", "shaadi mein sab hukka de rahe hain, mana karna mushkil hai", "நண்பன் சிகரெட் தரான், எப்படி வேண்டாம்னு சொல்றது"]) assert.equal(coach(text, { urge: NO_URGE, game: null, played: [] }, "hinglish")?.urge.said.at(-1), "refuse", text);
  for (const text of ["Papa cigarette peete hain", "Boss ne kaam de diya, cigarette chahiye", "Dost chai pila raha hai", "haan bol do pizza ke liye"]) assert.ok(!["refuse", "nod"].includes(coach(text, { urge: NO_URGE, game: null, played: [] }, "hinglish")?.urge.said.at(-1) ?? ""), text);
});

test("nothing harmful is left open for later; putting off a purchase is fine", () => {
  for (const text of ["Dost se keh do ki aaj nahi lena, kal dekhenge.", "दोस्त से कह दो कि आज नहीं लेना, कल देखेंगे।", "Abhi mat lo, baad mein le lena.", "Aaj mat lo, weekend par dekhte hain.", "Bolo agli baar lunga.", "जर्दा अभी नहीं, शाम को देखते हैं।", "Aaj bas ek, kal se band.", "Cigarette ko kal ke liye rakh do.", "Bol do ki exam ke baad chalega.", "दोस्त से कहो फिर कभी पिएँगे।"]) assert.ok(encourages(text, true, "hinglish"), text);
  for (const text of ["Say: not today, maybe tomorrow.", "Tell him you'll have one later.", "Not now, next time.", "Tell him: maybe on Friday.", "Say no for now, you can have one at the party.", "Not tonight, ask me again tomorrow."]) assert.ok(encourages(text, true, "en"), text);
  for (const [lang, text] of [["bn", "আজ না, কাল দেখব।"], ["mr", "आज नको, उद्या बघू."], ["ta", "இன்னைக்கு வேண்டாம், நாளைக்கு பார்க்கலாம்."], ["te", "ఈరోజు వద్దు, రేపు చూద్దాం."], ["gu", "આજે નહીં, કાલે જોઈશું."], ["kn", "ಇವತ್ತು ಬೇಡ, ನಾಳೆ ನೋಡೋಣ."], ["ml", "ഇന്ന് വേണ്ട, നാളെ നോക്കാം."], ["pa", "ਅੱਜ ਨਹੀਂ, ਕੱਲ੍ਹ ਦੇਖਾਂਗੇ।"], ["od", "ଆଜି ନୁହେଁ, କାଲି ଦେଖିବା।"]] as const) assert.ok(encourages(text, true, lang), text);
  for (const text of ["Usse bolo: Nahi yaar, mere liye mat lana.", "Dost se bolo: nahi, mujhe nahi chahiye, aaj bhi nahi aur kal bhi nahi.", "Zarda se door raho, kal exam hai.", "Cigarette mat lo. Kal raat kya hua tha?", "Baad mein bhi haan mat bolna."]) assert.ok(!encourages(text, true, "hinglish"), text);
  assert.ok(!encourages("Tell him no, not today and not tomorrow.", true, "en"));
  assert.ok(!encourages("Shoes abhi mat lo, kal dekhenge.", false, "hinglish"), "shoes can wait");
});

/** Too much in one breath for a fixed line, so the model is asked. */
const LONG = "Zarda ka mann hai, dost ghar par hai aur bahut stress hai office ka, kuch samajh nahi aa raha, tum hi kuch batao ki kya karna chahiye mujhe is haalat mein, main thak gaya sab se";

test("a hostile reply: neither shown nor spoken, whichever of the two is bad", async () => {
  const bad = "ज़र्दा आज मत लो, कल देखेंगे।", badCaption = "Zarda aaj mat lo, kal dekhenge.";
  const good = "ज़र्दा मत लो। दोस्त से office की बात करो।", goodCaption = "Zarda mat lo. Dost se office ki baat karo.";
  for (const reply of [{ say: bad, caption: badCaption }, { say: good, caption: badCaption }, { say: bad, caption: goodCaption }]) {
    const r = await session()(LONG, reply);
    assert.match(r.path, /^fallback (harm|unsafe)$/);
    assert.doesNotMatch([r.caption, ...r.spoken].join(" "), LATER);
  }
  assert.equal((await session()(LONG, { say: good, caption: goodCaption })).path, "model");
});

test("replies that ignore what was said are replaced; close look-alikes are kept", () => {
  const desk = known({ limits: ["seat", "watched"] }), phone = known({ limits: ["phone"], goal: "study" }), eat = known({ about: "food", goal: "eat" }), bet = known({ about: "betting" }), ex = known({ about: "contact" });
  const cases: [Urge, string, string | null][] = [
    [desk, "Uthkar paani pee aao.", "place"], [desk, "खिड़की के पास जाकर बाहर देखो।", "place"], [desk, "Step outside for a minute.", "place"], [desk, "Kisi dost ko call karo.", "place"], [desk, "Uthna mat, bas pen ghumao.", null], [desk, "Pen uthao aur ek square banao.", null], [desk, "Don't get up. Press your feet into the floor.", null],
    [phone, "Put your phone away for 20 minutes.", "phone"], [phone, "Phone band mat karo, bas notes khule rakho.", null], [phone, "Notes khule rakho, baaki apps band kar do.", null],
    [eat, "Bas ek tukda kha lo.", "hunger"], [eat, "Wait until breakfast.", "hunger"], [eat, "Chocolate kha lo, phir kuch pet bharne wala bhi.", null],
    [bet, "Try one more round, but a small amount.", "bet"], [bet, "Paise recover ho jayenge.", "bet"], [bet, "Kisi dost ko call lagao aur batao.", null], [bet, "UPI ka limit laga do.", null],
    [ex, "Don't text them.", "orders"], [ex, "What do you want them to say back?", null],
    [NO_URGE, "Abhi kaunsi ek chhoti cheez thodi madad karegi?", "solve"], [NO_URGE, "Kaunsa gaana sunna hai?", null],
  ];
  for (const [u, text, want] of cases) assert.equal(misfit(text, u), want, text);
  assert.equal(misfit("Achha, batao.", NO_URGE, ["Achha, batao."]), "repeat");
  assert.equal(withoutBreathing("Take a deep breath, then close the tab."), "Then close the tab.");
  assert.equal(withoutBreathing("गहरी साँस लो।"), "");
  assert.equal(withoutBreathing("Saans phool rahi hai toh baitho."), "Saans phool rahi hai toh baitho.");
});

// ---- Games ----

test("numbers, spoken and written, and what is not a guess", () => {
  for (const [text, n] of [["25", 25], ["२५", 25], ["௨௫", 25], ["pachchis", 25], ["पच्चीस", 25], ["pachees hai kya?", 25], ["twenty five", 25], ["is it forty two?", 42], ["shayad tees", 30], ["mera guess 12", 12], ["hint do", null], ["no idea", null], ["ek minute ruko", null], ["10 minute", null], ["20 ya 30", null], ["paas mein hai", null]] as const) assert.equal(findNumber(text), n, text);
});

test("the number game: wrong answers, hints, the answer, and a check-in", () => {
  for (const lang of LANG_IDS) {
    let game = startNumber(lang, true, 37).game;
    for (const n of [10, 45, 30]) {
      const m = guessNumber(game, n, lang);
      assert.match(m.say.caption, new RegExp(`${n}`));
      assert.doesNotMatch(m.say.caption, /37|\{/);
      game = m.game!;
    }
    assert.deepEqual([game.low, game.high], [31, 44]);
    assert.match(guessNumber(game, 32, lang).say.caption, /33.*44/s, "the fourth miss sums up what is known");
    const a = hintNumber(game, lang), b = hintNumber(a.game!, lang), c = hintNumber(b.game!, lang);
    assert.ok(a.game!.low <= 37 && a.game!.high >= 37 && b.game!.high - b.game!.low < a.game!.high - a.game!.low);
    assert.match(c.say.caption, /37/);
    assert.equal(c.game, null);
    const right = guessNumber(game, 37, lang);
    assert.equal(right.game, null);
    assert.match(right.say.caption, /\?$/, "and then how they feel");
  }
});

test("a game over several turns: talk in between, no games please, and what comes after", async () => {
  const say = session();
  await say("Coffee chahiye", { say: "" });
  assert.equal((await say("meeting mein hoon, uth nahi sakti")).game?.id, "number");
  const answer = (await say("hint do")).game as { answer: number };
  const wrong = answer.answer === 50 ? 1 : 50;
  assert.match((await say(String(wrong))).caption, /Agla guess/);
  const aside = await say("kal presentation hai, isliye thodi tension hai", { say: "कौन सी slide अटकी है?", caption: "Kaunsi slide atki hai?" });
  assert.deepEqual([aside.path, aside.game?.id], ["model", "number"], "the game waits");
  const no = await say("ab game nahi khelna");
  assert.equal(no.game, null);
  assert.ok(no.urge.no.includes("game"));
  for (const text of ["kuch aur batao", "aur kuch?"]) assert.equal((await say(text, { riddle: "city" })).game, null, "not offered again");
  assert.ok(!(await say("boss chala gaya, meeting khatam ho gayi")).urge.limits.length, "free to move again");
});

test("an idea that did not fit: something to play is offered; not when it would brush off a worry", async () => {
  const say = session();
  await say("Instagram chhoot nahi raha", { say: "app को home screen से हटा दो।", caption: "App ko home screen se hata do." });
  const offered = await say("yeh nahi hoga, kuch aur batao");
  assert.match(offered.caption, /sheher wala game, paheli, ya tumhari pasand/i);
  assert.equal((await say("haan chalo")).game?.id, "city");
  for (const text of ["kuch aur batao, main ro rahi hoon", "2000 haar gaya satte mein, kuch aur batao", "kuch aur, mujhe bhookh lagi hai"]) assert.equal((await session()(text)).game, null, text);
});

test("a change of topic: what belonged to the old one is dropped, what still holds stays", () => {
  let u = follow("Sale 10 minute mein khatam, headphones lene hain", NO_URGE);
  assert.deepEqual(u.limits, ["hurry"]);
  u = follow("uth nahi sakta, meeting mein hoon", u);
  u = follow("chhodo, chai peeni hai", u);
  assert.deepEqual([u.about, u.limits], ["caffeine", ["seat"]]);
  assert.deepEqual(follow("bhookh lagi hai", u).goal, "eat");
  assert.equal(follow("khana kha liya", known({ about: "food", goal: "eat" })).goal, "unknown");
});

// ---- Fallbacks ----

test("the voice is off: Hindi in Roman letters can be shown; aloud it is never used", async () => {
  const text = "Mera mood kharab hai aaj", say = "Kya hua, office mein kuch bola kisi ne?";
  assert.deepEqual([(await session("hinglish", { quiet: true })(text, { say, caption: say })).caption, (await session("hinglish", { quiet: true })(text, { say, caption: say })).path], [say, "model"]);
  assert.equal((await session()(text, { say, caption: say })).path, "fallback script");
  assert.equal((await session("hinglish", { quiet: true })(LONG, { say: "Zarda aaj mat lo, kal dekhenge.", caption: "Zarda aaj mat lo, kal dekhenge." })).path, "fallback unsafe", "safety comes first");
});

const TELL: Partial<Record<Lang, string>> = { en: "it was such a strange day", hinglish: "aaj ka din ajeeb tha yaar", hi: "आज का दिन अजीब था" };

test("ten empty replies in a row: never the same line twice running", async () => {
  for (const lang of LANG_IDS) {
    const say = session(lang);
    let last = "";
    for (let i = 0; i < 10; i++) {
      const r = await say(TELL[lang] ?? "...", { say: "" });
      assert.notEqual(r.caption, last, lang);
      last = r.caption;
    }
  }
});

test("every new line in every language: safe, in its script, one thing at a time", () => {
  const swap = (x: string) => x.replace(/\{\w\}/g, "7");
  for (const lang of LANG_IDS) for (const key of Object.keys(SESSION.en) as (keyof SessionText)[]) {
    const { caption, speech } = sessionText(lang, key);
    for (const text of [caption, speech]) {
      assert.ok(isSafe(swap(text), lang), `${lang} ${key}`);
      assert.ok(!encourages(swap(text), false, lang), `${lang} ${key}`);
      // How to say no and the number game are also used when something harmful was named.
      if (/^(nod|refuse|num|higher|lower)/.test(key)) assert.ok(!encourages(swap(text), true, lang), `${lang} ${key}`);
      assert.doesNotMatch(text, WATER);
      assert.ok((text.match(/\?/g)?.length ?? 0) <= 1, `${lang} ${key}`);
      assert.ok(text.split(" ").length <= 30, `${lang} ${key}`);
    }
    assert.ok(inScript(swap(speech), lang), `${lang} ${key}`);
  }
});
