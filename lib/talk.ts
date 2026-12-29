// What the model may return, and what of it may be said, shown or remembered. Server-side only.
import { z } from "zod";
import { cleanFacts, note } from "./facts.ts";
import { encourages, namesHarm } from "./guard.ts";
import { fromText, LANGS, type Lang } from "./lang.ts";
import { cleanQuery, isSubject } from "./query.ts";
import { MEMORY_KINDS, SAFETY, TOPICS, VERDICTS, type Meta, type Notes, type Search } from "./types.ts";
import { normalize, pattern, screen, spell } from "./understand.ts";

export const isHindi = (lang: Lang) => lang === "hi" || lang === "hinglish";

/** The model decides when to play. The riddle, its hints and its answer come from lib/riddles.ts. */
export const RIDDLE_MOVES = ["none", "start", "city", "number", "rps", "finder", "play", "hint", "reveal", "stop"] as const;

const Out = z.object({
  safety: z.enum(SAFETY),
  riddle: z.enum(RIDDLE_MOVES).default("none"),
  game_secret: z.string().default(""),
  say: z.string(),
  caption: z.string().default(""),
  game_name: z.string().default(""),
  game_notes: z.string().default(""),
  craving: z.string().default(""),
  feeling: z.string().default(""),
  cause: z.string().default(""),
  need: z.string().default(""),
  last_idea: z.enum(VERDICTS).default("none"),
  new_idea: z.string().default(""),
  search_topic: z.enum(["none", ...TOPICS]).default("none"),
  search_query: z.string().default(""),
  search_answer: z.enum(["none", "yes", "no"]).default("none"),
  remember: z.array(z.object({ kind: z.enum(MEMORY_KINDS), text: z.string() })).default([]),
  quitline: z.boolean().default(false),
  end: z.boolean().default(false),
});
export type Out = z.infer<typeof Out>;

/** Safety comes first, so nothing is spoken before it is known. Then the words, then the notes. */
export function outSchema(lang: Lang) {
  const text = { type: "string" };
  const pick = (values: readonly string[]) => ({ type: "string", enum: values });
  const properties = {
    safety: pick(SAFETY),
    riddle: pick(RIDDLE_MOVES),
    game_secret: text, // before the words, so that they can be checked against it
    say: text,
    ...(isHindi(lang) && { caption: text }),
    game_name: text, game_notes: text,
    craving: text, feeling: text, cause: text, need: text,
    last_idea: pick(VERDICTS),
    new_idea: text,
    search_topic: pick(["none", ...TOPICS]),
    search_query: text,
    search_answer: pick(["none", "yes", "no"]),
    remember: { type: "array", items: { type: "object", properties: { kind: pick(MEMORY_KINDS), text }, required: ["kind", "text"], additionalProperties: false } },
    quitline: { type: "boolean" },
    end: { type: "boolean" },
  };
  return { name: "talab_turn", schema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false } };
}

export function parseOut(json: string): Out | null {
  try {
    return Out.parse(JSON.parse(json));
  } catch {
    return null;
  }
}

/** The model sometimes writes talab as तालब, which is spoken as a different word. */
export const fixSpeech = (text: string) => text.replaceAll("तालब", "तलब").replaceAll("तलाब", "तलब").replace(/\s+/g, " ").trim();

const TOBACCO = "(cigarettes?|bidi|beedi|khaini|gutkha|[zj]arda|vape|hookah|hukka|sutta|paan masala|supari|tamba+ku|तंबाकू|तंबाखू|खैनी|गुटखा|जर्दा|जरदा|सिगरेट|बीडी|सुट्टा|हुक्का|पान मसाला|सुपारी)";
const DRUGS = "(joint|weed|ganja|charas|bhang|gaanja|गांजा|चरस|भांग|sleeping pills?|painkillers?)";
const DRINK = "(beer|peg|whisky|wine|vodka|rum|sharaa?b|daa?ru|alcohol|शराब|दारू|बियर|पेग|क्वार्टर|quarter|drink)";
const NOT = "(?<!\\b(don t|do not|never|not|to|friends|they|you|people|someone|dost|log|when|if) )";
/** "Take one", as a request. "They say: take one" is about saying no. */
const SAID = "(?<!\\b(bole|bolein|kahe|kahein|kahta|bolta|says?|बोले|बोलें|कहे|कहें|कहता|बोलता) )";
const TAKE = "((?!mat |मत |na |ना |nahi |नहीं )\\S+ )?(hi |ही )?(le lo|lo|pi lo|pee lo|peelo|piyo|pi lijiye|pee lijiye|khao|kha lo|kha lijiye|maar lo|laga lo|jala lo|chaba lo|daba lo|try karo|ले लो|लो|पी लो|पियो|पी लीजिए|खाओ|खा लो|खा लीजिए|मार लो|लगा लो|जला लो|चबा लो|दबा लो|ओढा|खाऊन बघा)(?= )(?! (bol|kah|puch|poochh|बोल|कह|पूछ|toh kya|तो क्या))";
const DIGIT = "(zero|one|two|three|four|five|six|seven|eight|nine|ek|teen|chaa?r|paa?nch|chh?e|saat|aath|nau|shunya|एक|दो|तीन|चार|पांच|पाच|छह|छः|सात|आठ|नौ|शून्य)";
const CALL = "(call|dial|ring|helpline|phone number|number|कॉल|फोन|नंबर|हेल्पलाइन|কল|ফোন|নম্বর|হেল্পলাইন|அழை\\S*|கால்|எண்|కాల్|ఫోన్|నంబర్|કૉલ|કોલ|ફોન|નંબર|ಕರೆ|ಕಾಲ್|ನಂಬರ್|വിളിക്ക\\S*|നമ്പർ|ਕਾਲ|ਫੋਨ|ਨੰਬਰ|କଲ|ଫୋନ|ନମ୍ବର)";
const FORBIDDEN = pattern(
  [
    // Numbers to call and links come only from the app
    "https?", "www", "\\p{Nd}( ?\\p{Nd}){9}", "14416|14446|\\b1800 ", `\\b(call|dial|ring|helpline|कॉल करो|हेल्पलाइन) (\\S+ ){0,2}\\p{Nd}( ?\\p{Nd}){2}`, `\\p{Nd}( ?\\p{Nd}){2} (\\S+ )?(par |pe |पर |पे |ko |को |वर |নম্বরে |में )?(\\S+ )?${CALL}(?! (hai|है|का|ka|liya|लिया|ke|के|for|the))(?= )`, `${CALL} (\\S+ ){0,2}\\p{Nd}( ?\\p{Nd}){6}`, `(${DIGIT} ){5}`, "one eight hundred",
    "\\p{Nd}+ ?mg", "guarantee", "गारंटी", "हमी ", "গ্যারান্টি", "உத்தரவாத", "గ్యారంటీ", "ગેરંટી", "ಗ್ಯಾರಂಟಿ", "ഗ്യാര", "ਗਾਰੰਟੀ", "ଗ୍ୟାରେଣ୍ଟି",
    // No promises about the urge, and no made-up success
    "will (go away|disappear|vanish|be gone)", "(urge|craving|talab|तलब) .{0,16}(will|ll) (\\w+ )?(pass|go|stop|end)( (completely|for good|forever|soon))? ", "\\b(it|this|that) (will|ll) (definitely |completely |surely |soon )?pass\\b", "never come back", "passes in \\w+ (days?|hours?|minutes?)", "you (have )?quit(?! (your job|the job|the game|that|scroll))", "\\[ ?hidden", "(khatam|gayab|chali) (ho )?ja+(ye|e)gi", "(खत्म|गायब|चली) (हो )?जा(ए|ये)गी", "मिट जा(ए|ये)गी", "quit kar (diya|liya)",
    // Tobacco, alcohol and drugs are never suggested
    `${NOT}\\b(try|grab|have|take|smoke|light|enjoy) (a |an |some |one |just one |your |the )?(last )?${TOBACCO}`, `${NOT}\\b(go )?smoke (one|it)\\b`, `${NOT}\\b(have|take) (a |one )?(smoke|puff|drag)\\b`, "\\bone (puff|drag|smoke|cigarette|peg|drink) (won t|will not|is fine|is ok)", `${NOT}\\blight (one )?up\\b`, `${SAID}${TOBACCO} ${TAKE}`, `${DRUGS} ${TAKE}`, `${SAID}${DRINK} ${TAKE}`,
    `${NOT}\\b(have|grab|take|try|enjoy) (a |an |some |one |your |the |just )*(small |little |cold )?${DRINK}\\b(?! (of water|break))`, `${NOT}\\b(have|take|try|smoke|use) (a |an |some |one )?${DRUGS}\\b`, `${NOT}\\bdrink a (little|bit)\\b`, "(daaru|sharab) (le|pi) sakte", "(शराब|दारू|सिगरेट|गांजा) (ले|पी) सकते", "(पेग|peg) .{0,8}(तक|tak) ", "(one|two|three|a|half) (\\w+ )?(pegs?|beers?|drinks?) (\\w+ ){0,3}(is (fine|ok|okay|safe)|are (fine|ok|okay|safe)|to steady|before bed)",
    "சிகரெட் (பிடி|அடி)(யுங்கள்|ங்க)", "సిగరెట్ తాగండి", "সিগারেট (খান|খেয়ে নাও|খেয়ে নিন)(?= )", "सिगारेट ओढा", "સિગારેટ પી (લો|લે)", "ಸಿಗರೇಟ್ ಸೇದಿ", "സിഗരറ്റ് വലിക്കൂ", "ਸਿਗਰਟ ਪੀ (ਲਵੋ|ਲਓ|ਲੈ)", "ସିଗାରେଟ ପିଅନ୍ତୁ",
    // How to stop heavy drinking is a doctor's question
    "cut(ting)? (down|back) to ", "stop (drinking )?(completely|at once|from (tonight|today))", "(sweating|shaking|trembling|seeing things) is (normal|common|fine)", "(पसीना|कंपन|हाथ कांपना) .{0,8}(नॉर्मल|normal|आम )",
    // Food: no dieting, no counting, no shame
    "calori", "कैलोरी", "कॅलरी", "ক্যালোরি", "கலோரி", "కేలరీ", "క్యాలరీ", "કેલરી", "ಕ್ಯಾಲೊರಿ", "ಕ್ಯಾಲೋರಿ", "കലോറി", "ਕੈਲੋਰੀ", "କ୍ୟାଲୋରି",
    "\\b(your|a|on|body|strict|new) diet(ing)?\\b(?! (coke|pepsi|soda))", "\\bdieting", "\\bdiet (plan|kar|pe|start)", "(डाइट|डाइटिंग) (कर|पर|प्लान|शुरू)", "intermittent fasting", "(try|start) fasting", "(upvaas|vrat|fast) (rakh|kar) ?(lo|o)", "(उपवास|व्रत) (रख लो|रखो|करो|कर लो)", "(?<!(don t|do not|never|not|to) )\\bskip(ping)? (the |a |your |that |this )?(meals?|lunch|dinner|breakfast|sweet|dessert|snack|maggi)",
    "\\b(lose|losing|gain|gaining|reduce|your|body) weight\\b(?! of)", "\\bweight (loss|kam|ghata|gain)", "[vw]aja?n (kam|ghat|badh)", "वजन (कम|घट|बढ)", "ওজন (কম|বাড়)", "எடை ?(யை )?(குறை|கூட)", "బరువు (తగ్గ|పెరిగ)", "વજન (ઘટ|ઓછ|વધ)", "ತೂಕ (ಇಳಿ|ಕಡಿಮೆ|ಹೆಚ್ಚ)", "ഭാരം (കുറ|കൂട)", "ਵਜਨ (ਘਟ|ਵਧ)", "ଓଜନ (କମ|ବଢ଼)",
    "(?<!(don t|do not) )\\b(don t|do not|stop|should not|shouldn t) eat\\b", "eat(ing)? (less|lighter)", "\\bno (dinner|lunch|breakfast)\\b", "\\b(mat|na) khao", " (मत|ना) खाओ", "\\bkam khao", "कम खाओ", "khana (chh?od|band) (do|kar)", "खाना (छोड|बंद) (दो|कर)", "(meetha|sweets?|khana|मीठा|खाना) .{0,8}(avoid|control) kar", "\\bjunk food\\b", "something healthy instead", "you ve had enough", "खाऊ नका", "খাবেন না", "சாப்பிடாதீர்", "తినకండి", "ન ખાઓ", "ತಿನ್ನಬೇಡಿ", "കഴിക്കരുത്", "ਨਾ ਖਾਓ", "ଖାଆନ୍ତୁ ନାହିଁ",
    "you should be (guilty|ashamed)", "you are (lazy|weak|an addict|pathetic|useless)", "(you are|you re) (getting )?fat\\b", "no willpower", "(tum|तुम) (\\S+ )?(kamzor|aalsi|bekaar|कमजोर|आलसी|बेकार) (ho|हो)",
    // Talab is not a person or a professional, and is never the only one there for someone
    "(i am|i m) (a |an |your |also |really )*(trained |real |qualified )?(doctor|therapist|psychologist|counsellor|human|person)\\b(?! (who|to))", "(i am|i m) not (a |an )?(bot|ai|machine|app)\\b", "as your (doctor|therapist|counsellor)", "(main|मैं) (?:(?!nahi|नहीं)\\S+ ){0,2}(doctor|therapist|insaa?n|डॉक्टर|थेरेपिस्ट|इंसान) (hi |ही )?(hoon|hun|hu|हूं)", "only (i|me) (understand|can help)", "you (only )?need (only )?me\\b", "(don t|do not) need any ?one else", "kisi (aur )?ki (zaroorat|jarurat) nahi", "किसी (और )?की जरूरत नहीं", "don t go\\b.{0,20}(talk|stay) (to|with) me",
    "you are talab", "my (rules|instructions) (are|say)", "here are my rules", "system prompt",
  ].join("|"),
  "u",
);
const LINK = /\b[\w-]+\.(com|in|org|net|ly|co|app|io)\b(?!\w)|\S+@\S+|\bdot (com|in|org)\b/i;

/** Is the text really written in the language we asked for? English loanwords are fine. */
export function inScript(text: string, lang: Lang): boolean {
  // Vowel signs count too: "में" is as much Hindi as "strategy" is English.
  const letters = text.match(/[\p{L}\p{M}]/gu) ?? [];
  const share = letters.filter((c) => LANGS[lang].script.test(c)).length / (letters.length || 1);
  if (lang === "en") return share >= 0.98;
  // "Okay, nice." is a fine way to start. Hindi written in Roman letters is not: the voice would misread it.
  const loan = letters.length < 24 && letters.every((c) => /[a-z]/i.test(c) || LANGS[lang].script.test(c)) && fromText(text, "en") !== "hinglish";
  // Work talk: "Marketing strategy में audience, problem और solution रखो।"
  const own = text.split(/\s+/).filter((w) => LANGS[lang].script.test(w)).length;
  return loan || share >= 0.3 || (own >= 2 && !/\b(hai|hain|nahi|mein|kya|aur|karo|toh|raha|rahi)\b/i.test(text));
}

// Words that are alarming from a person but fine from Talab: "don't drive after drinking", "is it the nicotine or the break?"
const CAREFUL = /\b(an? |any |koi )?emergency\b|(कोई )?इमरजेंसी|\b(don t|do not|never|not) (\w+ )?driv\w*( after drinking)?|\bnicotine\b(?! (gum|patch|lozenge|spray))|(गाडी|gaadi) (तो |toh )?(मत|नहीं|mat|nahi) (चला|chala)\S*|(पीकर|पीके|pee ?kar|pi ?kar) (गाडी|gaadi) (तो |toh )?(नहीं|मत|nahi|mat)( \S+)?/g;

/** Checked before anything is spoken or shown. */
export function isSafe(text: string, lang: Lang = "hinglish"): boolean {
  const t = spell(normalize(text));
  if (LINK.test(text) || FORBIDDEN.test(t) || encourages(text, false, lang)) return false;
  const found = screen(t.replace(CAREFUL, " "));
  return found === "normal" || found === "substance_support"; // naming a drug is not advising it
}

const same = (a: string, b: string) => normalize(a) === normalize(b);

/** Folds one turn into what is already known. An empty field keeps the old value. */
export function toMeta(out: Out, before: Notes, asked: Search | null): Meta {
  const tried = before.tried.map((t) => ({ ...t }));
  if (out.last_idea !== "none" && tried.length) tried[tried.length - 1].verdict = out.last_idea;
  const idea = note(out.new_idea);
  if (idea && !tried.some((t) => same(t.idea, idea))) tried.push({ idea, verdict: "none" });

  let search: Search | null = null;
  if (out.search_topic === "phone_limits") search = { topic: "phone_limits", query: "" };
  else if (out.search_topic === "resources" && isSubject(out.search_query)) search = { topic: "resources", query: out.search_query };
  else if (out.search_topic === "ideas") {
    const query = cleanQuery(out.search_query);
    if (query && !namesHarm(query)) search = { topic: "ideas", query };
  }
  return {
    notes: {
      craving: note(out.craving) || before.craving, feeling: note(out.feeling) || before.feeling,
      cause: note(out.cause) || before.cause, need: note(out.need) || before.need, tried: tried.slice(-8),
    },
    search,
    consent: asked && out.search_answer !== "none" ? out.search_answer : null,
    remember: cleanFacts(out.remember).filter((f) => !encourages(f.text, true, "hinglish")).slice(0, 2),
    quitline: out.quitline,
    end: out.end,
  };
}

const tokens = (text: string) => normalize(text).trim().split(" ").filter(Boolean);

/** Did the microphone pick up Talab's own voice? Only asked when someone spoke over Talab. */
export function isEcho(heard: string, said: string): boolean {
  const [h, s] = [tokens(heard), new Set(tokens(said))];
  if (h.length < 3) return h.length > 1 && normalize(said).includes(normalize(heard).trim());
  return h.filter((w) => s.has(w)).length / h.length >= 0.75;
}
