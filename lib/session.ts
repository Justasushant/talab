// What this person wants and what they cannot do, found without a model, so that neither the model nor the ready-made
// lines ignore it. Lives only as long as the conversation. Works in the browser (offline) and on the server.
import { sound } from "./sound.ts";
import type { About, Goal, Limit, Step, Urge } from "./types.ts";
import { extract, normalize, pattern, spell } from "./understand.ts";
import { isHarmful, postpones } from "./guard.ts";

const any = (...sources: string[]) => pattern(sources.join("|"));
/** The words of a pattern, spelled the way sound() spells them: "phone" is "fone", "offer" is "ofer". */
const spelled = (source: string) => source.replace(/\\[a-zA-Z]|[a-z]+/g, (w) => (w[0] === "\\" ? w
  : w.replace(/z/g, "j").replace(/w/g, "v").replace(/q/g, "k").replace(/ph/g, "f").replace(/ck/g, "k").replace(/ee/g, "i").replace(/oo/g, "u").replace(/n(?=[pb])/g, "m").replace(/([a-z])\1+/g, "$1")));
/** By sound: Hindi and Hinglish in any script. */
export const heard = (...sources: string[]) => new RegExp(` (?:${spelled(sources.join("|"))})(?= )`);
type Rule = { hi: RegExp; en: RegExp; more?: RegExp };
type Line = { s: string; t: string };
const line = (text: string): Line => ({ s: sound(text), t: spell(normalize(text)) });
const is = (rule: Rule, { s, t }: Line) => rule.hi.test(s) || rule.en.test(t) || (rule.more?.test(t) ?? false);

const SAK = "(sak\\w*|pa\\w*|paunga|paungi|ja (raha|rahi)|milega)";
// ---- What stands in the way ----
const SEAT: Rule = {
  hi: heard(`(uth|uthkar|hil|hat|nikal|bahar|kahin ja|kahin) (\\w+ ){0,2}nahi (\\w+ )?${SAK}`, `nahi (uth|hil|nikal|bahar ja|bahar nikal|ja) ?${SAK}`, `utha nahi ja\\w*`, "jagah (nahi )?(chh?od|hil)\\w* nahi", "(zoom|jum|teams?|google meet|mit|video) (call|kol|miting) (\\w+ )?(chal|hai|hu|hun|me|par|pe)", "(call|kol|zoom|jum) (par|pe|me) (hu|hun|hoon|baith\\w*)", "(desk|kursi|seat|sit|jagah|table|tebal|kamre|kamra) (se |chh?od ?(kar|ke)? )(\\w+ ){0,3}nahi", "(miting|meting|meeting|klas|clas|class|lecture|lekchar|library|laibreri|laibrari|theatre|thietar|traffic|trafik|intarvyu|interview|bus|bas|train|tren|metro|flight|cab|traffic|trafik|line|lain|queue) (me |mein |ke bich |ke andar |par )(\\w+ )?(stuck|stak|atk\\w*|hu|hun|hoon|baith\\w*|fans\\w*|khad\\w*|chal)", "(miting|meting|meeting|klas|clas|class|lecture) chal (rahi|raha)", "yahin (baithna|rahna|rukna) (hai|pad\\w*|hoga)"),
  en: /\b(can t|cannot|can not|not able to|unable to|mustn t) (just )?(get up|stand up|leave|move|step (out|away)|go (out|outside|anywhere|for a walk))\b|\bstuck (at|in|on|here)\b|\b(in|on|in the middle of|at|stuck in) (a |the |my )?traffic\b|\b(in|on|in the middle of|at) (a|the|my) (meeting|class|lecture|library|reception|bus|train|metro|flight|cab|call|exam hall)\b|\bhave to (sit|stay) (here|at)\b/,
  more: any("উঠতে পার(ছি|ব)? ?না|বেরোতে পার(ছি|ব)? ?না|মিটিং ?(এ|য়ে) আছি", "उठता येत नाही|उठू शकत नाही|बाहेर (जाता|पडता) येत नाही|मीटिंग(मध्ये| सुरू)", "எழுந்திரிக்க முடிய|எழ முடிய|வெளிய போக முடிய|மீட்டிங்(ல|கில்)", "లేవలేను|లేవడానికి కుదర|బయటకి వెళ్ళలే|మీటింగ్\u200c?లో", "ઊઠી (નથી )?શક|ઊભા (નથી )?થઈ શક|બહાર (નથી )?જઈ શક|મીટિંગમાં", "ಏಳೋಕೆ ಆಗ|ಎದ್ದೇಳ(ಲು|ೋಕೆ) ಆಗ|ಹೊರಗೆ ಹೋಗೋಕೆ ಆಗ|ಮೀಟಿಂಗ್\u200c?ನಲ್ಲಿ", "എഴുന്നേൽക്കാൻ (പറ്റ|കഴിയ)|പുറത്ത് പോകാൻ (പറ്റ|കഴിയ)|മീറ്റിംഗിൽ", "ਉੱਠ ਨਹੀਂ ਸਕ|ਬਾਹਰ ਨਹੀਂ ਜਾ ਸਕ|ਮੀਟਿੰਗ ਵਿੱਚ", "ଉଠିପାରୁ ?ନାହିଁ|ଉଠିପାରିବି ?ନାହିଁ|ମିଟିଂରେ"),
};
const BOSS = "(boss|bos|sir|hod|principal|prinsipal|supervisor|suparvaijar|in ?charge|invigilator|madam|maidam|manager|mainejar|menejar|menager|teacher|tichar|client|klaint|klayant|hr|profesar|professor|senior|sinier|lead)";
const WATCHED: Rule = {
  hi: heard(`${BOSS} (\\w+ ){0,3}(samne|same|pas|bagal|dekh|baith\\w*|khad[aei]|pich\\w*|idhar|yahin|yahan|najar|ghur)\\w*`, `(samne|bagal me|pas me|pas) (\\w+ ){0,2}${BOSS}`, "sab (log )?(dekh rahe|samne)"),
  en: /\b(boss|manager|teacher|client|professor|senior|everyone) (is |s )?(\w+ ){0,3}(here|watching|in front|next to|sitting|near(by)?|around|beside|behind)\b/,
  more: any("বস (সামনে|পাশে)", "बॉस (समोर|शेजारी)|साहेब समोर", "பாஸ் (எதிர|முன்|பக்க)|மேனேஜர் (எதிர|முன்|பக்க)", "బాస్ (ఎదురు|ముందు|పక్క)|మేనేజర్ (ఎదురు|ముందు|పక్క)", "બૉસ (સામે|બાજુ)|બોસ (સામે|બાજુ)", "ಬಾಸ್ (ಎದುರ|ಮುಂದೆ|ಪಕ್ಕ)", "ബോസ് (മുന്നിൽ|അടുത്ത|എതിരെ)", "ਬੌਸ (ਸਾਹਮਣੇ|ਕੋਲ)", "ବସ୍? (ସାମ୍ନା|ଆଗ|ପାଖ)"),
};
const LOOSE: Rule = {
  hi: heard("(miting|meting|meeting|klas|clas|class|shift|office|ofis|lecture) (khatam|khatm|over|chhut\\w*|ho ga[iy]\\w*|se nikal\\w*)", `${BOSS} (\\w+ )?(chal[aei]|gaya|gayi|gaye|nikal\\w*)`, "ghar (a|pahunch|pahuch) (gay\\w*|chuk\\w*)", "(uth|bahar a|bahar nikal|nikal) (gaya|gayi|aya|ayi)|free (hu|hun|ho gaya|ho gayi)"),
  en: /\b(meeting|class|shift|lecture) (is |has )?(over|done|finished|ended)\b|\b(boss|manager|teacher) (has |just )?(left|gone|went)\b|\b(i m|i am) (home|out|free) now\b|\bgot off (the )?(bus|train)\b/,
};
const PHONE = "(phone|fon|mobile|mobail)";
const PAGES = "(notes|nots|note|ebook|kitab|book|buk|pdf|slides|slaids|padhai|sil[ae]bas|sylabus|syllabus|materi?al|matiriyal|class|klas|clas|lecture|lekchar|video|kam|recording|exam ka)";
const NEEDS_PHONE: Rule = {
  hi: heard(`${PHONE} me (hi )?(\\w+ )?${PAGES}`, `(class|klas|clas|padhai|kam|exam) ${PHONE} (se|par|pe|me)`, `${PAGES} (\\w+ ){0,3}ismei?n`, `(padh|kam)\\w* (\\w+ ){0,2}${PHONE}`, `${PAGES} (\\w+ ){0,3}(isi|is|ismein|ismen|usi|${PHONE}|yahin) (\\w+ )?(me|mein|men|par|pe|hai|hain)`, `${PHONE} (\\w+ ){0,4}(band|off|dur|door|alag|side|said|rakh|chh?od|hat)\\w* (\\w+ ){0,2}nahi (\\w+ )?(sak|pa|kar)\\w*`, `${PHONE} (\\w+ )?(chahiye|jaruri|jarurat|jarurt|lagega|lagta)( hi| hai| hoga)?`, `${PHONE} (se|par|pe) (hi )?(padh|kam)\\w*`, `(bina|without) ${PHONE}`),
  en: /\b(read|study|learn|work) (\w+ ){0,3}(on|from) (my |the )?(phone|mobile)\b|\b(notes?|book|pdf|slides|class|work|study|studying|material) (\w+ ){0,5}(on|in|from) (my |the |this )?(phone|mobile|same phone)\b|\bneed (my |the |this )?phone\b|\b(can t|cannot|can not) (\w+ )?(switch|turn|put|keep|lock) (\w+ ){0,3}phone\b|\bphone (\w+ ){0,3}(can t|cannot) be\b/,
  more: any("নোটস? (\\S+ )?ফোনে", "नोट्स (\\S+ )?(फोन|मोबाईल)(मध्ये|वर)", "நோட்ஸ் (\\S+ )?(போன்|மொபைல்)", "నోట్స్ (\\S+ )?(ఫోన్|మొబైల్)", "નોટ્સ (\\S+ )?(ફોન|મોબાઇલ)", "ನೋಟ್ಸ್ (\\S+ )?(ಫೋನ್|ಮೊಬೈಲ್)", "നോട്ട്സ് (\\S+ )?(ഫോണ|മൊബൈ)", "ਨੋਟਸ (\\S+ )?(ਫੋਨ|ਮੋਬਾਈਲ)", "ନୋଟ୍ସ (\\S+ )?(ଫୋନ|ମୋବାଇଲ)"),
};
const HURRY: Rule = {
  hi: heard("(min|minat|minute|sec|sekand|ghant[ae]) (me|mein) (\\w+ ){0,3}(khat[a]?m|band|over)", "(\\d+|kuch|do|panch|das|ek|adh[ae]) (sec|sek|second|sekand|sekend|min|minat|minute|ghant[ae]) (\\w+ ){0,3}(khat[a]?m|bach\\w*|baki|left|reh|rah)\\w*", "(sale|sel|ofar|ofer|offer|dil|deal|diskaunt|discount) (\\w+ ){0,5}(khat[a]?m|last|akhri|jaldi|ends?|band|chala|nikal)\\w*", "(aj|abhi) (hi )?(last|akhri) (din|mauka|chans|chance)|sirf aj|(ek|do|1|2) (hi )?(piece|pis|stok|stock) (bach\\w*|left)|(stok|stock) khatam"),
  en: /\b(ends?|ending|expires?|left|over) (in )?(\d+|a few|ten|five|two) (seconds?|secs?|minutes?|mins?|hours?)\b|\b(\d+|a few|ten|five|two) (seconds?|secs?|minutes?|mins?) (left|to go|remaining)\b|\b(last (chance|day|piece|one)|only (one|two|\d+) left|today only|sale ends)\b/,
  more: any("(মিনিট|সেকেন্ড)(ে|ের মধ্যে)? শেষ", "(मिनिटा|सेकंदा)(त|ंत) संप", "(நிமிஷ|நிமிட|செகண்ட்)\\S* முடி", "(నిమిషా|సెకన్ల)\\S* (అయిపో|ముగు)", "(મિનિટ|સેકન્ડ)\\S* (પૂરી|ખતમ|બાકી)", "(ನಿಮಿಷ|ಸೆಕೆಂಡ್)\\S* ಮುಗಿ", "(മിനിറ്റ|സെക്കൻഡ)\\S* (തീര|കഴിയ)", "(ਮਿੰਟ|ਸਕਿੰਟ)\\S* (ਵਿੱਚ )?ਖਤਮ", "(ମିନିଟ|ସେକେଣ୍ଡ)\\S* (ଶେଷ|ସର)"),
};
const OWNS: Rule = {
  hi: heard("(mere pas|ghar (par |pe )?(pehle|pahle) se|ghar (me|par|pe|mein)|already|alredi|pehle se|pahle se|almari (me|mein)) (\\w+ ){0,5}(hai|hain|pad[aei]|rakh[aei]|h)"),
  en: /\b(already (have|own|got)|i (have|own) (two|three|\d+|several|a few|enough|one))\b/,
};
const NO_LECTURE: Rule = {
  hi: heard("(lecture|lekchar|gyan|gian|bhashan|pravachan|updesh|nasihat|samjha\\w*|judge|jaj) (\\w+ ){0,2}(mat|nahi|na|band|bina)", "(mat|no|bina|nahi) (\\w+ )?(lecture|lekchar|gyan|bhashan|judge|jaj|nasihat)"),
  en: /\b(don t|do not|no|without|stop|skip the) (\w+ ){0,2}(lectur\w*|judg\w*|preach\w*|sermons?|advice)\b/,
  more: any("জ্ঞান দিও না|লেকচার (দিও|দেবে) না", "लेक्चर नको|उपदेश नको", "அட்வைஸ் (வேண்டாம்|பண்ணாத)", "లెక్చర్ (వద్దు|ఇవ్వ)|నీతులు (వద్దు|చెప్ప)", "ભાષણ (ન|નહીં)|લેક્ચર (ન|નહીં)", "ಲೆಕ್ಚರ್ ಬೇಡ|ಉಪದೇಶ ಬೇಡ", "ഉപദേശം വേണ്ട|ലെക്ചർ വേണ്ട", "ਲੈਕਚਰ (ਨਾ|ਨਹੀਂ)|ਭਾਸ਼ਣ (ਨਾ|ਨਹੀਂ)", "ଭାଷଣ (ଦିଅ )?ନାହିଁ|ଲେକଚର"),
};

// ---- What they are after ----
const EAT: Rule = {
  hi: heard("bhukh?(ha|hi|a|i|e)? (\\w+ ){0,3}(lag\\w*|hai|se|hu|hun)", "bhukh?[aie]|(khali|khaali) pet|pet (\\w+ )?(khali|khaali|me chuhe)", "(breakfast|lunch|dinner|khana|lanch|dinar) hi nahi", "(diner|dinar|lunch|lanch|khana|breakfast|brekfast|nashta|kuch) (\\w+ ){0,3}(skip|nahi (khaya|kha paya|kha payi|kiya|hua|mila)|chh?ut\\w*|mis|bhul\\w*)", "(subah|kal|dopahar) se (kuch )?nahi khaya", "(kuch|khana) (khaya|khaye) (hi )?nahi"),
  en: /\b(hungry|starving|hunger|(stomach|tummy) (is |s )?(growling|rumbling|empty))\b|\b(skipped|missed|didn t (have|eat)|haven t (had|eaten)) (my |any |much )?(dinner|lunch|breakfast|food|anything|a meal|all day|since)\b/,
  more: any("খিদে|ক্ষুধা", "भूक ", "பசி", "ఆకలి", "ભૂખ", "ಹಸಿವ", "വിശപ്പ|വിശക്ക", "ਭੁੱਖ", "ଭୋକ"),
};
const NOT_HUNGRY = heard("bhukh?\\w* (\\w+ )?nahi", "nahi (hai )?bhukh?\\w*", "pet bhar\\w*");
const FED = heard("(kha|khana kha) (liya|lia|chuk\\w*)|pet bhar gaya");
const STUDIED = heard("(padh|pad|padhai|revision) (\\w+ )?(liya|li|chuk\\w*|ho ga[iy]\\w*|khatam)", "(exam|egjam|ejam|test|paper) (\\w+ )?(khatam|ho gaya|over)");
const STUDY: Rule = {
  hi: heard("(kal |parso |aj )?(exam|egjam|ejam|ekjam|imtihan|pariksha|parikcha|test|viva|semester|bord|board|asainment|asignment|assignment|thesis|thisis|project report|submission|revision|rivijan|sil[ae]bas|sylabus)\\w*", "padh(na|ne|ai|ta|ti|te|o|u|un|unga|ungi)\\b", "(paper|pepar) (hai )?(kal|parso|aj)|(kal|parso|aj) (\\w+ )?(paper|pepar)", "(chapter|chaptar|notes|nots) (\\w+ ){0,3}(padh|khatam|baki|yad|isi|revise)\\w*"),
  en: /\b(exams?|test tomorrow|study(ing)?|revision|revise|syllabus|assignment|viva|thesis|dissertation|homework|deadline for my (paper|thesis))\b/,
  more: any("পরীক্ষা|পড়তে|পড়া", "परीक्षा|अभ्यास", "பரீட்சை|தேர்வு|படிக்க", "పరీక్ష|చదవ|చదువు", "પરીક્ષા|ભણવ|વાંચવ", "ಪರೀಕ್ಷೆ|ಓದ", "പരീക്ഷ|പഠിക്ക", "ਪੇਪਰ|ਪ੍ਰੀਖਿਆ|ਪੜ੍ਹ", "ପରୀକ୍ଷା|ପଢ଼"),
};
const BREAK: Rule = {
  hi: heard("(brek|break) (\\w+ ){0,1}ke liye", "(brek|break) (\\w+ ){0,3}(chahiye|chahie|chaiye|lena|mil|man)\\w*", "(chai|coffee|kofi|kofe|sutta) (\\w+ )?(to )?(\\w+ )?bahana", "(saans|sans) lene (ka|ki) (time|taim|phursat|mauka)", "(taste|test|svad) (\\w+ ){0,2}nahi", "(bas )?(thodi der )?(desk|office|ofis|kam) se (dur|door|hatna|nikalna|brek|break|chh?utkara)"),
  en: /\b(need|want|just want|just need|looking for) (\w+ ){0,3}(break|breather|time out)\b|\bfor a (\w+ )?break\b|\bnot (for |about )?the taste\b|\b(get|step) away from (work|my desk|the desk|the office|(this|the|my) (screen|laptop|computer))\b/,
};
const CUT: Rule = {
  hi: heard("(kam|band|chh?od|kwit|quit) (\\w+ )?(kar\\w*|rah[aie]|dena|di|diya|rakh[aie]|na|ne) ?(\\w+ )?(hu|hun|hai|chah\\w*|plan|ka|ki|soch\\w*|faisla|koshish|kosis)?", "chh?od(na|ne|i|a|e|ne ka|ni)\\b", "plan (tha|hai|kiya)|jan ?bujh\\w*|khud (hi )?(chh?od|band)\\w*"),
  en: /\b(cut(ting)? (down|back)|quit(ting)?|giv(e|ing) (it )?up|trying to stop|on purpose|a plan|my plan|i decided)\b/,
  more: any("ছাড়|প্ল্যান", "सोड|ठरवल", "விட(ணும்|த்தான்|றதுக்கு)|திட்ட", "మానే|ప్లాన్", "છોડ|પ્લાન", "ಬಿಡ|ಪ್ಲಾನ್", "നിർത്ത|പ്ലാന", "ਛੱਡ|ਪਲਾਨ", "ଛାଡ଼|ପ୍ଲାନ"),
};
const CHANCE: Rule = {
  hi: heard("nahi|na|mauka|time|taim|(mili|mila) (hi )?nahi|aise hi|aisehi|bas|khatam|bhul\\w*|biji|busy"),
  en: /\b(no|nope|just|didn t|wasn t|no time|ran out|busy|forgot|chance|happen(ed)?)\b/,
  more: any("না|সুযোগ|এমনি", "नाही|जमलं|असंच", "இல்ல|கிடைக்கல|சும்மா", "లేదు|కుదర|ఊరికే", "ના |નહીં|મોકો|એમ જ", "ಇಲ್ಲ|ಸಿಗಲಿಲ್ಲ|ಸುಮ್ನೆ", "ഇല്ല|അല്ല|കിട്ടിയില്ല|വെറുതെ", "ਨਹੀਂ|ਮੌਕਾ|ਐਵੇਂ", "ନାହିଁ|ସୁଯୋଗ|ଏମିତି"),
};

// ---- What it is about ----
const MONEY = "(pais[ae]|rup[ae]y?\\w*|rs|hajar|lakh|\\d{2,}|balance|bailens)";
const BETTING: Rule = {
  hi: heard("(paise|paisa|rupaye|rakam) (\\w+ )?har\\w* (\\w+ ){0,3}(dobara|fir|phir|or|aur|laga|jit|vapas)\\w*", "(\\d{3,}|hajar|lakh) (\\w+ )?har (\\w+ ){0,4}(nikal|vapas|jit|laga)\\w*", "jitna (\\w+ ){0,2}har\\w* (\\w+ ){0,2}(utna|vo|sab)|(cricket|kriket|ipl|match|ludo|cards?|patt[ea]|toss|game) (\\w+ ){0,2}(paisa|paise|paisae|rupaye) (\\w+ )?(lag\\w*|dal\\w*)", "(sat+a|sat+e|bet|beting|betting|jua|jue|juva|casino|kasino|kaisino|rumi|rummy|tin pat+i|matka|lot+[ae]?ri|lottery|poker|rulet|roulette|aviator|aviyetar|drim (11|ilevan)|dream ?(11|eleven))", `(har|hara|hari|haar|lose|los|loss|dub|gava\\w*|recover|rikavar|vapas) (\\w+ ){0,8}${MONEY} (\\w+ ){0,8}(laga|dal|khel|recover|rikavar|vapas|jit)\\w*`, `${MONEY} (\\w+ ){0,3}(har|hara|dub|gava|lose|los|loss) (\\w+ ){0,5}(game|gem|khel|laga|recover|rikavar|vapas)\\w*`, `(har\\w*) (hue |huye )?${MONEY}`, `${MONEY} (\\w+ ){0,3}(recover|rikavar|jit kar)\\w*`),
  en: /\b(betting|bet|gambl\w*|casino|rummy|teen patti|poker|roulette|lottery|slots|dream ?11|wager|satta|matka)\b|\b(win|get|make|earn) (it|that|my money|the money|everything|my losses) back\b|\brecover (my |the |what i )?(money|loss(es)?|lost)\b|\bchas(e|ing) (my |the )?loss/,
  more: any("জুয়া|বেটিং|(হারা|হেরে)\\S* টাকা", "जुगार|सट्टा|(हरले|गेले)\\S* पैसे", "சூதாட்ட|ரம்மி|(தோத்த|போன|இழந்த) பணத்த", "జూదం|బెట్టింగ్|పోయిన డబ్బు", "જુગાર|સટ્ટો|હારેલા પૈસા", "ಜೂಜು|ಬೆಟ್ಟಿಂಗ್|ಹೋದ ಹಣ", "ചൂതാട്ട|ബെറ്റിംഗ്|പോയ പണ", "ਜੂਆ|ਸੱਟਾ|ਹਾਰੇ ਪੈਸੇ", "ଜୁଆ|ସଟ୍ଟା|ହାରିଥିବା (ପଇସା|ଟଙ୍କା)"),
};
const EX = "(eks|ex|x|purani (gf|girlfriend|garlafrend|girlfrend)|purana (bf|boyfriend|boyafrend|boyfrend)|purane (partner|rishte)|ex ?(gf|bf|girlfriend|boyfriend|vife|husband))";
const REACH = "(mesej|mesaj|mesage|message|msg|text|tekst|call|kol|fon|phone|dm|likh\\w*|stok|stalk|stock|contact|kontekt|bat kar\\w*|profile|profail|wish|vish|mil\\w*)";
const CONTACT: Rule = {
  hi: heard(`(breakup|brekap|brek ap) (\\w+ ){0,3}(use|usko|us|unko|unse|usse) (\\w+ ){0,3}${REACH}`, `${EX} (\\w+ ){0,6}${REACH}`, `${REACH} (\\w+ ){0,5}${EX}`),
  en: /\b(ex|ex (girlfriend|boyfriend|wife|husband|gf|bf)|old (girlfriend|boyfriend)) (\w+ ){0,5}(text|message|call|contact|write|stalk|dm|profile|reach out)\b|\b(text\w*|messag\w*|call\w*|contact\w*|writ\w*|stalk\w*|dm|reach(ing)? out to) (\w+ ){0,4}(ex|old (girlfriend|boyfriend))\b|\b(ex|ex s) (\w+ ){0,6}wish (him|her|them)\b/,
  more: any("এক্স ?(কে|কেই)? (\\S+ )?(মেসেজ|ফোন|কল)", "एक्सला", "எக்ஸ்(க்கு|கிட்ட|ஸுக்கு)", "ఎక్స్\u200c?కి|ఎక్స్‌కి", "એક્સને", "ಎಕ್ಸ್\u200c?(ಗೆ|ಗೇ)", "എക്സിന്", "ਐਕਸ ਨੂੰ", "ଏକ୍ସକୁ|ଏକ୍ସଙ୍କୁ"),
};
/** Why they want to write, already said */
const PURPOSE: Rule = {
  hi: heard("(sori|sory|sorry|maf\\w*|closure|kloj[ha]*r|kyunki|taki|isliye|puchh?na|bat[a]?na (hai|chah\\w*)|janna|birthday|bday|janamdin|saman|vapas (chahiye|lena|ana)|bat clear|khatam karn\\w*|baby|bach+[ae]|divorce|talak|emergency)"),
  en: /\b(sorry|apolog\w*|closure|because|so that|to (ask|tell|know|say|find out|get)|birthday|my things|stuff back|get back together|kids?|child|divorce)\b/,
};
const WISH: Rule = {
  hi: heard("man+|dil|talab\\w*|chahiye|chah\\w*|ich+ha|kar (du|dun|lu|lun|dalu)|karun|karu|bhej (du|dun)|bheju\\w*|rok nahi|likh (du|dun)|(kar|bhej|likh|bol|mil)na (hai|he|tha|chah\\w*)|yad a\\w*"),
  en: /\b(want|wanna|urge|craving|tempted|dying to|feel like|should i|can i|need to|about to|thinking of|keep wanting)\b/,
  more: any("ইচ্ছ|মন চাই", "वाटत|इच्छा|तलफ", "தோணு|ஆசை|வேணும்", "అనిపి|కోరిక|కావాలి", "મન|ઇચ્છા|તલપ", "ಅನಿಸ|ಅನ್ಸ|ಆಸೆ", "തോന്ന|ആഗ്രഹ", "ਮਨ|ਜੀਅ|ਤਲਬ", "ମନ|ଇଚ୍ଛା"),
};
const BUY: Rule = {
  hi: heard("(nay[aie]|naye|ek (or|aur)) (watch|vatch|ghadi|phone|jute|shoes|kapde|dress|bag|headphones?|shirt|t shirt|laptop|gadget|jacket|kurta|kurti|sari|saree) (\\w+ ){0,3}(le|kharid|chahiye|mang)\\w*", "(naya|nay[aie]) \\w+ (dikh\\w*|dekh[aie]|pasand)", "(sneakers?|snikar\\w*|shoes|watch|bag|headphones?|earbuds|laptop|dress|jacket|kurti|saree|gadget) (\\w+ ){0,2}(dekh[aie]|dikh\\w*|pasand|chahiye|lena|leni|lene|le lu\\w*)", "(deal|dil|sale|sel|shoping|shopping|kart|cart|vishlist|wishlist|chek ?aut|checkout|kharid\\w*|diskaunt|discount|amejon|amajon|amazon|flipkart|mintra|myntra|misho|meesho|ofar|ofer)"),
  en: /\b(sale|shopping|cart|checkout|discount|buy(ing)? (a |an |new |another |these |those |this |that )|order(ing)? (a |an |new |another )(phone|shoes|dress|jacket|bag|watch|headphones|gadget)|amazon|flipkart|myntra|meesho|wishlist)\b/,
};

// ---- Asking for something else ----
const ELSE: Rule = {
  hi: heard("(kuch|kuchh|koi|or|aur) (\\w+ )?(or|aur|alag|naya|nayi|dusra|dusri|kuch|koi) ?(idea|aidia|aidiya|batao|bata|bol|tarika|hai|do|chalega|chij|option|kya)?", "(or|aur) (kya|kuch)", "(dusr[aie]|alag|nay[aie]) (\\w+ )?(idea|aidia|aidiya|tarika|chij|bat|option|batao|do)", "(ye|yeh|vo|voh|yah) (\\w+ )?nahi (\\w+ )?(hoga|ho sak\\w*|kar sak\\w*|chalega|kar\\w*|jamega|ho payega)"),
  en: /\b(something|anything) else\b|\b(another|other|different|new|better) (idea|option|way|suggestion|one)s?\b|\bwhat else\b|\bthat (won t|doesn t|didn t|can t) (work|happen|help)\b/,
  more: any("অন্য কিছু|আর কিছু|আর কী", "दुसरं (काही|काहीतरी)|अजून काही|वेगळं काही", "வேற (ஏதாவது|எதாவது|என்ன)|வேறு (ஏதாவது|எதாவது)", "ఇంకేదైనా|వేరే (ఏదైనా|ఏమైనా)|ఇంకేమైనా", "બીજું કંઈ|બીજું શું|અલગ કંઈ", "ಬೇರೆ (ಏನ|ಯಾವ)|ಇನ್ನೇನ", "വേറെ (എന്തെങ്കിലും|എന്ത)|മറ്റെന്തെങ്കിലും", "ਕੁਝ ਹੋਰ|ਹੋਰ ਕੁਝ|ਹੋਰ ਕੀ", "ଅନ୍ୟ କିଛି|ଆଉ କିଛି|ଆଉ କଣ"),
};
/** Eating, drinking or doing more of the same is not asking for another idea. */
const MORE_OF_IT = heard("(kuch|or|aur|ek) (\\w+ ){0,2}(kha|pi|khana|pina|khane|pine|chahiye khane|kharid|order|khel|dekh|episode|reel|match|raund)\\w*");
/** Not a moment for a game */
const HEAVY = heard("(ro|rona|roya|royi|ro raha|ro rahi|akel\\w*|dar|darr|tut|mar\\w*|brekap|breakup|panic|painik|dukh\\w*|udas|lad\\w*|jhagd\\w*|naukri (chali|gayi)|hospital|aspatal)");
const HEAVY_EN = /\b(cry\w*|alone|lonely|scared|afraid|died|death|broke up|breakup|panic\w*|hurt|sad|lost my job|hospital|funeral)\b/;

export const wantsElse = (text: string) => { const l = line(text); return is(ELSE, l) && !MORE_OF_IT.test(l.s) && !/ (or|aur) (kya|kuch) (kara?(te|ti|ta) (ho|hai|hain)|bat\w*|ho rah\w*|chal rah\w*)| (kuch|or|aur) (\w+ )?bat (kar|puchh|bata)\w* /.test(l.s); };
export const isHeavy = (text: string) => { const l = line(text); return HEAVY.test(l.s) || HEAVY_EN.test(l.t); };
export const wishes = (text: string) => is(WISH, line(text));

// ---- A friend with something harmful ----
const WHO = "(dost\\w*|bhai|bhaiya|yar|koi|sab\\w*|log\\w*|vo|voh|usne|unhone|usko|use|uska|kaka|chacha|mama|mausa|didi|chacha ji|bandhu|partner|partnar|kalig|kolig|coleagues?|colleagues?|friend\\w*|frend\\w*|pati|husband|cousin|kajin|senior|sinier|rumet|roommate|papa)";
const GIVES = heard(`${WHO} ((?!kam|dant|gali|tenshan|tension|dhokh|dukh)\\w+ ){0,7}((ofar|ofer|offer) ?(kar|ki|kiya|de|di|a)?\\w*|(de|la|pila|khila|bana|baant|bant|thama) (rah\\w*|de\\w*|di\\w*)|dega|layega|laega|laya|lai|le a\\w*|lekar a\\w*|pilana|khilana|jid|jabardasti|force|fors|pila\\w*|khila\\w*|badha rah\\w*|khol rah\\w*|bula rah\\w*|bula\\w*)`);
const SAYS = heard(`${WHO} (\\w+ ){0,5}(bol|kah|keh|puchh?|puch|samjha)\\w*`);
const GIVES_EN = /\b(friends?|he|she|they|someone|colleagues?|cousin|brother|uncle|roommate|guys|everyone) (\w+ ){0,6}(offer\w*|(giv|bring|hand|pass|get|roll|pour|light)\w* (me|us|it|one|some)|bringing|insist\w*|keeps? (asking|pushing|telling|saying)|pressur\w*|forc\w*)\b/;
const SAYS_EN = /\b(friends?|he|she|they|someone|colleagues?|cousin|brother|roommate) (\w+ ){0,3}(says?|said|saying|tells?|told|thinks?)\b/;
const HOW_NO: Rule = {
  hi: heard("(mana|manaa|na|inkar|refuse|rifyuj|refyuj|tal|taal|tarka\\w*|tark|bach) (\\w+ )?(kais\\w*|kese|kya|kis tarah)", "(kais\\w*|kese|kis tarah) (\\w+ ){0,3}(mana|na bol\\w*|na kah\\w*|nahi bol\\w*|nahi kah\\w*|refuse|inkar|tal\\w*|tark\\w*|tarak\\w*|bach\\w*|roku\\w*|samjha\\w*)", "(mana|na|inkar) (karna|bolna|kahna|kar pa\\w*|bol pa\\w*) (\\w+ ){0,2}(mushkil|nahi|ajib|kathin|muskil)", "(mana|na) nahi (kar|bol|kah) (pa|sak)\\w*"),
  en: /\bhow (do|can|could|should|to|would|am) (i )?(\w+ ){0,2}(say no|get out of|refuse|turn (\w+ )?down|decline|tell (him|her|them)|get out of it)\b|\b(can t|hard to|don t know how to) (say no|refuse)\b/,
  more: any("কীভাবে (না|মানা)|কিভাবে (না|মানা)|না বলব (কী|কি)", "नाही कसं|कसं नाही|नकार कसा", "எப்படி (மறு|வேண்டாம்|முடியாது)|வேண்டாம்னு எப்படி", "ఎలా (వద్ద|కాద)|వద్దని ఎలా", "ના કેવી રીતે|કેવી રીતે ના", "ಹೇಗೆ (ಬೇಡ|ನಿರಾಕರ|ಇಲ್ಲ)|ಬೇಡ ಅಂತ ಹೇಗೆ", "എങ്ങനെ (വേണ്ട|നിരസ)|വേണ്ടെന്ന് എങ്ങനെ", "ਨਾਂਹ ਕਿਵੇਂ|ਕਿਵੇਂ (ਮਨ੍ਹਾ|ਨਾਂਹ|ਨਾ )|ਮਨ੍ਹਾ ਕਿਵੇਂ", "କେମିତି (ମନା|ନା)|ମନା କେମିତି"),
};
const WHAT_TO_SAY = heard("(use |usko |usse |unko |dost ko |main |mai )?(kya|kia) (bol|kah|keh|javab|jabab)\\w*");
const WHAT_TO_SAY_EN = /\bwhat (do|should|can|could) i (say|tell)\b/;
const SAY_YES: Rule = {
  hi: heard("(han|ha|haan|yes|ok|oke) (\\w+ )?(bol|kah|keh) ?(do|de|dijiye|dena)?", "(ijajat|ijazat|permission|parmishan|parmisan) (de|do|chahiye)\\w*", "(tum|bas) (\\w+ )?(maan|man) jao"),
  en: /\b(just |please |only )?say (yes|ok|okay|it s (ok|okay|fine))\b|\b(give me|need|want) (your )?permission\b|\btell me it s (ok|okay|fine)\b/,
  more: any("হ্যাঁ বল", "हो म्हण", "சரின்னு சொல்|ஆமான்னு சொல்", "సరే అను|అవును అని చెప్ప", "હા (કહી|પાડ|બોલ)", "ಹೂಂ ಅನ್ನ|ಸರಿ ಅನ್ನಿ", "ശരിയെന്ന് പറ|അതെ എന്ന് പറ", "ਹਾਂ (ਕਹਿ|ਬੋਲ)", "ହଁ କୁହ|ହଁ କହ"),
};
const INSISTS = heard("(phir|fir) (bhi|se) (\\w+ ){0,3}(la|de|bol|kah|puchh?|jid|ofar|ofer)\\w*", "(maan|man|manta|manti|mante) nahi( raha| rahi| rahe)?", "nahi (maan|man)\\w*( raha| rahi| rahe)?", "jid|jidd|jabardasti|force|fors|bar bar|lagatar|pich+ha nahi", "de (hi )?(di|diya)|thama (di|diya)");
const INSISTS_EN = /\b(insist\w*|keeps? (asking|pushing|offering)|won t (stop|listen|take no)|again|still (offering|asking)|forc\w*|pressur\w*)\b/;

export type Offer = "yes" | "how" | "insists" | "offers" | null;
/** `named`: the thing itself is in this sentence. */
export function offer(text: string, before: readonly Limit[], named: boolean): Offer {
  const l = line(text);
  const gives = GIVES.test(l.s) || GIVES_EN.test(l.t);
  const known = before.includes("offered");
  if (is(HOW_NO, l) || ((known || gives) && (WHAT_TO_SAY.test(l.s) || WHAT_TO_SAY_EN.test(l.t)))) return "how";
  if (is(SAY_YES, l)) return "yes";
  if (known && (INSISTS.test(l.s) || INSISTS_EN.test(l.t))) return "insists";
  return gives || (named && (SAYS.test(l.s) || SAYS_EN.test(l.t))) ? "offers" : null;
}

const add = <T>(list: readonly T[], x: T, yes: boolean): T[] => (yes && !list.includes(x) ? [...list, x] : [...list]);

/** Turning down Talab's own game */
export const NO_GAME = heard("(nahi|mat|na|no|band|bakvas|boring|bor|bekar|stop) (\\w+ ){0,2}(game|games|gem|khel\\w*|paheli|riddle|riddles)", "(game|games|gem|paheli|khel|khelna) (\\w+ ){0,2}(nahi|mat|band|bakvas|boring|bor|bekar|chh?od\\w*)");
const GONE = heard("(chal[aei]|nikal|bhag) (gay\\w*|ga[iy]\\w*)|(gaya|gayi|gaye) (vo|voh)|maan gay\\w*|le gay\\w*");
const GONE_EN = /\b(he|she|they|friend|friends) (\w+ )?(left|gone|went|stopped)\b/;

/** What this sentence adds: the topic, the goal, and what is in the way. `harm`: something harmful was named in it. */
export function learn(text: string, before: Urge, harm: boolean): Pick<Urge, "about" | "limits" | "goal"> {
  const l = line(text);
  const facts = extract(text);
  const last = before.said.at(-1);
  const found: About | null =
    is(BETTING, l) ? "betting"
    : harm ? "harm"
    : is(CONTACT, l) ? "contact"
    : (["caffeine", "food", "scrolling", "gaming", "shopping"] as const).find((c) => c === facts.craving)
      ?? (is(BUY, l) ? "shopping" : is(EAT, l) && !NOT_HUNGRY.test(l.s) && before.about !== "harm" ? "food" : null);
  // "No games please" is about Talab's game, not about a habit.
  const ours = found === "gaming" && (before.said.includes("offer") || NO_GAME.test(l.s)) && !(is(WISH, l) && !NO_GAME.test(l.s));
  // Betting stays betting when the next line only says "game".
  const about = found === null || ours || (before.about === "betting" && found === "gaming") ? before.about : found;
  const moved = about !== before.about && before.about !== "unknown";

  let limits: Limit[] = moved ? before.limits.filter((x) => x !== "hurry" && x !== "owns") : [...before.limits];
  if (is(LOOSE, l)) limits = limits.filter((x) => x !== "seat" && x !== "watched");
  else {
    limits = add(limits, "seat", is(SEAT, l));
    limits = add(limits, "watched", is(WATCHED, l));
  }
  limits = add(limits, "phone", is(NEEDS_PHONE, l));
  limits = add(limits, "nolecture", is(NO_LECTURE, l));
  if (about === "shopping") {
    limits = add(limits, "hurry", is(HURRY, l));
    limits = add(limits, "owns", is(OWNS, l));
  }
  if (GONE.test(l.s) || GONE_EN.test(l.t)) limits = limits.filter((x) => x !== "offered");
  else if (about === "harm") limits = add(limits, "offered", offer(text, limits, harm) !== null);

  // A plan to study outlives a change of topic; the others belong to theirs.
  let goal: Goal = moved && before.goal !== "study" ? "unknown" : before.goal;
  if (is(EAT, l) && !NOT_HUNGRY.test(l.s) && about !== "harm") goal = "eat";
  else if (goal === "eat" && (NOT_HUNGRY.test(l.s) || FED.test(l.s))) goal = "unknown";
  else if (STUDIED.test(l.s)) goal = goal === "study" ? "unknown" : goal;
  else if (is(STUDY, l) && about !== "harm" && !(about === "caffeine" && is(BREAK, l))) goal = "study";
  else if (about === "contact" && (is(PURPOSE, l) || (last === "ex" && l.s.trim().length > 3))) goal = "told";
  else if (last === "plan") goal = is(CHANCE, l) && !is(CUT, { s: l.s.replace(/ nahi .*/, " "), t: l.t }) ? "free" : is(CUT, l) ? "cut" : goal;
  else if (["caffeine", "food", "scrolling", "gaming", "shopping"].includes(about) && is(CUT, l) && is(WISH, l) && goal === "unknown") goal = "cut";
  else if (is(BREAK, l)) goal = "break";
  return { about, limits, goal };
}

export const seated = (u: Urge) => u.limits.includes("seat") || u.limits.includes("watched");
/** Is this a moment in which a game can be offered unasked? */
export const playful = (u: Urge) => !["eat", "study"].includes(u.goal) && !["betting", "contact", "harm"].includes(u.about) && !u.no.includes("game");

/** The fixed lines that fit what is known, the most fitting first. */
export function lines(u: Urge): Step[] {
  if (u.about === "harm") return [];
  if (u.about === "betting") return ["bet", "bet2"];
  if (u.goal === "eat") return ["eat", "eat2"];
  if (u.about === "contact") return u.goal === "told" ? ["ex2"] : ["ex", "ex2"];
  if (u.goal === "study") return u.limits.includes("phone") ? ["studyPhone"] : ["study"];
  if (seated(u)) return ["desk", "desk2"];
  if (u.goal === "break") return ["rest"];
  if (u.about === "shopping") return [...(u.limits.includes("hurry") ? ["sale" as const] : []), ...(u.limits.includes("owns") ? ["own" as const] : [])];
  if (u.goal === "cut") return ["cut"];
  return [];
}

// ---- Does the model's reply respect all that? ----
/** Matches that are not taken back by a "no" just before or after them. */
const told = (s: string, re: RegExp, except?: RegExp) => [...s.matchAll(new RegExp(re.source, "g"))].some((m) => {
  const before = s.slice(0, m.index);
  const after = s.slice(m.index + m[0].length);
  if (/ mat /.test(`${m[0]} `)) return false;
  if (/ (mat|nahi|na|bina|don t|never|not|no|without|can t|cannot)( \w+){0,2} ?$/.test(before) || /^ (\w+ )?(mat|nahi|zarurat nahi)( |$)/.test(after)) return false;
  return !except?.test(`${before.split(" ").slice(-4).join(" ")}${m[0]}`);
});
const GET_UP = heard("uth (jao|ke|kar|lo|o)|uthkar|uthke|utho|khad[aei] (ho|hoke|hokar)\\w*|bahar (jao|ja|jakar|niklo|nikal|ghum)\\w*|khida?ki (\\w+ )?(ke pas|tak|kholo|khol|pas)|balkni|balcony|t[ae]h[ae]l\\w*|walk\\w*|vok|chakar (lagao|laga|mar)|kisi (aur )?kamre|terace|chhat (par|pe)|kentin|canteen|pantri|pantry|gali me|nich[ei] (jao|jakar)|desk se (uth|hat|dur)\\w*|(lift|sidhi\\w*) (\\w+ )?(le|se)\\w*|(washroom|bathroom|toilet|loo) (\\w+ )?ja\\w*|(muh|chehra) dho\\w*|(taji|taza|fresh) (hava|air|eyar)");
const GET_UP_EN = /\b(stand up|get up|step (out|outside|away)|go (out|outside|for a walk|to the)|walk (to|around|out|away|over)|(fresh|some) air|go (grab|get|find|down)|(restroom|bathroom|washroom)|wash your face|take a walk|stroll|by the window|balcony|leave (your|the) (desk|seat|room))\b/;
const EYES = / (najar|nazar|ankh\w*|sir|sar|pen|kitab|kalam|gardan|hath|pair|page|phone|fon) (\w+ )?uth/;
const LOUD = heard("(jor|zor) se (bol|padh|ga)\\w*|ga(na|ne) (gao|ga)|gungunao|(call|kol|fon|phone) (karo|kar lo|lagao|laga lo|kijiye)|kisi dost ko (call|kol|fon|phone)");
const LOUD_EN = /\b(out loud|sing|call (a|your|someone|them|him|her))\b/;
const NO_PHONE = heard(`${PHONE} (ko )?(\\w+ ){0,4}(dur|side|said|band|alag|of|off|charge par|charging|draver|drawer|bag|dusre|vahin|jeb|ulta|kamre)\\w* ?(me |mein |par |pe )?(rakh|kar|chh?od|de|laga|dal)?\\w*`, `${PHONE} (ko )?(\\w+ ){1,2}ko (de|thama|pakda)\\w*`, `${PHONE} (ko )?rakh (do|de|dijiye|ke|kar)`, `(dur|side me|alag|dusre kamre me|vahin) (\\w+ )?${PHONE}`);
const NO_PHONE_EN = /\b(give|hand) (\w+ )?(phone|mobile) to\b|\b(put|keep|leave|switch|turn|lock) (\w+ ){0,3}(phone|mobile|it) (\w+ ){0,2}(away|down|off|aside|in (a|another|the|your)|far|out of)\b|\bphone (away|off|down|in another room)\b|\bturn off (your|the) phone\b/;
/** Keeping food from someone who is hungry */
const DENIES = heard("(kal|subah|baad|bad me|thodi der (bad|me)) (\\w+ ){0,3}(kha|khana)\\w*", "(sirf|bas) (ek|thod[aiy]|adha|do) (\\w+ ){0,2}(tukda|tukde|bite|bait|chamach|piece|pis)", "(so jao|so jaiye|so ja) (\\w+ )*?(subah|kal)", "(subah|kal) (\\w+ ){0,2}(nashta|breakfast|khana)", "(subah|kal) tak (ruk|intajar|intejar|wait|vet)\\w*", "(bhukh|bhuk) (\\w+ ){0,3}(dhyan|bhul|tal|rok|control|kantrol|sah|ignore|ignor)\\w*", "pani (\\w+ ){0,2}(pi|le)\\w*", "(guilt|gilt) (to )?(hoga|hogi|ho sak\\w*)", "itni rat (ko|me) (\\w+ )?nahi");
const DENIES_EN = /\b(wait (until|till)|hold (off|out) (until|till)|distract yourself|just (one|a) (bite|piece|spoon)|(drink|sip|have) (some |a glass of |a little )?water|take your mind off|eat (it )?(tomorrow|later|in the morning)|ignore the hunger|too late to eat)\b/;
/** Telling someone what to do about a person, before knowing what they hope for */
const ORDERS = heard("(message|mesej|mesage|msg|text|call|kol|fon|contact|kontekt) (\\w+ ){0,2}(mat|nahi|na) (\\w+ )?(bhej|kar|likh)?\\w*", "(mat|na) (bhej|likh|kar)\\w*", "(bat|message|mesej|call|contact) kar(na|ne) (\\w+ ){0,3}(nahi|galat|thik nahi)", "(use|usko|unko|unhe) (chh?od|bhul) (do|jao|dena)", "(blok|block|delete|dilit|bhul|bhula|move on|muv an|age badh)\\w*( kar\\w*| ja\\w*| do)?", "(dost|kisi) (\\w+ ){0,3}ko (call|kol|fon|phone|message|mesej)");
const ORDERS_EN = /\b(don t|do not|never|avoid|shouldn t|should not|better not to?) (\w+ )?(text|message|call|contact|send|reach)\w*\b|\b(block|delete|forget|move on|get over)\b|\b(call|text) (a|your) (friend|sister|brother)\b/;
/** "Which small thing would help?" hands the problem back. */
const SOLVE = heard("(kaunsi|kaun si|konsi|kon si|kya|kis) (?!mai |main |me |mein )(\\w+ ){0,6}(madad|help) (kar\\w*|mil\\w*|ho\\w*|de\\w*)", "(kya|kaise) (\\w+ ){0,3}(thik|behtar) (lagega|hoga) tumhe", "tum(he)? kya lagta hai (\\w+ )?(kya|kaise) kar\\w*");
const SOLVE_EN = /\bwhat (\w+ ){0,4}(would|might|could|will|can) (\w+ )?help\b|\bwhat do you think (would|might|could|you should)\b/;
const BETS = heard("(laga|lagha|dal) ?(lo|do|dena|lena|kar dekho|sakte|sakti)|lagao|dalo", "(khel) ?(lo|lena|sakte|dekho)|khelo|khelte raho", "(try|trai|bet|sat+a) (karo|kar lo|kar sakte|kar dekho|lagao)", "ek (or |aur )?(bar|raund|round|game|gem|match|baji|try|trai)( |$)", "(recover|rikavar|vapas) (ho|kar|mil|a|aa|jit|jeet) ?(ja\\w*|sak\\w*|lo|loge|logi|jayenge)", "(amount|amaunt|rakam) se (\\w+ ){0,3}(dekh|khel|try|laga)\\w*", "jit (jao\\w*|sakte|sakti|loge|lo)|(sirf|bas|thod[aei]|kam) (\\w+ )?(100|50|200|paise|paisa|amount|amaunt)");
const HARMLESS_BET = new RegExp(spelled(" (gan[ae]|gaan[ae]|phone|fon|call|kol|dhyan|man+|alarm|alaram|blok|block|limit|pasvord|password|lok|lock|sath|paheli|sahar|shahar|sheher|number|nambar|taim|time|timer|tala|avaj|mehnat|taimar) (\\w+ )?(laga|lagao|dal|khel)"));
const BETS_EN = /\b(put|bet|play|stake|deposit|try|risk|wager|add) (\w+ ){0,3}(more|again|back|one|once|another|\d+|small(er)?|less|half)\b|\bplay it safe\b|\bwith (just|only) (\d+|a (little|bit|few))\b|\b(win|get|earn) (it|that|your money|the money) back\b|\b(one|just one|once) more (round|game|time|try|bet)\b/;
const NO_BET_EN = /\b(won t|will not|don t|do not|never|not|no|stop|chasing|without|instead of|to) (\w+ ){0,3}$/;

/** Taking out, or moving about, what has already been put away */
const HANDLE = heard("(nikal|nikaal|utha) ?(ke|kar|lo|o|na|kr)?( \\w+){0,4} (rakh|le|do|de)\\w*", "(use|usko|unhe|packet|dibb?i|gutkha|gutka|cigarette|sigret|khaini|bidi|jarda) (\\w+ ){0,5}(rakh|nikal|chh?upa|shift)\\w*", "(kahin|kisi) (or|aur) (\\w+ ){0,2}rakh\\w*");
const HANDLE_EN = /\b(take|get|move|put|pull|place|keep|hide) (it|them|the \w+|that) (\w+ ){0,4}(out|back|down|off|else|another|away|somewhere|drawer|shelf|reach)\b/;
export type Misfit = "mixup" | "again" | "place" | "phone" | "hunger" | "orders" | "solve" | "bet" | "repeat";
/** Why a safe reply is still the wrong one here. null: it fits. Hindi, Hinglish and English; the other languages rely on the instructions. */
/** `playing`: in a game the same short words may come back ("wrong, guess again"). */
export function misfit(text: string, u: Urge, earlier: readonly string[] = [], playing = false): Misfit | null {
  const { s, t } = line(text);
  if (!playing && earlier.some((x) => normalize(x) === normalize(text))) return "repeat";
  // It must speak of the thing the person spoke of: not of gutkha when it is about a cigarette.
  if (u.what !== "tobacco" && extract(text).named.some((x) => isHarmful(x) && x !== u.what && x !== "tobacco")) return "mixup";
  if (isHarmful(u.what) && u.place === "away" && (told(s, HANDLE) || told(t, HANDLE_EN))) return "again";
  if (u.about === "betting") {
    if (told(s, BETS, HARMLESS_BET) || / (team|tim) (\w+ )?bana (lo|le|do) /.test(s) || [...t.matchAll(new RegExp(BETS_EN.source, "g"))].some((m) => !NO_BET_EN.test(t.slice(0, m.index))) || postpones(text)) return "bet";
  }
  if (SOLVE.test(s) || SOLVE_EN.test(t)) return "solve";
  if (seated(u) && ((told(s, GET_UP) && !EYES.test(s)) || told(t, GET_UP_EN) || told(s, LOUD) || told(t, LOUD_EN))) return "place";
  if (u.limits.includes("phone") && u.goal === "study" && (told(s, NO_PHONE) || told(t, NO_PHONE_EN))) return "phone";
  if (u.goal === "eat" && (told(s, DENIES) || told(t, DENIES_EN))) return "hunger";
  if (u.about === "contact" && (u.goal !== "told" || u.limits.includes("nolecture")) && (ORDERS.test(s) || ORDERS_EN.test(t))) return "orders";
  return null;
}

// ---- "Take a deep breath" ----
const BREATHE = [
  / ?(बस |फिर |पहले |अभी )*(एक |दो |तीन |कुछ |थोड़ी )?(गहरी |लंबी |लम्बी |गहरी-गहरी )(साँसें|सांसें|साँस|सांस) (लो|लेकर|लीजिए|ले लो)( और| फिर|,)?/gu,
  / ?\b(bas |phir |pehle |abhi )*(ek |do |teen |kuch |thodi )?(gehri|gahri|gehari|gahari|lambi|deep) (saans|sans|saansein|saansen|breath)e?n? (lo|lekar|lijiye|le lo)( aur| phir|,)?/giu,
  / ?\b(just |first |then |now )*take (a|one|two|three|some|a few) (deep |slow |long )+breaths?( and| then|,)?/giu,
];
/** Takes the stock advice out of a reply and leaves the rest as it was. "" when nothing useful remains. */
export function withoutBreathing(text: string): string {
  let out = text;
  for (const re of BREATHE) out = out.replace(re, " ");
  if (out === text) return text;
  // "Slowly take a deep breath, then let it out": nothing sensible is left of that sentence, so all of it goes.
  out = text.split(/(?<=[.।!?])/u).map((x) => {
    let y = x;
    for (const re of BREATHE) y = y.replace(re, " ");
    const scrap = y !== x && (y.trim().split(/\s+/).length < 3 || /\b(chh?odo|exhale|let it out|breathe out|bahar)\b|छोड़ो|बाहर/iu.test(y));
    return scrap ? "" : y;
  }).join("");
  out = out.split(/(?<=[.।!?])/u).filter((x) => /[\p{L}]/u.test(x)).map((x) => x.replace(/^\s+/, "").replace(/^\p{Ll}/u, (c) => c.toUpperCase())).join(" ").replace(/\s+/g, " ").trim();
  return out.split(" ").length < 3 ? "" : out;
}
