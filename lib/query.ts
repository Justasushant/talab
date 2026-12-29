// What may leave for a web search: a few general words, never who the person is or what they struggle with.
import { extract, normalize, redact, screen } from "./understand.ts";
import { categoryOf } from "./types.ts";

/** Fixed subjects for trustworthy reading. Talab picks one; it never writes the question. */
export const SUBJECTS = {
  tobacco: "quitting tobacco", screen_time: "healthy phone and social media habits", spending: "controlling impulse buying",
  gaming: "balanced gaming habits", work_stress: "coping with stress at work", sleep: "better sleep habits", loneliness: "building social connection",
} as const;
export type Subject = keyof typeof SUBJECTS;
export const isSubject = (x: string): x is Subject => Object.hasOwn(SUBJECTS, x);

const PERSONAL = /\b(i|i m|im|me|my|mine|we|our|he(?! man)|she|his|her|(my|your|his|her|full) name|this is|myself|wife|husband|boss|girlfriend|boyfriend|address|phone number|pata|flat no|sector|gmail|dot com|mera|meri|mere|mujhe|main(?! (course|dish|gate))|mai(?! tai)|hum(?! tum)|hamara|naam|peyar|hesaru)\b|मेरा|मेरी|मेरे|मुझे|मैं |हम |नाम|माझ|আমার|আমি|என் |நான்|నా |నేను|મારું|મારી|હું |ನನ್ನ|ನಾನು|എന്റെ|ഞാൻ|ਮੇਰ|ਮੈਂ |ମୋର|ମୁଁ/;
const HEALTH = /\b(depress\w*|anxi\w*|suicid\w*|panic|trauma|therap\w*|disorder|disease|symptom\w*|medic\w*|drug\w*|addict\w*|craving\w*|quit\w*|relapse|sober|smok\w*|alcohol\w*|weight loss|diet(ing| plan)|fasting|calor\w*|illness|hiv|aids|diabet\w*|cancer|tb|pregnan\w*|abortion|periods?|sex\w*|porn\w*|gay|lesbian|trans(gender)?|divorce\w*|gambl\w*|betting|debts?|loans?|drinking|belly fat|lose (weight|fat)|skip\w* meals?|adhd|bipolar|ptsd|autis\w*)\b|तलब|नशा|नशे|डिप्रेशन|इलाज|बीमारी|गर्भ/;

/** Returns "" when the words say anything about the person. The browser and the server both check. */
export function cleanQuery(raw: string): string {
  const q = raw.normalize("NFC").replace(/["“”<>{}()[\]]/g, " ").replace(/\s+/g, " ").trim();
  if (!q || q.length > 80 || q.split(" ").length > 10) return "";
  const text = normalize(q);
  const { named } = extract(q);
  const sensitive = named.some((c) => ["tobacco", "alcohol", "substances"].includes(categoryOf(c)));
  if (sensitive || /@|\p{Nd}{5,}|https?:|www\./u.test(q) || redact(q) !== q || PERSONAL.test(text) || HEALTH.test(text) || screen(q) !== "normal") return "";
  return q;
}
