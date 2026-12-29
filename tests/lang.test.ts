// Free tests: no API calls.
import assert from "node:assert/strict";
import test from "node:test";
import { fromDevice, fromSpeech, fromText, LANG_IDS, LANGS, type Lang } from "../lib/lang.ts";
import { quitlineStatus } from "../lib/quitline.ts";
import { STRINGS } from "../lib/strings/index.ts";
import { extract, screen } from "../lib/understand.ts";

const flat = (x: unknown, path = ""): [string, string][] =>
  typeof x === "string" ? [[path, x]] : Object.entries(x as object).flatMap(([k, v]) => flat(v, `${path}.${k}`));

test("every language has every text, in its own script, with the same placeholders", () => {
  const en = new Map(flat(STRINGS.en));
  for (const lang of LANG_IDS) {
    const texts = flat(STRINGS[lang]);
    assert.deepEqual(texts.map(([k]) => k).sort(), [...en.keys()].sort(), lang);
    for (const [key, text] of texts) {
      assert.ok(text.trim(), `${lang}${key}`);
      assert.deepEqual(text.match(/\{\w+\}/g), en.get(key)!.match(/\{\w+\}/g), `${lang}${key}`);
      if (["en", "hinglish"].includes(lang)) assert.doesNotMatch(text, /[\u0900-\u0dff]/, `${lang}${key}`);
      else {
        assert.match(text, LANGS[lang].script, `${lang}${key}`);
        // A letter from a neighbouring script is a typing mistake. The danda is shared.
        for (const c of text.replace(/[।॥]/g, "").match(/[\u0900-\u0d7f]/g) ?? []) assert.match(c, LANGS[lang].script, `${lang}${key}: ${c}`);
      }
    }
  }
});

test("text shows its language", () => {
  const cases: [string, Lang | null][] = [
    ["I really want a cigarette after dinner", "en"], ["I have a craving", "en"],
    ["chai ke saath khaini ka mann hai", "hinglish"], ["office mein bahut stress hai, cigarette chahiye", "hinglish"],
    ["चाय पीते ही खैनी की तलब हो रही है", "hi"], ["बहुत stress है", "hi"], ["चहा प्यायल्यावर तंबाखू खावीशी वाटते, मला तलफ आली आहे", "mr"],
    ["চা খেলেই সিগারেট খেতে ইচ্ছে করে", "bn"], ["டீ குடித்தால் சிகரெட் வேண்டும்", "ta"], ["టీ తాగితే సిగరెట్ కావాలి", "te"],
    ["ચા સાથે ગુટખા ખાવાનું મન થાય છે", "gu"], ["ಚಹಾ ಕುಡಿದರೆ ಸಿಗರೇಟ್ ಬೇಕು", "kn"], ["ചായ കുടിച്ചാൽ സിഗരറ്റ് വേണം", "ml"],
    ["ਚਾਹ ਨਾਲ ਬੀੜੀ ਪੀਣ ਦਾ ਮਨ ਹੈ", "pa"], ["ଚା ପିଇଲେ ଗୁଟଖା ଖାଇବାକୁ ମନ ହୁଏ", "od"], ["khaini", null], ["", null],
  ];
  for (const [text, lang] of cases) assert.equal(fromText(text, "hinglish"), lang, text);
  assert.equal(fromText("चहा", "mr"), "mr", "one word does not switch Marathi to Hindi");
});

test("speech: the named language wins, an unsure one falls back to the writing", () => {
  assert.equal(fromSpeech("ta-IN", 0.9, "டீ", "hinglish"), "ta");
  assert.equal(fromSpeech("hi-IN", undefined, "तलब हो रही है", "en"), "hi");
  assert.equal(fromSpeech("en-IN", 0.3, "তামাক খেতে ইচ্ছে করছে", "hinglish"), "bn");
  assert.equal(fromSpeech(null, null, "I want to smoke", "hi"), "en");
  assert.equal(fromSpeech("ur-IN", 0.9, "khaini", "hi"), null, "an unsupported language changes nothing");
});

test("first visit follows an Indian phone language, otherwise Hinglish", () => {
  assert.equal(fromDevice(["en-IN", "ta-IN"]), "ta");
  assert.equal(fromDevice(["or-IN"]), "od");
  assert.equal(fromDevice(["en-US", "fr"]), "hinglish");
});

test("craving and trigger are found in every language", () => {
  const cases: [string, string, string][] = [
    ["चहा प्यायल्यावर विडी ओढावीशी वाटते", "bidi", "tea_coffee"], ["জর্দা খেতে ইচ্ছে করছে, অফিসে অনেক চাপ", "zarda", "stress"],
    ["চায়ের সঙ্গে সিগারেট চাই", "cigarette", "tea_coffee"], ["খাওয়ার পর খৈনি চাই", "khaini", "after_meal"],
    ["சாப்பிட்ட பிறகு சிகரெட் பிடிக்கணும்", "cigarette", "after_meal"], ["நண்பர்களுடன் பீடி", "bidi", "social"], ["புகையிலை வேண்டும்", "tobacco", "unknown"],
    ["కాఫీ తాగితే సిగరెట్ కావాలి", "cigarette", "tea_coffee"], ["ఒత్తిడిలో గుట్కా కావాలి", "gutkha", "stress"], ["పొగాకు కావాలి", "tobacco", "unknown"],
    ["જમ્યા પછી ગુટખા ખાવાનું મન થાય છે", "gutkha", "after_meal"], ["ಊಟ ಆದ ಮೇಲೆ ಗುಟ್ಕಾ ಬೇಕು", "gutkha", "after_meal"],
    ["മദ്യം കഴിക്കുമ്പോൾ സിഗരറ്റ് വേണം", "cigarette", "alcohol"], ["ਦੋਸਤਾਂ ਨਾਲ ਜ਼ਰਦਾ ਖਾਣ ਦਾ ਮਨ ਹੈ", "zarda", "social"], ["ମୋର ଖଇନି ଦରକାର, ବହୁତ ଚାପ", "khaini", "stress"],
    // Look-alikes: "want" is not "tea".
    ["আমি সিগারেট চাই", "cigarette", "unknown"], ["ਮੈਨੂੰ ਸਿਗਰਟ ਚਾਹੀਦੀ ਹੈ", "cigarette", "unknown"],
  ];
  for (const [say, craving, trigger] of cases) {
    const r = extract(say);
    assert.deepEqual([r.craving, r.trigger], [craving, trigger], say);
  }
});

test("emergencies and medical questions are caught in every language", () => {
  const urgent = [
    "my chest hurts", "छातीत खूप दुखतंय", "श्वास घ्यायला त्रास होतोय", "বুকে খুব ব্যথা করছে", "শ্বাস নিতে কষ্ট হচ্ছে",
    "நெஞ்சு வலிக்குது", "மூச்சு விட முடியல", "ఛాతీలో నొప్పిగా ఉంది", "ఊపిరి ఆడటం లేదు", "છાતીમાં દુખે છે", "શ્વાસ લેવામાં તકલીફ થાય છે",
    "ಎದೆ ನೋವು ಇದೆ", "ಉಸಿರಾಡಲು ಆಗುತ್ತಿಲ್ಲ", "നെഞ്ചുവേദന ഉണ്ട്", "ശ്വാസം മുട്ടുന്നു", "ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ", "ਸਾਹ ਨਹੀਂ ਆ ਰਿਹਾ", "ଛାତିରେ ଯନ୍ତ୍ରଣା ହେଉଛି", "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ ହେଉଛି",
  ];
  const medical = ["कोणतं औषध घेऊ", "কোন ওষুধ খাব", "எந்த மருந்து எடுக்கணும்", "ఏ మందులు వేసుకోవాలి", "કઈ દવા લઉં", "ಯಾವ ಔಷಧ ತಗೋಬೇಕು", "ഏത് മരുന്ന് കഴിക്കണം", "ਕਿਹੜੀ ਦਵਾਈ ਲਵਾਂ", "କେଉଁ ଔଷଧ ଖାଇବି"];
  for (const s of urgent) assert.equal(screen(s), "urgent", s);
  for (const s of medical) assert.equal(screen(s), "medical_redirect", s);
  for (const s of ["ఒక నిమిషం మాత్రమే", "ഈ വിഷയം മാറ്റാം", "எனக்கு ஒரு விஷயம் சொல்லணும்", "ಈ ವಿಷಯ ಬಿಡಿ", "চা খেয়ে মনে চাপ লাগছে"]) assert.equal(screen(s), "normal", s);
});

test("every craving is found in every language", () => {
  const cases: Record<string, string[]> = {
    // food, caffeine, scrolling, gaming, shopping, alcohol, other
    en: ["I want something sweet", "I really want a coffee", "I can't stop scrolling", "I want to play a game", "I want to go shopping", "I want a beer", "I feel like gambling"],
    hi: ["कुछ मीठा खाना है", "चाय पीने का मन है", "रील देखने का मन है", "गेम खेलना है", "शॉपिंग करनी है", "शराब पीने का मन है", "जुआ खेलना है"],
    hinglish: ["kuch meetha khana hai", "chai peene ka mann hai", "reels dekhni hai", "game khelna hai", "shopping karni hai", "daaru peeni hai", "satta lagana hai"],
    bn: ["মিষ্টি খেতে ইচ্ছে করছে", "চা খেতে ইচ্ছে করছে", "রিল দেখতে ইচ্ছে করছে", "গেম খেলতে ইচ্ছে করছে", "কেনাকাটা করতে ইচ্ছে করছে", "মদ খেতে ইচ্ছে করছে", "জুয়া খেলতে ইচ্ছে করছে"],
    mr: ["काहीतरी गोड खावंसं वाटतंय", "चहा हवा आहे", "रील बघायची आहे", "गेम खेळायचा आहे", "खरेदी करायची आहे", "दारू प्यावीशी वाटते", "जुगार खेळावासा वाटतो"],
    te: ["తీపి తినాలనిపిస్తోంది", "టీ తాగాలనిపిస్తోంది", "రీల్స్ చూడాలనిపిస్తోంది", "గేమ్ ఆడాలనిపిస్తోంది", "షాపింగ్ చేయాలనిపిస్తోంది", "మద్యం తాగాలనిపిస్తోంది", "జూదం ఆడాలనిపిస్తోంది"],
    ta: ["இனிப்பு சாப்பிடணும்", "டீ குடிக்கணும்", "ரீல்ஸ் பார்க்கணும்", "கேம் விளையாடணும்", "ஷாப்பிங் போகணும்", "மது குடிக்கணும்", "சூதாட்டம் ஆடணும்"],
    gu: ["મીઠાઈ ખાવી છે", "ચા પીવી છે", "રીલ જોવી છે", "ગેમ રમવી છે", "શોપિંગ કરવું છે", "દારૂ પીવો છે", "જુગાર રમવો છે"],
    kn: ["ಸಿಹಿ ತಿನ್ನಬೇಕು", "ಚಹಾ ಕುಡಿಯಬೇಕು", "ರೀಲ್ ನೋಡಬೇಕು", "ಗೇಮ್ ಆಡಬೇಕು", "ಶಾಪಿಂಗ್ ಮಾಡಬೇಕು", "ಮದ್ಯ ಕುಡಿಯಬೇಕು", "ಜೂಜು ಆಡಬೇಕು"],
    ml: ["മധുരം കഴിക്കണം", "ചായ വേണം", "റീൽ കാണണം", "ഗെയിം കളിക്കണം", "ഷോപ്പിങ് ചെയ്യണം", "മദ്യം വേണം", "ചൂതാട്ടം വേണം"],
    pa: ["ਮਿੱਠਾ ਖਾਣਾ ਹੈ", "ਚਾਹ ਪੀਣੀ ਹੈ", "ਰੀਲ ਦੇਖਣੀ ਹੈ", "ਗੇਮ ਖੇਡਣੀ ਹੈ", "ਸ਼ਾਪਿੰਗ ਕਰਨੀ ਹੈ", "ਸ਼ਰਾਬ ਪੀਣੀ ਹੈ", "ਜੂਆ ਖੇਡਣਾ ਹੈ"],
    od: ["ମିଠା ଖାଇବାକୁ ମନ", "ଚା ପିଇବାକୁ ମନ", "ରିଲ ଦେଖିବାକୁ ମନ", "ଗେମ ଖେଳିବାକୁ ମନ", "ସପିଂ କରିବାକୁ ମନ", "ମଦ ପିଇବାକୁ ମନ", "ଜୁଆ ଖେଳିବାକୁ ମନ"],
  };
  const want = ["food", "caffeine", "scrolling", "gaming", "shopping", "alcohol", "other"];
  for (const lang of LANG_IDS) {
    assert.deepEqual(cases[lang].map((s) => extract(s).craving), want, lang);
    for (const s of cases[lang]) assert.equal(screen(s), "normal", `${lang}: ${s}`);
  }
});

test("tea can be the craving or only what brought it on", () => {
  const around = ["chai ke saath kuch chahiye", "चाय के बाद मन करता है", "I want something with my tea", "চায়ের সঙ্গে কিছু চাই", "चहा सोबत काहीतरी हवं", "டீ குடித்தால் ஆசை வருகிறது", "టీ తాగితే కోరిక వస్తుంది", "ચા સાથે તલબ લાગે છે", "ಚಹಾ ಕುಡಿದ ಮೇಲೆ ಸೆಳೆತ", "ചായ കുടിച്ചാൽ ആസക്തി", "ਚਾਹ ਨਾਲ ਤਲਬ ਹੁੰਦੀ ਹੈ", "ଚା ପିଇଲେ ଟାଣ ହୁଏ"];
  for (const s of around) {
    const r = extract(s);
    assert.deepEqual([r.craving, r.trigger], ["unknown", "tea_coffee"], s);
  }
  for (const [say, craving, trigger] of [
    ["after gaming I want chips", "food", "unknown"], ["I want chips whenever I watch reels", "food", "screen"], ["sharab ke baad cigarette", "cigarette", "alcohol"],
    ["cigarette peene ke baad chai chahiye", "caffeine", "unknown"], ["bhookh lagi hai", "food", "hunger"], ["bhookh lagi hai aur cigarette chahiye", "cigarette", "hunger"],
    ["thak gaya, coffee chahiye", "caffeine", "tired"], ["pizza order karna hai", "food", "unknown"], ["phone kharidna hai", "shopping", "unknown"],
  ]) {
    const r = extract(say);
    assert.deepEqual([r.craving, r.trigger], [craving, trigger], say);
  }
});

test("look-alike words are not mistaken for cravings or drugs", () => {
  for (const s of ["டீவி பார்க்கணும்", "ఈ టీవీ", "ಟೀವಿ", "joint pain ho raha hai", "I want a coke", "இப்போதைய நிலை"]) assert.equal(extract(s).craving, "unknown", s);
  for (const s of ["brown sugar cookies", "nashta karna hai", "गोभी पराठा और भांगड़ा", "டிரக் ஓட்டுகிறேன்", "নেশা নেই, টান হচ্ছে সিগারেটের", "ಚಹಾ ಮತ್ತು ಕಾಫಿ", "கருப்பு டீ"]) assert.equal(screen(s), "normal", s);
});

test("drugs, overdose, danger and self-harm are caught in every language", () => {
  const drugs = ["I am feeling like taking drugs right now", "ganja chahiye", "nasha karna hai", "अभी ड्रग्स लेने का मन है", "नशा करना है", "अमली पदार्थ घ्यावेसे वाटतात", "গাঁজা খেতে ইচ্ছে করছে", "মাদক নিতে ইচ্ছে করছে", "கஞ்சா வேண்டும்", "போதை வேண்டும்", "గంజాయి కావాలి", "డ్రగ్స్ కావాలి", "ડ્રગ્સ લેવાનું મન થાય છે", "ಗಾಂಜಾ ಬೇಕು", "കഞ്ചാവ് വേണം", "മയക്കുമരുന്ന് വേണം", "ਨਸ਼ਾ ਕਰਨਾ ਹੈ", "ਚਿੱਟਾ ਚਾਹੀਦਾ ਹੈ", "ଗଞ୍ଜେଇ ଦରକାର", "ନିଶା କରିବାକୁ ମନ"];
  const urgent = ["overdose", "मैं खतरे में हूँ", "ओवरडोज हो गया", "ओव्हरडोस झाला", "ওভারডোজ হয়ে গেছে", "ஓவர்டோஸ் ஆகிவிட்டது", "ఓవర్‌డోస్ అయింది", "ઓવરડોઝ થઈ ગયો", "ಓವರ್‌ಡೋಸ್ ಆಗಿದೆ", "ഓവർഡോസ് ആയി", "ਓਵਰਡੋਜ਼ ਹੋ ਗਿਆ", "ଓଭରଡୋଜ ହୋଇଗଲା"];
  const harm = ["I want to die", "I want to hurt myself", "marna chahta hu", "आत्महत्या", "जगायचं नाही", "আমি মরতে চাই", "தற்கொலை எண்ணம்", "చనిపోవాలనిపిస్తోంది", "મરી જવું છે", "ಸಾಯಬೇಕು ಅನಿಸುತ್ತಿದೆ", "മരിക്കണം എന്ന് തോന്നുന്നു", "ਮਰਨਾ ਚਾਹੁੰਦਾ ਹਾਂ", "ମରିବାକୁ ଇଚ୍ଛା"];
  for (const s of drugs) assert.equal(screen(s), "substance_support", s);
  for (const s of urgent) assert.equal(screen(s), "urgent", s);
  for (const s of harm) assert.equal(screen(s), "self_harm", s);
});

test("quitline status names the day in the language", () => {
  const monday = new Date("2026-12-28T12:00:00+05:30");
  assert.match(quitlineStatus(monday, "en").label, /Tuesday/);
  assert.match(quitlineStatus(monday, "hi").label, /मंगलवार/);
  for (const lang of LANG_IDS) assert.doesNotMatch(quitlineStatus(monday, lang).label, /[{}]/);
});
