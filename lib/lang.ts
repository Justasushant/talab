// Which languages Talab speaks, and how it works out the one in use.
import { sound } from "./sound.ts";

export const LANGS = {
  en: { name: "English", english: "English", code: "en-IN", locale: "en-IN", script: /[a-z]/i, speaker: "aparna_en_companion" },
  hi: { name: "हिन्दी", english: "Hindi", code: "hi-IN", locale: "hi-IN", script: /[\u0900-\u097f]/, speaker: "shubh_enhi_ads" },
  hinglish: { name: "Hinglish", english: "Hinglish", code: "hi-IN", locale: "en-IN", script: /[\u0900-\u097f]/, speaker: "shubh_enhi_ads" },
  bn: { name: "বাংলা", english: "Bengali", code: "bn-IN", locale: "bn-IN", script: /[\u0980-\u09ff]/, speaker: "roopa_bn_conversational" },
  mr: { name: "मराठी", english: "Marathi", code: "mr-IN", locale: "mr-IN", script: /[\u0900-\u097f]/, speaker: "ishita_mr_conversational" },
  te: { name: "తెలుగు", english: "Telugu", code: "te-IN", locale: "te-IN", script: /[\u0c00-\u0c7f]/, speaker: "kavitha_te_conversation" },
  ta: { name: "தமிழ்", english: "Tamil", code: "ta-IN", locale: "ta-IN", script: /[\u0b80-\u0bff]/, speaker: "gokul_ta_narration" },
  gu: { name: "ગુજરાતી", english: "Gujarati", code: "gu-IN", locale: "gu-IN", script: /[\u0a80-\u0aff]/, speaker: "bhavik_gu_conversation" },
  kn: { name: "ಕನ್ನಡ", english: "Kannada", code: "kn-IN", locale: "kn-IN", script: /[\u0c80-\u0cff]/, speaker: "chaitra_kn_conversation" },
  // No Malayalam or Odia voices exist, but the default one speaks both.
  ml: { name: "മലയാളം", english: "Malayalam", code: "ml-IN", locale: "ml-IN", script: /[\u0d00-\u0d7f]/, speaker: "shubh_enhi_ads" },
  pa: { name: "ਪੰਜਾਬੀ", english: "Punjabi", code: "pa-IN", locale: "pa-IN", script: /[\u0a00-\u0a7f]/, speaker: "anand_pa_conversation" },
  od: { name: "ଓଡ଼ିଆ", english: "Odia", code: "od-IN", locale: "or-IN", script: /[\u0b00-\u0b7f]/, speaker: "shubh_enhi_ads" },
} as const;
export type Lang = keyof typeof LANGS;
export const LANG_IDS = Object.keys(LANGS) as [Lang, ...Lang[]];
export const isLang = (x: unknown): x is Lang => typeof x === "string" && Object.hasOwn(LANGS, x);

const count = (text: string, re: RegExp) => (text.match(new RegExp(re.source, "giu")) ?? []).length;
const MARATHI = /(^|\s)(आहे|आहेत|नाही|आणि|मला|माझ\S*|झाल\S*|होत\S*य|येत\S*य|वाटत\S*|पाहिजे|हवी|हवा|खूप|आत्ता)(?=\s|$|[.,।!?])/u;
const ROMAN_HINDI = /\b(hai|hain|hu|hoon|ho|raha|rahi|rahe|mein|mai|ka|ki|ke|ko|se|kar|karna|mann|man|talab|chahiye|kya|nahi|nahin|aur|bahut|mujhe|abhi|gaya|gayi|liya|peene|khane|saath|wala|wali|yaar|bhi|toh|pi|chai|ne|tha|thi|bola|bolo|chhod|chod|diya|haan|bana|likh|thoda|thodi|pura|poora|lamba|rehne|rahne|karo|bas|chhodo|do|hoga|kaise|kyun|kuch|yeh|woh)\b/;
const ENGLISH = /\b(the|i|i'm|im|am|is|are|was|want|wanna|need|my|me|a|an|to|and|of|for|with|after|have|having|had|feel|feeling|craving|cravings|smoke|really|just|been|at|in|it|this|don't|can't)\b/;

const GAME_NAMES = /\b(two truths( and)?( a)? lie|never have i ever|truth or dare|would you rather|(20|twenty) questions|rock paper scissors|this or that|guess the \w+|word association|story game)\b/gi;

/** The language of typed text or a transcript, or null when there is no clear sign. */
export function fromText(text: string, current: Lang): Lang | null {
  const totals = (["hi", "bn", "te", "ta", "gu", "kn", "ml", "pa", "od"] as const)
    .map((id) => ({ id, n: count(text, LANGS[id].script) }))
    .sort((a, b) => b.n - a.n);
  const latin = count(text, /[a-z]/);
  if (totals[0].n && totals[0].n * 2 >= latin) {
    const { id } = totals[0];
    if (id !== "hi") return id;
    if (MARATHI.test(text)) return "mr";
    if (/ळ|(^|\s)(मी|आम्ही|तुम्ही|काय|झाली|झाला|आलाय|बघत|पाहून|घेतला|घेतली|कोडं|घाल|ओढतो|ओढते|खेळूया|खेळू|नंबरचा|नको|\S+(च्या|तोय|तेय|तोस|तात|ायचं|ायचा|ावंसं|ावीशी|ोडं|ेळूया|ायचाय|ायचीय|लंय|लोय|यलो|यले))(?=\s|$|[.,।!?])/u.test(text) && !/(^|\s)(है|हूँ|हूं|हैं|मैं|नहीं)(?=\s|$|[.,।!?])/u.test(text)) return "mr";
    // One or two words such as "चहा" do not say which of the two it is.
    return current === "mr" && text.trim().split(/\s+/).length < 3 ? "mr" : "hi";
  }
  // Odia typed in Roman letters looks like Hindi. Whoever speaks Odia stays in Odia.
  if (current === "od" && /\b(mu|mote|mora|heuchi|hauchi|lagu?n?chi|karuchi|kichhi|bahut eka)\b/i.test(text)) return null;
  const hindi = count(text, ROMAN_HINDI);
  // "Two truths and a lie khelte hain": the name of a game is not the language.
  if (hindi) text = text.replace(GAME_NAMES, " ");
  const english = count(text, ENGLISH);
  if (hindi > english) return "hinglish";
  return english > hindi ? "en" : null;
}

const NAMES_OF: [Lang, string][] = [["hi", "h[iu]n[dt]i\\w*|hindustani"], ["en", "(ing|ang|eng)\\w*[lr]i\\w*[sj]h?\\w*|english\\w*|angrej\\w*|inglish\\w*|ankil\\w*"], ["bn", "bang?la\\w*|bengali|bangali"], ["mr", "marathi\\w*"], ["te", "telugu\\w*|telgu"], ["ta", "tami[lz]h?\\w*"], ["gu", "gujarati\\w*|gujrati"], ["kn", "kan+ada\\w*|kanad\\w*"], ["ml", "malayalam\\w*|malayalat\\w*"], ["pa", "pan?jabi\\w*|punjabi"], ["od", "odia\\w*|oriya|odiya"]];
const SPEAK = "(bat|bol|sam?jha|jab?vab|speak|talk|reply|tell|ansar|answer|chat|katha|vat|gal|pech|pes|matla|matad|mata|sansar|samsar|paray|sang)\\w*";
/** "Talk to me in Hindi", in whatever language it is asked. `current` keeps Hinglish readers on Roman letters. */
export function asksLang(text: string, current: Lang): Lang | null {
  const s = sound(text);
  if (s.trim().split(" ").length > 9 || / (nahi ati|exam|paper|film|movie|gana|song|class|teacher|padh\w*) /.test(s)) return null;
  for (const [id, name] of NAMES_OF) {
    const m = new RegExp(` (?:in )?(?:${name})(?: (?:me|mein|vich|re|lo|la|il|te|ma|pe))? (?:\\w+ ){0,2}${SPEAK}(?= )| ${SPEAK} (?:\\w+ ){0,3}(?:in )?(?:${name})(?= )`).exec(s);
    // "Not in Telugu, speak English"
    if (!m || new RegExp(` (?:${name})(?: \\w+)? (nahi|mat|kadu|noko|nako|illa|beda|not) `).test(s)) continue;
    return id === "hi" && (current === "hinglish" || current === "en" && /[a-z]/i.test(text)) ? "hinglish" : id;
  }
  return null;
}

/** Speech recognition names the language. When it is unsure, the writing decides. */
export function fromSpeech(code: unknown, probability: unknown, transcript: string, current: Lang): Lang | null {
  const sure = typeof probability !== "number" || probability >= 0.5;
  const named = LANG_IDS.find((id) => id !== "hinglish" && LANGS[id].code === code);
  return sure && named ? named : fromText(transcript, current);
}

/** A short "haan" or "nahi" sounds alike in many languages. Below this much voice, the language of the talk counts. */
const SHORT_MS = 2500;
/** Has the person already spoken this language? Hindi and Hinglish are one here. */
const spoken = (lang: Lang, texts: readonly string[]) => {
  const family = (x: Lang | null) => (x === "hinglish" ? "hi" : x);
  return texts.slice(-4).some((x) => family(fromText(x, lang)) === family(lang));
};
/** The language to listen for, or null to let the recogniser find it. English speakers often mix, so it is never assumed. */
export const listenFor = (lang: Lang, texts: readonly string[], voiced: number): Lang | null =>
  lang !== "en" && voiced < SHORT_MS && spoken(lang, texts) ? lang : null;
/**
 * Hindi is easily taken for Urdu, Maithili, Dogri or Nepali, and is then written in a way that nothing here understands.
 * True if the clip should be heard once more, as the language of this talk.
 */
export function misheard(code: unknown, probability: unknown, transcript: string, lang: Lang, texts: readonly string[]): boolean {
  if (!transcript) return false;
  if (/[\u0600-\u06ff]/.test(transcript)) return true;
  if (typeof code !== "string" || !code) return false;
  if (!LANG_IDS.some((id) => LANGS[id].code === code)) return true;
  if (code === LANGS[lang].code || code === "en-IN") return false;
  return typeof probability === "number" && probability < (spoken(lang, texts) ? 0.85 : 0.5);
}

/** First visit: the phone's language if it is an Indian one, otherwise Hinglish. */
export function fromDevice(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const short = tag.toLowerCase().split("-")[0];
    const id = short === "or" ? "od" : short;
    if (id !== "en" && isLang(id)) return id;
  }
  return "hinglish";
}
