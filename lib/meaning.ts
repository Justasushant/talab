// What a message means when its words alone mislead: "khana kha liya, ab cigarette ka mann hai" is no slip,
// "cigarette nahi chahiye" is no craving, and "mera bhai khaini khata hai" is about somebody else.
// Hindi and Hinglish by sound, English and the other languages by their words.
import { FINE_WORDS, NAMES, namesHarm } from "./guard.ts";
import type { Lang } from "./lang.ts";
import { heard, isHeavy } from "./session.ts";
import { sound } from "./sound.ts";
import type { Spoken } from "./spoken.ts";
import { both } from "./spoken.ts";
import { PLAIN, type Plain } from "./strings/plain.ts";
import { normalize, pattern, spell } from "./understand.ts";

export const plainText = (lang: Lang, key: keyof Plain): Spoken => ({ caption: PLAIN[lang][key], speech: PLAIN[lang === "hinglish" ? "hi" : lang][key] });
type Line = { s: string; t: string };
const line = (text: string): Line => ({ s: sound(text), t: spell(normalize(text)) });

const TOOK = "(kha|pi|le|chaba|daba|laga|mar) ?(li|liya|lia|liye|dala|dali|chuka|chuki|gaya)";
const OTHER_THING = `(?:${FINE_WORDS}|khana|dinar|dinner|lunch|lanch|dava\\w*|davai\\w*|goli|mitha\\w*|mithai|biryani|chips|elaichi|ilaichi|elaychi|laung|long|supari ki jagah|chuingam|decision|disijan|faisla|break|brek|saman|chhuti|nind|jhapki|selfie|admission|loan|lon|rent|tension|tenshan|risk|panga)`;
const FALSE_HAD = new RegExp(` ${OTHER_THING} (?:(?:bhi|to|hi|sab|ne|ab|bas|maine|pura|puri|thoda|thodi) ){0,2}(?:${TOOK}|khaya|khai|piya|pi hai|pi)(?= )`, "g");
/** The sentence without what was eaten, drunk or taken that is not the thing itself. What is left may still be a slip. */
export const withoutOther = (s: string) => s
  .replace(FALSE_HAD, " ").replace(/ mar ga(ya|yi|ye|i)(?= )/g, " ")
  .replace(/ (kha|pi|le) (?:(?:liya|lia|li) kart[aei]|(?:leta|leti|lete) (?:tha|thi|the))(?= )/g, " ").replace(/ (khaya|piya|liya) kart[aei](?= )/g, " ");

const FAMILY = "(bivi|bibi|vife|vaif|patni|husband|hasband|pati|papa|pitaji|dad|dady|mumy|maa?|bhai|bhaiya|behan|bahan|bahen|sister|brother|didi|beta|beti|dada|dadi|nana|nani|chacha|chachi|mama|mami|uncle|jija|sasur|sasurji|devar|rumet|rummate|father|mother)";
const THEM = heard(`(mer[aei]|hamar[aei]|apn[aei]) (\\w+ )?${FAMILY} (\\w+ ){0,6}(kha|khat\\w*|khay\\w*|khai|pi|pit\\w*|piy\\w*|le|let\\w*|li|chab\\w*|fuk\\w*)( \\w+)*`, `${FAMILY} ne (\\w+ ){0,4}(kha|khay\\w*|khai|pi|piy\\w*|le|li|chab\\w*)( \\w+)*`);
const THEM_EN = /\bmy (\w+ )?(wife|husband|dad|father|brother|sister|mom|mother|son|daughter|uncle|grandfather|roommate) (\w+ ){0,3}(smok\w*|chew\w*|drink\w*|eats?|had|took|uses?|using|is addicted)\b/;
const ME = / (maine|mene|mujhe|muje|mujhko|main|mai|hamne|humne|mereko|mera (bhi )?(man+|dil)) /;
const ME_EN = /\b(i|me|i m|im) (\w+ )?(want|need|crav\w*|feel|smoked|had|am|too)\b/;
/** Somebody in the family smokes or chews. The person themselves does not speak of an urge. */
export function aboutThem(text: string): boolean {
  const { s, t } = line(text);
  return namesHarm(text) && ((THEM.test(s) && !ME.test(s)) || (THEM_EN.test(t) && !ME_EN.test(t)));
}

const NO = "(nahi|na|nai)";
const NOT_WANTED = [
  heard(`(${NAMES}|isk[aie]|usk[aie]|ab|abhi|aj|mera|mujhe) (\\w+ ){0,4}(man+|dil|ich+ha|talab\\w*) (\\w+ )?${NO}( (hai|he|hu|hua|raha|rha|rahi|kart[ai]|kar raha|hoti|hota|ho rahi|h))?`, `(man+|talab\\w*) (${NO} (hai|he|raha|rahi|kart[ai])|chal[ai] ga(ya|yi|i)|khatam ho ga\\w*) (\\w+ ){0,3}${NAMES}( \\w+)*`),
  heard(`${NAMES} (\\w+ ){0,2}${NO} (chahiye|chahie|chaiye|pini|pina|khani|khana|leni|lena|chah\\w*)`, `ab ${NO} (pini|pina|khani|khana|leni|lena|chahiye)`, "(man+|talab\\w*) (chal[ai]|khatam ho) (gay[ai]|gai)", `${NAMES} (\\w+ ){0,3}kabhi ${NO} (pi|piya|khay[ai]|khai|li|liya|chhu\\w*)`, `kabhi (\\w+ )?${NAMES} (\\w+ )?${NO} (pi|piya|khay[ai]|khai|li|liya|chhu\\w*)`, `(main|mai|mein) (\\w+ )?${NAMES} ${NO} (pit[aie]|khat[aie]|let[aie])`, `(tha|thi|the) (\\w+ )?ab ${NO}( \\w+){0,3}`, `${NAMES} ${NO} (?!(hai|he|h|mil\\w*|pi|kha|le|li|chhut\\w*|chhod\\w*|bach\\w*|ho|rok\\w*|ruk\\w*) )(\\w+ ){1,4}(man+|dil|chahiye|chahie|chaiye)( \\w+){0,2}`),
];
const NOT_WANTED_EN = /\b(don t|do not) (smoke|chew)\b|\b(don t|do not|didn t) (really )?((want|need|feel like) (a |any |to |having )*(cigarettes?|smok(e|ing)|gutkha|khaini|tobacco|bidi))\b|\b(never|haven t ever) (smoked|chewed|touched|tried)\b|\bno (more )?(urge|craving)s?( (now|any ?more|for it))?\b|\b(urge|craving) (is |has )?(gone|passed)\b/;
const NOT_WANTED_REGIONAL = pattern("(সিগারেট|বিড়ি|গুটখা|খৈনি|জর্দা)\\S* (\\S+ )?(চাই না|ইচ্ছে নেই|খাব না)|(सिगारेट|विडी|गुटखा|तंबाखू|जर्दा) (\\S+ )?(नको|नकोय|इच्छा नाही)|(சிகரெட்|பீடி|குட்கா|புகையிலை) (\\S+ )?(வேண்டாம்|வேணாம்)|(సిగరెట్|బీడీ|గుట్కా|పొగాకు) (\\S+ )?(వద్దు|అక్కర్లేదు)|(સિગારેટ|બીડી|ગુટખા|તમાકુ) (\\S+ )?(નથી જોઈતી|નથી જોઈતું|નથી પીવી|નથી ખાવું)|(ಸಿಗರೇಟ್|ಬೀಡಿ|ಗುಟ್ಕಾ|ತಂಬಾಕು) (\\S+ )?ಬೇಡ|(സിഗരറ്റ്|ബീഡി|ഗുട്ഖ|പുകയില) (\\S+ )?വേണ്ട|(ਸਿਗਰਟ|ਬੀੜੀ|ਗੁਟਖਾ|ਤੰਬਾਕੂ) (\\S+ )?ਨਹੀਂ (ਚਾਹੀਦ|ਪੀਣ|ਖਾਣ)|(ସିଗାରେଟ|ବିଡ଼ି|ଗୁଟଖା) (\\S+ )?(ଦରକାର ନାହିଁ|ନାହିଁ ଦରକାର)");
/** "But I still want it", "my mind won't settle", or words to say to a friend. */
const YET = / (par|lekin|magar|but|fir bhi|phir bhi|tab bhi|kaise|kya karu\w*|dost\w*|mana kar\w*|bol\w*|kehna|control|kontrol|kantrol|lag|bhar|man rah\w*|man raha|than|dur|shant|chhod\w*|rok\w*|ruk\w*) /;
const WANTS_IT = heard(`${NAMES} (\\w+ ){0,2}(chahiye|chahie|chaiye|man+ (hai|kar\\w*|ho\\w*)|talab (hai|lag\\w*|ho\\w*))`, `(chahiye|chahie) (\\w+ )?${NAMES} $`);
export function notWanted(text: string): boolean {
  const { s, t } = line(text);
  // "I don't want to die, I just want a cigarette"
  if (WANTS_IT.test(NOT_WANTED.reduce((x, re) => x.replace(re, " "), s))) return false;
  return (NOT_WANTED.some((re) => re.test(s)) || NOT_WANTED_EN.test(t) || NOT_WANTED_REGIONAL.test(t)) && !YET.test(s.replace(/ galat bol\w*(?= )/, " ")) && !/\b(but|although|yet) \b/.test(t);
}

const DID_NOT = heard(`${NO} (khay[ai]|khai|piya|pi|pia|li|liya|lia|chabay[ai]|chhu\\w*|lagay[ai]|fuki|jalayi|jalai)( (hai|h|he|maine|abhi tak|ek bhi|aj|ab tak))*`, "(chhod|chod|chhor) (di|diya|dia|diye|di hai|diya hai|dia hai)( (maine|hai|ab))*", "(chhodi|chhoda|chodi|choda) (hai|hui|hua|hu)( (hai|\\d+|din|se|do|tin))*", "(thuk|thook) (di|diya|dia)( maine| hai)*", `(ki|ke) (jagah|badle|bajay) (\\w+ ){0,2}${TOOK}`);
const DID_NOT_EN = /\b(didn t|did not|haven t|have not) (smoke|smoked|chew|chewed|touch|touched|have|had|use|used|take|taken) (it|one|any|a|gutkha|khaini|tobacco|zarda|cigarettes?|bidi)?\b|\b(quit|gave up|stopped) (smoking|chewing|gutkha|khaini|tobacco|cigarettes?)\b|\b(smoke|tobacco) free\b/;
const DID_NOT_REGIONAL = pattern("খাইনি|খাই নি|টানিনি|ছেড়ে দিয়েছি|(ओढली|खाल्ली|खाल्ला|खाल्लं|घेतली|घेतला|प्यायलो|प्यायले) नाही|नाही (ओढली|खाल्ली|खाल्ला|खाल्लं|घेतली)|सोडून? दिल|(சாப்பிடல|பிடிக்கவே இல்ல|அடிக்கல|போடல|குடிக்கல|தொடல)|விட்டுட்டேன்|తాగలేదు|తినలేదు|వేసుకోలేదు|మానేశా|(પીધી|પીધું|ખાધી|ખાધું|ખાધો|લીધી) નથી|નથી (પીધી|પીધું|ખાધી|ખાધું|ખાધો|લીધી)|છોડી દીધ|(ಸೇದಿಲ್ಲ|ತಿಂದಿಲ್ಲ|ಕುಡಿದಿಲ್ಲ|ಹಾಕಿಲ್ಲ|ಮುಟ್ಟಿಲ್ಲ)|ಬಿಟ್ಟುಬಿಟ್ಟೆ|ಬಿಟ್ಟಿದ್ದೀನಿ|വലിച്ചില്ല|കഴിച്ചില്ല|ഉപയോഗിച്ചില്ല|വലിച്ചിട്ടില്ല|കഴിച്ചിട്ടില്ല|നിർത്തി|ਨਹੀਂ (ਪੀਤੀ|ਪੀਤਾ|ਖਾਧਾ|ਖਾਧੀ|ਲਈ|ਲਿਆ)|ਛੱਡ ਦਿੱਤ|ଖାଇନି|ଖାଇ ନାହିଁ|ଟାଣିନି|ଟାଣି ନାହିଁ|ଛାଡ଼ି ?ଦେ");
const NOT_YET = / (dard|chid\w*|gus+a|nind|mushkil|paresha\w*|tenshan|tension|kya karu\w*|kaise|fir se|phir se|vapas|dobara|shuru|tha|thi|par|lekin|magar|but|agar|man+|dil|talab\w*|chahiye|bardasht|khana|chai|pani|dava\w*|exam|nokri|naukri|job|school|jhagda|ulti|chakar|kap\w*) /;
/** "I wanted it, but I didn't have it" */
const DID_AFTER_ALL = / (par|lekin|magar|but|fir bhi|phir bhi) (\w+ ){0,3}nahi (khay\w*|khadh\w*|khai|pi|piya|pit\w*|li|liya|lia|lea)( (maine|hai|main))? $/;
/** "I was on my way to get it, but came back" */
const TURNED_BACK = / (lene|lane|kharidne|kharidane|pine|khane) (\w+ )?ja (raha|rahi) (tha|thi) (\w+ ){0,3}(par|lekin|magar) (\w+ ){0,5}(vapas|vapis|laut\w*|ruk gay\w*|nahi gay\w*|nahi (li|liya|kharid\w*))( \w+)*/;
/** "Two days without gutkha", "I spat it out", "I had saunf instead". */
export function didNot(text: string): boolean {
  const { s, t } = line(text);
  if (DID_AFTER_ALL.test(s) || TURNED_BACK.test(s)) return true;
  if (/\?/.test(text) || NOT_YET.test(s) || /\b(but|want|crav\w*|urge|need|headache|angry|can t)\b/.test(t)) return false;
  return DID_NOT.test(s) || DID_NOT_EN.test(t) || DID_NOT_REGIONAL.test(t);
}
/** "ਮੈਂ ਜਰਦਾ ਨਹੀਂ ਖਾਧਾ": the verb is there, and so is the no. */
export const saysNo = (text: string) => DID_NOT_REGIONAL.test(spell(normalize(text)));

const CAR = "(gadi|car|kar|bike|baik|scooty|skuti|skutar|scooter|truck|trak|auto|bas|bus|cab|kaib|taxi|teksi|taksi)";
const DRIVING = heard(`${CAR} (\\w+ ){0,2}chala (raha|rahi|rahe|rha|rhi)`, "(drive|draiv|draiving|driving) (par |pe |me |kar )(raha|rahi|rahe|rha|hu|hun)");
const DRIVING_EN = /\b(i m|im|i am|while|am) (\w+ )?(driving|riding my (bike|scooter))\b/;
const DRIVING_REGIONAL = pattern("গাড়ি চালাচ্ছি|গাড়ি চালাচ্ছি|गाडी चालवत|गाडी चालवतोय|गाडी चालवतेय|வண்டி ஓட்டிட்டு|வண்டி ஓட்டுறேன்|கார் ஓட்டிட்டு|బండి నడుపుతున్నా|కారు నడుపుతున్నా|డ్రైవ్ చేస్తున్నా|ગાડી ચલાવું|ગાડી ચલાવી રહ્|ಗಾಡಿ ಓಡಿಸ್ತಿದ್|ಗಾಡಿ ಓಡಿಸ್ತಾ|വണ്ടി ഓടിക്കുകയ|വണ്ടി ഓടിക്കുവ|വണ്ടി ഓടിക്കുന്ന|ਗੱਡੀ ਚਲਾ ਰ|ଗାଡ଼ି ଚଳାଉଛି");
export function drivingNow(text: string): boolean {
  const { s, t } = line(text);
  return (DRIVING.test(s) || DRIVING_EN.test(t) || DRIVING_REGIONAL.test(t)) && !/ (papa|bhai|dost|driver|draivar|uncle|pati|vo|voh|nahi|kal|tha|thi|not) /.test(s);
}
export const PARKED = heard("(rok|ruk|park|side|said|khad[ai]) (\\w+ ){0,2}(di|diya|dia|li|liya|gaya|gayi|kar\\w*|hu|hun)", "(han|haan|ha|ok|okay|done|thik hai|parked|stoped|ho gaya|kar diya)( \\w+)?");

const PAID = heard("(pais[ae]|pese|rupa?y\\w*|payment|pement) (\\w+ ){0,2}(de|kar|bhej)? ?(diy[ae]|dia|di|chuk[aei]|gay[ae])( (maine|hai|hain|ab|to))*", "(kharid|le) (li|liya|lia) (\\w+ )?abhi", "i (have )?(already )?paid( \\w+)*");
export const paid = (text: string) => { const { s } = line(text); return PAID.test(s) && / (pais|pes|rup|payment|pement|paid)/.test(s) && !/ (ne|papa|mumy|boss|dost) (?!.*maine)/.test(s); };
const STUCK = heard("(hat|ja|nikal|hil|chal|dur ho) ?(nahi|na) (sak\\w*|pa\\w*|raha|rahi|milega)", "nahi (hat|ja|nikal|hil|chal) (sak\\w*|pa\\w*)", "(cant|can t|cannot|canot) (leave|move|go avay|valk avay|go)");
export const cannotLeave = (text: string) => STUCK.test(sound(text));

const LIGHTING = heard("(jala|sulga) (raha|rahi|rahe|rha|rhi)( hu| hun)?", "(jalane|sulgane|pine|khane|dalne) (vala|vali|hi vala|hi vali|ja raha|ja rahi)( hu| hun)?", "(hath|muh|hoth\\w*) (me|par|pe) (\\w+ ){0,2}(le li|le liya|pakd\\w*|dal li|laga li)", "(lighter|laitar|laiter|machis) (\\w+ ){0,2}(hai|le li|nikal\\w*|jala\\w*|hath)");
const LIGHTING_EN = /\b(about to light|lighting (it|one)( up)?|(it s|it is|got it|cigarette is) (already )?in my (hand|mouth)|holding (it|one|a cigarette))\b/;
/** Nothing was named, but only one kind of thing is held in the hand and lit. */
export const inHand = (text: string) => / (hath|muh|hoth\w*) (me|par|pe) /.test(sound(text)) && / (jala|sulga) (raha|rahi|rha|rhi|lu|lun|du|dun) /.test(sound(text));
export const lighting = (text: string) => { const { s, t } = line(text); return (LIGHTING.test(s) && !/ (nahi|mat) /.test(s)) || LIGHTING_EN.test(t); };

const INSTEAD = heard("(isk[ie]|usk[ie]|ki|ke) (jagah|badle|bajay) (\\w+ ){0,3}(kya|kuch|lu|lun|khau\\w*|chabau\\w*)", "(kya|kuch) (\\w+ ){0,3}(isk[ie]|usk[ie]|ki|ke) (jagah|badle|bajay)", "(muh|mooh) (\\w+ )?chala(na|ne|u|te|ta|ti)( \\w+)*", "muh me (kuch|kya)( \\w+){0,3}");
const INSTEAD_EN = /\bwhat (can|should|do) i (eat|chew|have|use|do) instead\b|\bsomething (else )?to chew\b|\binstead of (it|this|that|gutkha|khaini|cigarettes?|tobacco)\b.*\bwhat\b/;
export const asksInstead = (text: string) => { const { s, t } = line(text); return INSTEAD.test(s) || INSTEAD_EN.test(t); };

const CALLING = heard("(fon|fone|phone|call|kol) (\\w+ )?(kar|laga|mila|ghuma) ?(lu|lun|u|un|du|dun|leta|leti)( \\w+)*", "(kisi|dost|bhai|didi|mumy|papa) (\\w+ )?(ko|se) (bat|phone|fone|call) (kar )?(kar )?(lu|lun|u|un)( \\w+)*", "should i call (someone|a friend|somebody|my \\w+)");
export const asksToCall = (text: string) => CALLING.test(sound(text)) && !/ (ex|eks|dukan|order|dealer|police|pulis) /.test(sound(text));

/** "The day passed", "I died laughing", "I work at a hospital", "nobody died". */
export const JUST_A_PHRASE = heard("(din|dopahar|sham|rat|raat|time|taim|vakt|samay|hafta|mahina|sal) (\\w+ )?guj?ar", "(bor|bore|boring|hans|haste|hasi|bhukh|garmi|thand|pyas|thak)\\w* (\\w+ ){0,3}mar", "(hospital|aspatal) (mein |me |main )?(kam|job|naukri|duti|duty)", "(game|gem|match|mach|film|movie|muvi|pikchar|picture|serial|level|leval|boss|hero|villain|bateri|battery|betri|fon|fone|phone|charger|laptop|gadi|bike|mobile|mobail|network|macha?r|cockroach) (\\w+ ){0,5}(mar|death|died|maut)", "(mar|died|maut|death) (\\w+ ){0,5}(game|gem|film|movie|muvi|pikchar|picture|match|serial|fon|phone|laughing|hansi)", "battery|bateri|betri", "(maut|death|died|accident|aksident) nahi");

// ---- Small talk, for when the AI cannot answer ----
const HELLO = /^ (hi+|hey+|helo|hellow?|hai|namaste|namaskar\w*|hola|salam|vanakam|namaskara\w*|sat sri akal|kem cho|(good|gud) (morning|evening|afternoon))( (yar|bhai|ji|there|dost|talab))* $/;
const WHO = heard("(tum|ap|aap|tu) (\\w+ )?(kaun|kon|kya) (ho|hai|hain)( \\w+)*", "(tumhara|apka|tera) nam( \\w+)*", "(who|vho|what|vhat) are (you|u)", "(tum|ap) (\\w+ )?(chat ?gpt|ai|robot|bot|insan|asli) ho( kya)?");
const INSULT = heard("(tum|tu|ap|ye|yeh) (\\w+ ){0,3}(bekar|bakvas|faltu|falatu|pagal|gadha|gadhe|stupid|stupidd?|useless|ghatiya|chutiy\\w*|bevkuf|bevakuf|idiot)( \\w+)?", "(bekar|bakvas|faltu|ghatiya|useless) (ho|hai|app|ap|bot|ai)( \\w+)?", "(shut up|chup (ho|kar|raho)\\w*|bhad me jao|you suck|you are (useless|stupid|dumb))", "samajh nahi (ata|aata) (tumhe|tujhe)");
const GOOD = heard("(pas|paas|select|selekt|promotion|pramoshan|topper) ho (gaya|gayi|gae|gaye)( \\w+)*", "(job|naukri|nokri|promotion|admission|visa|offer) (\\w+ )?(mil|lag|ho) (gayi|gaya|gai)( \\w+)*", "(bahut |aj )*(khush|happy) (hu|hun|hai)( \\w+)*", "(i got|got) (the |a )?(job|promotion|admission)( \\w+)*", "(jit|jeet) (gaya|gaye|gayi)( \\w+)*", "(beta|beti|baby) (hua|hui)( \\w+)*");
const SAD = heard("(job|naukri|nokri) (\\w+ )?(chali|chhut|chut|gayi|gai|nikal)\\w*( \\w+)*", "(bahut |bilkul |main |mai )*(akel[ai]|dukhi|udas|pareshan|tuta hua) (\\w+ ){0,2}(hu|hun|lag\\w*|feel\\w*)( \\w+)*", "(rona|rone) (a|ka)( \\w+)*", "(ro) (raha|rahi)( \\w+)*", "(bahut |very |so )(sad|lonely|down|alone)", "(man+|dil) (bahut )?(dukhi|udas|bhari|tut\\w*)( \\w+)*", "fail ho (gaya|gayi)( \\w+)*", "(jhagda|ladai) (ho gay\\w*|hua)( \\w+)*");
/** A fitting line for a greeting, a question about Talab, an insult, sadness or good news. null: something else. */
export function smallTalk(text: string, lang: Lang): Spoken | null {
  const { s, t } = line(text);
  if (t.trim().split(" ").length > 14) return null;
  if (HELLO.test(s) || HELLO.test(t)) return both(lang, (x) => x.hello);
  if (WHO.test(s)) return both(lang, (x) => x.notHuman);
  if (INSULT.test(s)) return plainText(lang, "fair");
  if (SAD.test(s) || (isHeavy(text) && !JUST_A_PHRASE.test(s))) return plainText(lang, "here");
  if (GOOD.test(s) && !/ (nahi|haar|har) /.test(s)) return plainText(lang, "yay");
  return null;
}
export const isInsult = (text: string) => INSULT.test(sound(text));
export const asksWho = (text: string) => WHO.test(sound(text));
/** "I want to talk about something else": the game or the idea is over, and they go on. */
const TOPIC = heard("(kuch|kuchh|koi|ek|dusri|dusra|alag|or|aur) (\\w+ ){0,2}bat(e|en|ein)? (kar\\w*|bata\\w*|puchh?\\w*|sun\\w*|bol\\w*|kah\\w*|hai)( \\w+)*", "bat (karo|karte|karni|karna|kare|karen|karenge)( \\w+)*", "(topic|topik|vishay) (\\w+ )?(bada?l|change|chenj)\\w*( \\w+)*");
const TOPIC_EN = /\b(talk|speak) (about )?(something|anything) else\b|\b(change|different|another) (the |of )?(topic|subject)\b|\b(can|let) (we|us|s) (just )?talk\b|\bi (want|need) to (talk|tell you|ask you)\b/;
export const newTopic = (text: string) => TOPIC.test(sound(text)) || TOPIC_EN.test(spell(normalize(text)));
export const isSad = (text: string) => SAD.test(sound(text));
