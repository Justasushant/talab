// What Talab says when the AI cannot be reached. Ready-made, honest about it, and still about the person's own
// situation: it asks at most twice, then offers one idea at a time and never the same one again.
import { mayBeGuess } from "./everyday.ts";
import type { Lang } from "./lang.ts";
import { nextRiddle, play, riddle, wantsRiddle, wantsToStop, wrong } from "./riddles.ts";
import { both, type Spoken } from "./spoken.ts";
import type { Strings } from "./strings/index.ts";
import { categoryOf, type Category, type Craving, type RiddleGame as Game, type Trigger } from "./types.ts";
import { extract, normalize, pattern } from "./understand.ts";

export type Local = { craving: Craving; trigger: Trigger; asked: "craving" | "trigger" | null; questions: string[]; used: string[]; game: Game | null; played: string[] };
export const NEW_LOCAL: Local = { craving: "unknown", trigger: "unknown", asked: null, questions: [], used: [], game: null, played: [] };

// For some pairs there is something more fitting: [English, Hinglish, Hindi]. Other languages use the general ideas.
const PAIRS: Record<string, [string, string, string]> = {
  "scrolling:boredom": ["Close the feed and play one saved song instead of opening another reel.", "Feed band karke apni playlist se ek gaana lagao.", "फ़ीड बंद करके अपनी प्लेलिस्ट से एक गाना लगाओ।"],
  "scrolling:stress": ["Close the feed. In Notes, write the one task that’s weighing on you.", "Feed band karo. Notes mein woh kaam likho jiski tension hai.", "फ़ीड बंद करो। नोट्स में वो काम लिखो जिसकी टेंशन है।"],
  "shopping:stress": ["Save it to your wishlist and close checkout. Leave the decision for tomorrow.", "Item wishlist mein daalo aur checkout band karo. Faisla kal karna.", "सामान विशलिस्ट में डालो और चेकआउट बंद करो। फ़ैसला कल करना।"],
  "shopping:screen": ["Close the sale alert and mute offers from that store.", "Sale ka alert band karo aur store ke offers mute karo.", "सेल का अलर्ट बंद करो और स्टोर के ऑफ़र म्यूट करो।"],
  "tobacco:tea_coffee": ["Take your cup to a different seat and leave the pack behind.", "Packet wahin rehne do. Chai lekar doosri jagah baitho.", "पैकेट वहीं रहने दो। चाय लेकर दूसरी जगह बैठो।"],
  "tobacco:social": ["Tell your friend now, “Please don’t offer me any. I don’t want it.”", "Dost ko abhi bolo, “Mujhe offer mat karna, mujhe nahi chahiye.”", "दोस्त को अभी बोलो, “मुझे ऑफ़र मत करना, मुझे नहीं चाहिए।”"],
  "gaming:social": ["Send your team “I’m sitting out the next round” and leave the queue.", "Team ko bolo, “Agla round mere bina khelo”, aur queue se niklo.", "टीम को बोलो, “अगला राउंड मेरे बिना खेलो”, और क्यू से निकलो।"],
};
const pair = (lang: Lang, key: string): Spoken | null => {
  const found = PAIRS[key];
  if (!found) return null;
  if (lang === "en") return { caption: found[0], speech: found[0] };
  return lang === "hinglish" ? { caption: found[1], speech: found[2] } : lang === "hi" ? { caption: found[2], speech: found[2] } : null;
};

const YES = /^ (yes|yeah|yep|yup|ok|okay|sure|fine|done|thanks|why not|let s go|go ahead|kyun? nahi+n?|haa?n?|haa?n ?ji|ji|theek|thik|achha|accha|chalo|sunao|puchh?o|bolo|bilkul|zaroor|हां|जी|ठीक|अच्छा|चलो|सुनाओ|पूछो|बोलो|हो|चालेल|सांगा?|বলো|চলো|হ্যা|ஆம்|சொல்லுங்க|చెప్పండి|ಹೇಳಿ|പറയൂ|ਚਲੋ|ଚାଲ|ଆଚ୍ଛା|होय|बरं|হ্যাঁ|আচ্ছা|ঠিক|ஆமா|சரி|అవును|సరే|હા|ઠીક|ಹೌದು|ಸರಿ|അതെ|ശരി|ਹਾਂ|ਠੀਕ|ହଁ|ଠିକ)(?= )/;
const NO = / (no|nope|not|don t|nahi+n?|nhi|nai|mat|नहीं|नको|না|வேண்டாம்|வேணாம்|వద్దు|નહીં|નથી|ಬೇಡ|വേണ്ട|ਨਹੀਂ|ନାହିଁ)(?= )/;
const DONT_KNOW = pattern("\\bp(a)?ta (nahi+n?|nhi)|(nahi+n?|nhi) p(a)?ta|don t know|not sure|पता नहीं|नहीं पता|माही?त नाही|জানি না|ખબર નથી|ਪਤਾ ਨਹੀਂ|ଜଣା ନାହିଁ");
const BYE = pattern("\\b(bye+|good ?night|see you|alvida|tata|(chalta|chalti) (hoon|hu|hun))\\b|बाय|अलविदा|शुभ रात्रि|বিদায়|বাই |டாட்டா|போயிட்டு வரேன்|పోయొస్తా|బై |આવજો|બાય |ಬೈ |ബൈ |ਬਾਏ|ਬਾਇ |ବାଏ");
const THANKS = /^ (ok(ay)? |theek hai |thik h(ai)? )?(thanks|thank you|thanku|shukriya|dhanyava+d|शुक्रिया|धन्यवाद|थैंक्स|ধন্যবাদ|நன்றி|థాంక్స్|ధన్యవాదాలు|આભાર|ಧನ್ಯವಾದ\S*|നന്ദി|ਧੰਨਵਾਦ|ଧନ୍ୟବାଦ)( \S+){0,2} $/;
const DRINK = /\b(pee|pi|piy\w*|peet\w*|pi ?l\w*|drink|have it|having)\b| पी|খা(ব|চ্ছ|ই)|குடி|తాగ|પી(શ|વ)|ಕುಡಿ|കുടി|ਪੀ|ପିଇ/;
const ANOTHER = / (ek aur|aur ek|another|one more|एक और|अजून एक|আরেকটা|இன்னொ\S*|ఇంకొకటి|ఇంకోటి|બીજું|ಇನ್ನೊಂದು|ഒന്നുകൂടി|ਇੱਕ ਹੋਰ|ଆଉ ଗୋଟେ)(?= )/;
export const PERSON = pattern("\\b(are you|r u|you) (a |an )?(real|human|person|robot|bot|ai)\\b|\\b(tum|aap) (\\w+ )?(insaa?n|robot|kaun|ai)\\b|who are you|(तुम|आप) (कौन|इंसान|रोबोट)|तू कोण|তুমি কে|(நீ|நீங்க|நீங்கள்) யாரு?|(నువ్వు|మీరు) ఎవరు|તમે કોણ|(ನೀವು|ನೀನು) ಯಾರು|(നീ|നിങ്ങൾ) ആരാ|ਤੁਸੀਂ ਕੌਣ|(ତୁମେ|ଆପଣ) କିଏ");
const ON_DUTY = /night shift|नाइट शिफ्ट|\bduty|ड्यूटी|\btruck|ट्रक|driv|chalata|chalati/;

/** Only a goodbye or a plain thank-you ends a conversation. */
export const saysBye = (text: string) => {
  const t = normalize(text);
  return BYE.test(t) || THANKS.test(t);
};

export function companion(text: string, before: Local, lang: Lang): { say: Spoken; state: Local } {
  const t = normalize(text);
  const no = NO.test(t) && !DONT_KNOW.test(t) && !/^ (why not|kyun? nahi)/.test(t);
  if (saysBye(text)) return { say: both(lang, (s) => s.bye), state: { ...before, game: null, asked: null } };
  if (PERSON.test(t)) return { say: both(lang, (s) => s.notHuman), state: before };
  if (before.game) {
    const named = extract(text);
    // A right answer, a hint or a guess of a few words. Anything longer, a new urge or "enough" ends the game.
    const move = play(before.game, text, lang);
    if (move) return { say: move.say, state: { ...before, game: move.game, used: move.game ? before.used : [...before.used, "riddle"] } };
    const guess = named.craving === "unknown" && named.trigger === "unknown" && !wantsToStop(text) && mayBeGuess(text);
    if (guess) return { say: wrong(before.game, lang).say, state: before };
    before = { ...before, game: null, used: [...before.used, "riddle"] };
    if (wantsToStop(text)) return { say: both(lang, (s) => s.nudge), state: before };
  }
  const offered = before.used.at(-1) === "caffeine:0";
  const id = nextRiddle(before.played);
  const drink = offered && !no && (extract(text).named.includes("caffeine") || DRINK.test(t));
  if (!drink && !no && !wantsToStop(text) && (wantsRiddle(text, offered) || (offered && YES.test(t)) || (before.used.at(-1) === "riddle" && ANOTHER.test(t)))) {
    if (!id) return { say: both(lang, (s) => s.riddle.done), state: { ...before, asked: null } };
    return { say: riddle(id, lang), state: { ...before, asked: null, game: { id, hints: 0 }, played: [...before.played, id] } };
  }
  if (drink) return { say: both(lang, (s) => s.enjoy), state: { ...before, asked: null } };

  const facts = extract(text, before.asked ? { craving: before.craving, trigger: before.trigger, asked: before.asked } : null);
  const craving = facts.craving === "unknown" ? before.craving : facts.craving;
  const trigger = facts.trigger === "unknown" ? before.trigger : facts.trigger;
  const news = craving !== before.craving || trigger !== before.trigger;
  const state: Local = { ...before, craving, trigger, asked: null };
  const ask = (what: "craving" | "trigger", pick: (s: Strings) => string) =>
    ({ say: both(lang, pick), state: { ...state, asked: what, questions: [...before.questions, what] } });

  if (!news && before.used.length && YES.test(t)) return { say: both(lang, (s) => s.nudge), state };
  // Hungry: eating comes first, without questions.
  if (facts.trigger === "hunger" && ["unknown", "food"].includes(craving) && !before.used.includes("food:0"))
    return { say: both(lang, (s) => s.ideas.food[0]), state: { ...state, craving: "food", used: [...before.used, "food:0"] } };
  if (craving === "unknown" && trigger === "unknown" && !before.questions.includes("craving")) return ask("craving", (s) => s.askWhat);
  if (trigger === "unknown" && !before.questions.includes("trigger")) return ask("trigger", (s) => s.askWhy);

  const category = categoryOf(craving);
  const group = (category === "substances" ? "other" : category) as Exclude<Category, "substances">;
  const options: [string, Spoken | null][] = [
    // Tea is an ordinary pleasure: have it, or play something. No reasons needed.
    ...(category === "caffeine" ? [["caffeine:0", both(lang, (s) => s.ideas.caffeine[0])] as [string, Spoken]] : []),
    [`${category}:${trigger}`, pair(lang, `${category}:${trigger}`)],
  ];
  const reason = trigger as keyof Strings["because"];
  if (["stress", "boredom", "social", "tired", "after_meal", "lonely"].includes(trigger) && !(trigger === "after_meal" && category === "food") && !(trigger === "tired" && ON_DUTY.test(t))) options.push([`why:${trigger}`, both(lang, (s) => s.because[reason])]);
  for (const g of new Set([group, "other" as const])) for (const i of [0, 1]) options.push([`${g}:${i}`, both(lang, (s) => s.ideas[g][i])]);
  options.push(["person", both(lang, (s) => s.person)]);

  const next = options.find(([id, say]) => say && !before.used.includes(id));
  // Out of ideas. Listening is better than starting over.
  if (!next) return { say: both(lang, (s) => (before.used.at(-1) === "listen" ? s.nudge : s.more)), state: { ...state, used: before.used.at(-1) === "listen" ? before.used.slice(0, -1) : [...before.used, "listen"] } };
  const idea = next[1]!;
  // "Not that one" only after a real no.
  const lead = before.used.length && !news && no ? both(lang, (s) => s.other) : null;
  return {
    say: lead ? { caption: `${lead.caption} ${idea.caption}`, speech: `${lead.speech} ${idea.speech}` } : idea,
    state: { ...state, used: [...before.used, next[0]] },
  };
}
