// Riddles to play by voice. The words, hints and answers are fixed, so a right guess is always recognised and
// the model can never invent an answer. The regional ones still need a check by native speakers.
import type { Lang } from "./lang.ts";
import type { Spoken } from "./spoken.ts";
import { both } from "./spoken.ts";
import type { RiddleGame as Game } from "./types.ts";
import { normalize, pattern } from "./understand.ts";

export const RIDDLES = ["shadow", "clock", "age"] as const;
type Id = (typeof RIDDLES)[number];
type Riddle = { ask: string; hints: [string, string]; answer: string };

const TEXT: Record<Lang, Record<Id, Riddle>> = {
  en: {
    shadow: { ask: "It follows you everywhere in the light, but leaves you in the dark. What is it?", hints: ["It's long in the evening and short at noon.", "It's on the ground, and it copies everything you do."], answer: "your shadow" },
    clock: { ask: "It has a face and two hands, but no eyes and no fingers. What is it?", hints: ["You may look at it when you're getting late.", "It hangs on the wall and goes tick, tick."], answer: "a clock" },
    age: { ask: "It goes up every year, and never comes down. What is it?", hints: ["Everyone has one, and people hide theirs sometimes.", "It changes on your birthday."], answer: "your age" },
  },
  hinglish: {
    shadow: { ask: "Roshni mein har jagah saath chalti hai, andhere mein saath chhod deti hai. Batao kya?", hints: ["Shaam ko lambi hoti hai, dopahar ko chhoti.", "Zameen par rehti hai, aur hamari poori nakal karti hai."], answer: "parchhai" },
    clock: { ask: "Do haath hain par taali nahi bajti, chehra hai par aankhen nahi. Batao kya?", hints: ["Der ho rahi ho toh sab ise dekhte hain.", "Deewar par lagti hai aur tik tik karti hai."], answer: "ghadi" },
    age: { ask: "Har saal badhti hai, kabhi ghatti nahi. Batao kya?", hints: ["Sabke paas hoti hai, aur kuch log ise chhupate hain.", "Janamdin par badal jaati hai."], answer: "umr" },
  },
  hi: {
    shadow: { ask: "रोशनी में हर जगह साथ चलती है, अंधेरे में साथ छोड़ देती है। बताओ क्या?", hints: ["शाम को लंबी होती है, दोपहर को छोटी।", "ज़मीन पर रहती है, और हमारी पूरी नकल करती है।"], answer: "परछाई" },
    clock: { ask: "दो हाथ हैं पर ताली नहीं बजती, चेहरा है पर आँखें नहीं। बताओ क्या?", hints: ["देर हो रही हो तो सब इसे देखते हैं।", "दीवार पर लगती है और टिक टिक करती है।"], answer: "घड़ी" },
    age: { ask: "हर साल बढ़ती है, कभी घटती नहीं। बताओ क्या?", hints: ["सबके पास होती है, और कुछ लोग इसे छुपाते हैं।", "जन्मदिन पर बदल जाती है।"], answer: "उम्र" },
  },
  bn: {
    shadow: { ask: "আলোয় সব জায়গায় সঙ্গে চলে, অন্ধকারে সঙ্গ ছেড়ে দেয়। বলো তো কী?", hints: ["বিকেলে লম্বা হয়, দুপুরে ছোট।", "মাটিতে থাকে, আর আমাদের হুবহু নকল করে।"], answer: "ছায়া" },
    clock: { ask: "মুখ আছে, চোখ নেই। কাঁটা আছে, মাছ নয়। বলো তো কী?", hints: ["দেরি হলে সবাই এটা দেখে।", "দেয়ালে থাকে আর টিক টিক করে।"], answer: "ঘড়ি" },
    age: { ask: "প্রতি বছর বাড়ে, কখনও কমে না। বলো তো কী?", hints: ["সবার আছে, কেউ কেউ লুকিয়ে রাখে।", "জন্মদিনে বদলে যায়।"], answer: "বয়স" },
  },
  mr: {
    shadow: { ask: "उजेडात सगळीकडे सोबत चालते, अंधारात साथ सोडते. ओळखा काय?", hints: ["संध्याकाळी लांब होते, दुपारी लहान.", "जमिनीवर असते, आणि आपली हुबेहूब नक्कल करते."], answer: "सावली" },
    clock: { ask: "दोन हात आहेत पण टाळी वाजत नाही, चेहरा आहे पण डोळे नाहीत. ओळखा काय?", hints: ["उशीर होत असेल तर सगळे याकडे बघतात.", "भिंतीवर असतं आणि टिक टिक करतं."], answer: "घड्याळ" },
    age: { ask: "दर वर्षी वाढतं, कधीच कमी होत नाही. ओळखा काय?", hints: ["सगळ्यांना असतं, आणि काही जण ते लपवतात.", "वाढदिवसाला बदलतं."], answer: "वय" },
  },
  te: {
    shadow: { ask: "వెలుతురులో ఎక్కడికెళ్ళినా వెంటే వస్తుంది, చీకట్లో వదిలేస్తుంది. ఏమిటది?", hints: ["సాయంత్రం పొడవుగా, మధ్యాహ్నం పొట్టిగా ఉంటుంది.", "నేల మీద ఉంటుంది, మనల్ని అచ్చం అనుకరిస్తుంది."], answer: "నీడ" },
    clock: { ask: "రెండు ముళ్ళు ఉన్నా గుచ్చుకోవు, ముఖం ఉన్నా కళ్ళు లేవు. ఏమిటది?", hints: ["ఆలస్యమవుతుంటే అందరూ దీన్ని చూస్తారు.", "గోడ మీద ఉండి టిక్ టిక్ అంటుంది."], answer: "గడియారం" },
    age: { ask: "ప్రతి ఏడాది పెరుగుతుంది, ఎప్పుడూ తగ్గదు. ఏమిటది?", hints: ["అందరికీ ఉంటుంది, కొందరు దాచుకుంటారు.", "పుట్టినరోజున మారుతుంది."], answer: "వయసు" },
  },
  ta: {
    shadow: { ask: "வெளிச்சத்தில் எங்கே போனாலும் கூடவே வரும், இருட்டில் விட்டுவிடும். அது என்ன?", hints: ["மாலையில் நீளமா இருக்கும், மதியம் சின்னதா இருக்கும்.", "தரையில் இருக்கும், நம்மை அப்படியே காப்பி அடிக்கும்."], answer: "நிழல்" },
    clock: { ask: "முகம் இருக்கு, கண் இல்லை. முள் இருக்கு, குத்தாது. அது என்ன?", hints: ["நேரம் ஆகும்போது எல்லாரும் இதைப் பார்ப்பாங்க.", "சுவரில் இருக்கும், டிக் டிக் என்று ஓடும்."], answer: "கடிகாரம்" },
    age: { ask: "ஒவ்வொரு வருஷமும் ஏறும், ஒருபோதும் இறங்காது. அது என்ன?", hints: ["எல்லாருக்கும் இருக்கும், சிலர் மறைப்பாங்க.", "பிறந்தநாளில் மாறும்."], answer: "வயது" },
  },
  gu: {
    shadow: { ask: "અજવાળામાં બધે સાથે ચાલે, અંધારામાં સાથ છોડી દે. કહો શું?", hints: ["સાંજે લાંબો થાય, બપોરે ટૂંકો.", "જમીન પર રહે, અને આપણી આબેહૂબ નકલ કરે."], answer: "પડછાયો" },
    clock: { ask: "બે હાથ છે પણ તાળી ન પડે, ચહેરો છે પણ આંખો નથી. કહો શું?", hints: ["મોડું થતું હોય ત્યારે બધા એને જુએ.", "દીવાલ પર રહે અને ટિક ટિક કરે."], answer: "ઘડિયાળ" },
    age: { ask: "દર વર્ષે વધે, ક્યારેય ઘટે નહીં. કહો શું?", hints: ["બધા પાસે હોય, અને કેટલાક એને છુપાવે.", "જન્મદિવસે બદલાય."], answer: "ઉંમર" },
  },
  kn: {
    shadow: { ask: "ಬೆಳಕಲ್ಲಿ ಎಲ್ಲಿ ಹೋದರೂ ಜೊತೆ ಬರುತ್ತೆ, ಕತ್ತಲಲ್ಲಿ ಬಿಟ್ಟು ಹೋಗುತ್ತೆ. ಏನದು?", hints: ["ಸಂಜೆ ಉದ್ದ, ಮಧ್ಯಾಹ್ನ ಚಿಕ್ಕದು.", "ನೆಲದ ಮೇಲಿರುತ್ತೆ, ನಮ್ಮನ್ನು ಹಾಗೇ ಅನುಕರಿಸುತ್ತೆ."], answer: "ನೆರಳು" },
    clock: { ask: "ಮುಖ ಇದೆ, ಕಣ್ಣಿಲ್ಲ. ಮುಳ್ಳು ಇದೆ, ಚುಚ್ಚಲ್ಲ. ಏನದು?", hints: ["ತಡ ಆಗ್ತಿದ್ದರೆ ಎಲ್ಲರೂ ಇದನ್ನು ನೋಡ್ತಾರೆ.", "ಗೋಡೆ ಮೇಲಿದ್ದು ಟಿಕ್ ಟಿಕ್ ಅನ್ನುತ್ತೆ."], answer: "ಗಡಿಯಾರ" },
    age: { ask: "ಪ್ರತಿ ವರ್ಷ ಏರುತ್ತೆ, ಯಾವತ್ತೂ ಇಳಿಯಲ್ಲ. ಏನದು?", hints: ["ಎಲ್ಲರಿಗೂ ಇರುತ್ತೆ, ಕೆಲವರು ಮುಚ್ಚಿಡ್ತಾರೆ.", "ಹುಟ್ಟುಹಬ್ಬದ ದಿನ ಬದಲಾಗುತ್ತೆ."], answer: "ವಯಸ್ಸು" },
  },
  ml: {
    shadow: { ask: "വെളിച്ചത്തിൽ എവിടെ പോയാലും കൂടെ വരും, ഇരുട്ടിൽ വിട്ടുപോകും. എന്താണത്?", hints: ["വൈകുന്നേരം നീളം കൂടും, ഉച്ചയ്ക്ക് ചെറുതാകും.", "നിലത്തുണ്ടാകും, നമ്മളെ അതേപടി അനുകരിക്കും."], answer: "നിഴൽ" },
    clock: { ask: "മുഖമുണ്ട്, കണ്ണില്ല. സൂചിയുണ്ട്, കുത്തില്ല. എന്താണത്?", hints: ["വൈകുമ്പോൾ എല്ലാവരും ഇതിലേക്ക് നോക്കും.", "ചുവരിലിരുന്ന് ടിക് ടിക് പറയും."], answer: "ക്ലോക്ക്" },
    age: { ask: "ഓരോ വർഷവും കൂടും, ഒരിക്കലും കുറയില്ല. എന്താണത്?", hints: ["എല്ലാവർക്കുമുണ്ട്, ചിലർ മറച്ചുവയ്ക്കും.", "പിറന്നാളിന് മാറും."], answer: "പ്രായം" },
  },
  pa: {
    shadow: { ask: "ਚਾਨਣ ਵਿੱਚ ਹਰ ਥਾਂ ਨਾਲ ਤੁਰਦਾ ਹੈ, ਹਨੇਰੇ ਵਿੱਚ ਸਾਥ ਛੱਡ ਜਾਂਦਾ ਹੈ। ਬੁੱਝੋ ਕੀ?", hints: ["ਸ਼ਾਮ ਨੂੰ ਲੰਮਾ ਹੁੰਦਾ ਹੈ, ਦੁਪਹਿਰੇ ਛੋਟਾ।", "ਜ਼ਮੀਨ 'ਤੇ ਰਹਿੰਦਾ ਹੈ, ਤੇ ਸਾਡੀ ਪੂਰੀ ਨਕਲ ਕਰਦਾ ਹੈ।"], answer: "ਪਰਛਾਵਾਂ" },
    clock: { ask: "ਦੋ ਹੱਥ ਹਨ ਪਰ ਤਾੜੀ ਨਹੀਂ ਵੱਜਦੀ, ਚਿਹਰਾ ਹੈ ਪਰ ਅੱਖਾਂ ਨਹੀਂ। ਬੁੱਝੋ ਕੀ?", hints: ["ਦੇਰ ਹੋ ਰਹੀ ਹੋਵੇ ਤਾਂ ਸਾਰੇ ਇਸ ਨੂੰ ਦੇਖਦੇ ਹਨ।", "ਕੰਧ 'ਤੇ ਲੱਗਦੀ ਹੈ ਤੇ ਟਿਕ ਟਿਕ ਕਰਦੀ ਹੈ।"], answer: "ਘੜੀ" },
    age: { ask: "ਹਰ ਸਾਲ ਵਧਦੀ ਹੈ, ਕਦੇ ਘਟਦੀ ਨਹੀਂ। ਬੁੱਝੋ ਕੀ?", hints: ["ਸਾਰਿਆਂ ਕੋਲ ਹੁੰਦੀ ਹੈ, ਤੇ ਕੁਝ ਲੋਕ ਲੁਕਾਉਂਦੇ ਹਨ।", "ਜਨਮਦਿਨ 'ਤੇ ਬਦਲ ਜਾਂਦੀ ਹੈ।"], answer: "ਉਮਰ" },
  },
  od: {
    shadow: { ask: "ଆଲୁଅରେ ସବୁଆଡ଼େ ସାଥରେ ଚାଲେ, ଅନ୍ଧାରରେ ସାଥ ଛାଡ଼ିଦିଏ। କୁହନ୍ତୁ କଣ?", hints: ["ସନ୍ଧ୍ୟାରେ ଲମ୍ବା ହୁଏ, ଦିପହରେ ଛୋଟ।", "ଭୂଇଁରେ ରହେ, ଆଉ ଆମର ପୂରା ନକଲ କରେ।"], answer: "ଛାଇ" },
    clock: { ask: "ମୁହଁ ଅଛି, ଆଖି ନାହିଁ। କଣ୍ଟା ଅଛି, ଫୋଡ଼େ ନାହିଁ। କୁହନ୍ତୁ କଣ?", hints: ["ଡେରି ହେଲେ ସମସ୍ତେ ଏହାକୁ ଦେଖନ୍ତି।", "କାନ୍ଥରେ ରହେ ଆଉ ଟିକ୍ ଟିକ୍ କରେ।"], answer: "ଘଣ୍ଟା(?!ଏ|େ)" },
    age: { ask: "ପ୍ରତି ବର୍ଷ ବଢ଼େ, କେବେ କମେ ନାହିଁ। କୁହନ୍ତୁ କଣ?", hints: ["ସମସ୍ତଙ୍କର ଅଛି, କେହି କେହି ଲୁଚାନ୍ତି।", "ଜନ୍ମଦିନରେ ବଦଳେ।"], answer: "ବୟସ" },
  },
};

// People mix languages, so an answer counts in any of them.
const ANSWER: Record<Id, string[]> = {
  shadow: ["shadow", "parchh?a+[iy]+n?", "parchh?a+n?yi", "parach+a+i", "parchh?a+wa+n", "chh?a+o+n", "sa+vli", "niz+h?al", "neralu", "needa", "saa?ya+", "chh?a+ya+", "परछाई", "परछाइ", "साया", "छाया", "सावली", "ছায়া", "நிழல", "నీడ", "છાંયો", "ઓછાયો", "ਪਰਛਾਈ", "ਸਾਇਆ", "પડછાય", "છાયા", "ನೆರಳ", "നിഴ", "ਪਰਛਾਵ", "ਪਰਛਾਂ", "ଛାଇ", "ଛାୟା"],
  clock: ["clock", "watch", "gha[dr](i+|ee)(?! (ruk|bhar|do))", "gha[dr]iyaa?l", "ghadyaa?l", "gadiyaa?ra?m?", "kad[ie]kaa?ram", "घड़ी", "घड़ियाल", "घड्याळ", "घड्याल", "ঘড়ি", "கடிகார", "வாட்ச்", "గడియార", "వాచ్", "ઘડિયાળ", "ગડિયાળ", "ગડિયાર", "ಗಡಿಯಾರ", "ವಾಚ್", "ക്ലോക്ക", "ഘടികാര", "വാച്ച", "ಕ್ಲಾಕ್", "క్లాక్", "ઘડિયાલ", "ઘડી", "ਘੜੀ", "ଘଣ୍ଟା", "ଘଡ଼ି", "क्लॉक", "वॉच"],
  age: ["age", "years old", "umra?", "umar", "umer", "aayu", "vay", "va?ya+s+u?", "उम्र", "उमर", "आयु", "वय(?= )", "एज(?= )", "বয়স", "বয়েস", "வய[சத]", "ஏஜ்", "వయస", "వయస్స", "ఏజ్", "વય(?= )", "ઉંમર", "ઉમર", "ವಯಸ್ಸು", "ವಯಸ", "പ്രായ", "വയസ്", "ਉਮਰ", "ବୟସ(?!୍କ)"],
};
const fits = Object.fromEntries(RIDDLES.map((id) => [id, pattern(ANSWER[id].map((a) => (/[a-z]/.test(a) ? `\\b${a}\\b` : ` ${a.trim()}`)).join("|"))])) as Record<Id, RegExp>;

const NOT_IT = /(nahi+n?|కాదు|नहीं|नाही|না|নয়|இல்ல|નથી|નહીં|ಅಲ್ಲ|അല്ല|ਨਹੀਂ|ନୁହେଁ)/;
export function isRight(game: Game, text: string): boolean {
  const t = normalize(text);
  const at = t.search(fits[game.id]);
  if (at < 0) return false;
  // "Not the clock, I think. The fan?"
  const words = t.slice(at).trim().split(" ");
  return !words.slice(1, 3).some((w) => NOT_IT.test(w)) && !/ (not|isn t) (a |the |my )?$/.test(`${t.slice(0, at).trimEnd()} `);
}

// Written in plain letters, like the text they are compared with.
export const HINT = pattern("\\b(hint|clue|ishaa?ra)\\b|^ help( me)? $|इशारा|हिंट|क्लू|ইঙ্গিত|হিন্ট|ক্লু|குறிப்பு|க்ளூ|ஹிண்ட்|క్లూ|హింట్|સંકેત|હિન્ટ|ಸುಳಿವು|ಹಿಂಟ್|ಕ್ಲೂ|സൂചന|ഹിന്റ്|ਇਸ਼ਾਰਾ|ਹਿੰਟ|ସୂଚନା|ହିଣ୍ଟ");
const UNSURE = pattern("\\b(tell me|batao na|bata ?do|bta ?do|b(a)?tao|p(a)?ta (nahi+n?|nhi|ni)|(nahi+n?|nhi) p(a)?ta|no idea|don ?t know|dunno|idk|gottilla|theriyala|teliyadu)\\b|पता नहीं|नहीं पता|बता ?(दो|ओ)|माही?त नाही|नाही माही?त|सुचत नाही|জানি না|পারছি না|தெரிய(ல|வில்ல|ாது)|தெரில|తెలియదు|తెలీదు|తెలీట్లేదు|నాకు రాదు|ખબર નથી|ખબર નહી|ಗೊತ್ತಿಲ್ಲ|റിയില്ല|ਪਤਾ ਨਹੀਂ|ਨਹੀਂ ਪਤਾ|ଜାଣିନି|ଜଣା ?ନାହିଁ");
/** They want the answer itself, not another hint. */
export const ANSWER_PLEASE = pattern("\\b(give up|haar|jawab|javab|(what is|what s|tell me) (it|the answer)|the answer|answer (batao|bata|kya|please)|(aap|tum) hi (batao|bata))\\b|हार मान|जवाब|उत्तर|উত্তর|বলে দাও|হেরে|পারলাম না|பதில்|விடை|జవాబు|విడిచి|వదిలేయ్|చెప్ప[ేె]య్|જવાબ|હાર મા|ಉತ್ತರ|ഉത്തരം|ਜਵਾਬ|ਹਾਰ ਮੰਨ|ଉତ୍ତର|ହାର ମାନ");
const RIDDLE = pattern("\\b(riddles?|pahel[iy]|puzzles?)\\b|पहेली|कोडं|कोडे|ধাঁধা|விடுகதை|புதிர்|పొడుపు|ઉખાણ|ಒಗಟು|കടങ്കഥ|കടംകഥ|ਬੁਝਾਰਤ|ਪਹੇਲੀ|ଧନ୍ଦା|ପ୍ରହେଳି|ପହେଳି|ଢଗ");
const PLAY = pattern("\\b(play|khel\\w*)\\b|खेल|খেল|விளையா|ఆడ(ద|ు)|રમ(ી|ત|વ)|ಆಡೋಣ|കളിക്ക|ਖੇਡ|ଖେଳ");
const TOGETHER = pattern("\\b(let s|chalo|shall we|can we) (\\w+ ){0,3}(play|khel\\w*)\\b|\\bplay (with me|something)|(चलो|कुछ) (कुछ )?खेल");
const ENOUGH = pattern("\\b(stop|quit|enough|bas|band kar\\w*|rehne do|rahne do|chh?od(o|ho)|nahi+n? khel\\w*|don t want|not playing|no more|chup)\\b|बंद कर|रहने दो|छोडो| बस |नहीं खेल|नको|থাক | বন্ধ কর|போதும்|வேண்டாம்|వద్దు|చాలు|બસ |રહેવા દો|ನಿಲ್ಲಿಸಿ|ಸಾಕು|ಬೇಡ|മതി|വേണ്ട|ਬੱਸ|ਰਹਿਣ ਦਿਓ|ଥାଉ|ବନ୍ଦ କର");
/** A riddle was asked for. "One more match on BGMI" is not that. */
export const wantsRiddle = (text: string, offered = false) => {
  const t = normalize(text);
  return RIDDLE.test(t) || TOGETHER.test(t) || (offered && PLAY.test(t));
};
export const wantsToStop = (text: string) => ENOUGH.test(normalize(text));

/** The first riddle that was not played in this conversation. */
export const nextRiddle = (played: readonly string[]): Id | null => RIDDLES.find((id) => !played.includes(id)) ?? null;

const pick = (lang: Lang, get: (r: Record<Id, Riddle>) => string): Spoken => ({ caption: get(TEXT[lang]), speech: get(TEXT[lang === "hinglish" ? "hi" : lang]) });
export const riddle = (id: Id, lang: Lang) => pick(lang, (r) => r[id].ask);
export const answer = (id: Id, lang: Lang) => pick(lang, (r) => r[id].answer).speech;
const join = (...parts: Spoken[]): Spoken => ({ caption: parts.map((p) => p.caption).join(" "), speech: parts.map((p) => p.speech).join(" ") });
const fill = (lang: Lang, id: Id, line: "right" | "reveal"): Spoken => {
  const [frame, word] = [both(lang, (s) => s.riddle[line]), pick(lang, (r) => r[id].answer)];
  return { caption: frame.caption.replace("{a}", word.caption), speech: frame.speech.replace("{a}", word.speech) };
};

export type Move = { say: Spoken; game: Game | null };
/** The end of a round always leads back to the person: how is it now? */
export const reveal = (game: Game, lang: Lang): Move => ({ say: join(fill(lang, game.id, "reveal"), both(lang, (s) => s.riddle.checkIn)), game: null });
export const hint = (game: Game, lang: Lang): Move =>
  game.hints >= 2 ? reveal(game, lang) : { say: pick(lang, (r) => r[game.id].hints[game.hints]), game: { ...game, hints: game.hints + 1 } };
export const wrong = (game: Game, lang: Lang): Move => ({ say: both(lang, (s) => s.riddle.wrong), game });

/** What can be decided without the model. Null: the model (or, offline, `wrong`) should react. */
export function play(game: Game, text: string, lang: Lang): Move | null {
  if (isRight(game, text)) return { say: join(fill(lang, game.id, "right"), both(lang, (s) => s.riddle.checkIn)), game: null };
  const t = normalize(text);
  // "I don't know what to do, my wife left me" is not about the riddle.
  const length = t.trim().split(" ").length;
  if (length > 7) return null;
  if (HINT.test(t)) return hint(game, lang);
  if (ANSWER_PLEASE.test(t)) return reveal(game, lang);
  return length < 5 && UNSURE.test(t) ? hint(game, lang) : null;
}
