// Deterministic understanding of short texts in every language Talab supports. It runs in the browser
// for local mode, and on the server as a check that does not depend on the model.
// The regional word lists still need a check by native speakers.
import { DRINKING, dangerBySound, isOnlyTalk, NOT_HIT, SAYINGS, SEEING, TREMBLE } from "./danger-sound.ts";
import * as more from "./danger-words.ts";
import { sound } from "./sound.ts";
import { categoryOf, type Craving, type Followup, type Safety, type Trigger } from "./types.ts";

const plain = (text: string) => text.normalize("NFD").replace(/[\u093c\u0a3c\u200c\u200d]/g, "").normalize("NFC").replace(/ँ/g, "ं");

/** Lower case, no nukta or invisible joiners, one kind of nasal mark, and spaces around words. */
export function normalize(text: string): string {
  const t = plain(text).toLowerCase();
  return ` ${t.replace(/[।,.!?;:'’"“”()\-–—/]+/g, " ").replace(/\s+/g, " ").trim()} `;
}

export const pattern = (source: string, flags = "") => new RegExp(plain(source), flags);
export const spell = more.spell;
const words = pattern;
const HUNGER = "\\bbh(oo?|u)kh?\\b|\\bbh(oo?|u)kh|\\bhungry\\b|\\bhunger\\b|भूख|भूक|খিদে|ক্ষুধা| பசி|ఆకలి|ભૂખ|ಹಸಿವ|ಹಸಿದ|വിശപ്പ|വിശക്ക|ਭੁੱਖ|ଭୋକ";
const CAFFEINE = words("\\b(chai|chaai|chay|chaha|tea|coffee|energy drink)\\b| चाय|चहा|कॉफी| চা( |য়ের)|কফি|டீ(?!வி|ம்|ச்)|தேநீர்|காபி|காஃபி| టీ(?!వీ|వి|మ్|చ)|చాయ్|కాఫీ| ચા( |ની|નો)|ચાય|કોફી|ಚಹಾ|ಟೀ(?!ವಿ|ಮ್|ಚ)|ಚಾಯ್|ಕಾಫಿ|ചായ|കാപ്പി|കോഫി| ਚਾਹ |ਕੌਫੀ| ଚା |ଚାହା |କଫି");
const ALCOHOL = words("sharaa?b|\\b(peg|daaru)\\b|\\bda+ru\\b|\\b(beer|whisky|whiskey|rum|vodka|wine|alcohol|drinks)\\b|शराब|दारू|बियर|വെള്ളമടി|കള്ള് |ഡ്രിങ്ക്| মদ( |ের)|বিয়ার| மது( |வ)|சாராய|பீர்|మద్యం|మందు తాగ|బీర్|દારૂ|બિયર|ಮದ್ಯ|ಬಿಯರ್|മദ്യ|ബിയർ|ਸ਼ਰਾਬ|ਦਾਰੂ|ਬੀਅਰ| ମଦ |ବିଅର");
const SCROLLING = words("scroll|\\bporn|पोर्न|episode|एपिसोड|सीरीज|व्हाट्सऐप|व्हाट्सएप|वॉट्सऐप|वाट्सऐप|\\b(tinder|bumble|dating app)\\b|\\bswip|\\b(her|his|their|ex s|ex) profile|(ફોન|મોબાઇલ) .{0,8}(મૂકાત|મુકાત|છૂટત|છુટત)|\\b(reels?|instagram|insta|youtube|facebook|whatsapp|twitter|netflix|social media|web series)\\b|\\b(phone|mobile) (dekh|chala|check|use)|on my phone|स्क्रॉल|स्क्रोल|रील|इंस्टा|इन्स्टा|यूट्यूब|युट्यूब|फेसबुक|सोशल मीडिया|(फोन|मोबाइल|मोबाईल) (चला|देख|बघ|पाह)|স্ক্রল|রিল|ইনস্টা|ইউটিউব|ফেসবুক|সোশ্যাল মিডিয়া|(ফোন|মোবাইল) (দেখ|ঘাঁট)|ஸ்க்ரோல்|ரீல்|இன்ஸ்டா|யூடியூப்|யூட்யூப்|ஃபேஸ்புக்|(போன்|மொபைல்) பார்|స్క్రోల్|రీల్|ఇన్స్టా|యూట్యూబ్|ఫేస్బుక్|సోషల్ మీడియా|(ఫోన్|మొబైల్) చూ|સ્ક્રોલ|રીલ|ઇન્સ્ટા|યુટ્યુબ|યૂટ્યુબ|ફેસબુક|સોશિયલ મીડિયા|(ફોન|મોબાઇલ) (જો|વાપર)|ಸ್ಕ್ರೋಲ್|ರೀಲ್|ಇನ್ಸ್ಟಾ|ಯೂಟ್ಯೂಬ್|ಫೇಸ್ಬುಕ್|(ಫೋನ್|ಮೊಬೈಲ್) ನೋಡ|സ്ക്രോൾ|സ്ക്രോളി|റീൽ|ഇൻസ്റ്റ|യൂട്യൂബ്|ഫേസ്ബുക്ക്|(ഫോൺ|മൊബൈൽ) നോക്ക|ਸਕ੍ਰੋਲ|ਸਕਰੋਲ|ਰੀਲ|ਇੰਸਟਾ|ਯੂਟਿਊਬ|ਫੇਸਬੁੱਕ|ਸੋਸ਼ਲ ਮੀਡੀਆ|(ਫੋਨ|ਮੋਬਾਈਲ) (ਦੇਖ|ਚਲਾ)|ସ୍କ୍ରୋଲ|ରିଲ|ଇନଷ୍ଟା|ୟୁଟ୍ୟୁବ|ଫେସବୁକ|(ଫୋନ|ମୋବାଇଲ) ଦେଖ");
const SUBSTANCES = words("\\bdrugs?\\b|\\b(smoke|roll\\w*|smoking) (a |some )?joint|\\bjoint (roll|phoonk|pee|maar)|\\bmaal (phoonk|fook)|(cough syrup|pain ?killers?|sleeping pills?|neend ki goli\\w*) .{0,16}(\\blat\\b|aadat|addict|hooked|ke bina)|(hooked on|addicted to) .{0,12}(cough syrup|pain ?killers?|sleeping pills?)|कफ (सिरप|सीरप)|सिरप की लत|ब्राउन ?शुगर|चिट्टे (का|की)|\\b(ganja|gaanja|weed|charas|hashish|hash|marijuana|cannabis|bhang|heroin|smack|cocaine|chitta(?! (kurta|suit|makhan|rang|kapd))|chitt[ae]y? (di|da|nu|ton|ki|ka)|brown sugar (pee|pi|le |lene|lena|ki|ka|chho?d|nasha)|phensedyl|corex|codeine|tramadol|alprax|nitrazepam|sulfa|mdma|ecstasy|lsd|meth|opium|afee?m|ketamine)\\b|\\bget(ting)? high\\b|sniff\\w* (glue|petrol|solvent|whitener)|nash(ili|eeli) dawa|nashile padarth|ड्रग|गांजा|गांजे|चरस|हेरोइन|हेरॉइन|कोकीन|स्मैक|अफीम|अफू | भांग |नशीली दवा|नशीले पदार्थ|अमली पदार्थ|ড্রাগ|গাঁজা|হেরোইন|কোকেন|আফিম|চরস|ইয়াবা|মাদক|নেশাদ্রব্য|নেশার জিনিস|ட்ரக்ஸ்|டிரக்ஸ்|கஞ்சா|ஹெராயின்|கொக்கைன்|கோகெய்ன்|போதைப் ?பொருள்|డ్రగ్|గంజాయి|హెరాయిన్|కొకైన్|నల్లమందు|మాదక ?ద్రవ్య|మత్తు ?పదార్థ|మత్తు ?మందు|ડ્રગ|ગાંજો|ગાંજા|ચરસ|હેરોઇન|હેરોઈન|કોકેન|અફીણ|માદક|નશીલા પદાર્થ|ಡ್ರಗ್|ಗಾಂಜಾ|ಹೆರಾಯಿನ್|ಕೊಕೇನ್|ಅಫೀಮು|ಮಾದಕ|ഡ്രഗ്|മയക്കുമരുന്ന|കഞ്ചാവ്|ഹെറോയിൻ|കൊക്കെയ്ൻ|എംഡിഎംഎ|ਡਰੱਗ|ਡ੍ਰੱਗ|ਗਾਂਜਾ|ਚਰਸ|ਹੈਰੋਇਨ|ਕੋਕੀਨ|ਅਫੀਮ|ਚਿੱਟਾ(?! (ਕੁੜਤ|ਸੂਟ|ਮੱਖਣ|ਰੰਗ|ਦੁੱਧ|ਚੌਲ|ਕੱਪੜ|ਪਜਾਮ))|ਚਿੱਟੇ (ਦੀ|ਦਾ|ਨੂੰ|ਤੋਂ)|ਟੀਕ[ਾੇ] ਲਾਉਣ|\\bkanja+vu|ಎಂಡಿಎಂಎ|ব্রাউন ?সুগার|স্ম্যাক| ଭାଙ୍ଗ |ବ୍ରାଉନ୍? ?ସୁଗାର|\\bganjo\\b|ਸਮੈਕ| ਭੰਗ |ਭੁੱਕੀ|ଡ୍ରଗ|ଗଞ୍ଜେଇ|ହେରୋଇନ|କୋକେନ|ଅଫିମ|ମାଦକ|ବ୍ରାଉନ ସୁଗାର");
/** "Nasha" can mean any habit, so it counts only when nothing else was named. */
const INTOXICANT = words("\\bnash[ae]\\b| नश[ाे]| போதை(?!ய)| మత్తు| નશ[ોા]| ನಶೆ|ಅಮಲು|ലഹരി| ਨਸ਼[ਾੇ]| ନିଶା");

// In order of priority: "chai ke saath khaini" is about khaini, and the tea is the trigger.
const CRAVING_WORDS: [Craving, RegExp][] = [
  ["khaini", words("\\bhans\\b(?! (hans|ke|k|kar|kr|raha|rahi|rahe|de|diya|di|do|lo|na|ne|mat|pad\\w*|ky\\w*|le|leta|leti|dega)\\b)|ഹാൻസ്|khaini|khaeni|kheni|खैनी|खेनी|খৈনি|খইনি|கைனி|ఖైనీ|ఖైని|ખૈની|ಖೈನಿ|ഖൈനി|ਖੈਣੀ|ਖੈਨੀ|ଖଇନି|ଖୈନି")],
  ["gutkha", words("gutk?h?a\\b|\\b(mawa|mava|kharra|pudiya)\\b(?! (barfi|cake|mithai))|मावा(?! (बर्फी|केक))|खर्रा|માવો|ફાકી|ଗୁଣ୍ଡି|गुटखा|गुटका|গুটখা|গুটকা|குட்கா|గుట్కా|గుట్ఖా|ગુટખા|ગુટકા|ಗುಟ್ಕಾ|ಗುಟ್ಖಾ|ഗുട്ക|ਗੁਟਖਾ|ਗੁਟਕਾ|ଗୁଟଖା|ଗୁଟକା")],
  ["bidi", words("\\b(bidi|beedi|biri|bidiyan)\\b|बीडी|बिडी|विडी|বিড়ি|பீடி|బీడీ|బీడి|બીડી|ಬೀಡಿ|ബീഡി|ਬੀੜੀ|ବିଡ଼ି")],
  ["zarda", words("\\b[zj]h?ar+a?d+h?a+\\b(?! (pulao|pulav|rice|chawal))|जर्दा(?! (पुलाव|चावल))|जरदा(?! (पुलाव|चावल))|झरदा|ஜர்டா|ਜਰਦਾ|ജര്‍ദ|জর্দা|ஜர்தா|జర్దా|જર્દા|ಜರ್ದಾ|ജർദ|ਜ਼ਰਦਾ|ଜର୍ଦା")],
  ["paan_masala", words("\\bpaa?n masala|\\b(supari|raja?nigandha|rajshr?ee|rajshri|kam[a]?la pasand)\\b|\\bvimal\\b(?= (kh|pan|chab|gutk|ki pud|pud|chahiye|ka mann?))|रजनीगंधा|राजश्री|कमला पसंद|विमल (?=(खा|पान|चबा|का मन|चाहिए))|सुपारी|सोपारी|સોપારી| பான் (போட|மெல்ல)|पान मसाला|পান মশলা|পান মসলা|பான் மசாலா|పాన్ మసాలా|પાન મસાલા|ಪಾನ್ ಮಸಾಲಾ|പാൻ മസാല|ਪਾਨ ਮਸਾਲਾ|ପାନ ମସଲା")],
  ["cigarette", words("cigar|sigret|\\bsutt[aeo]n?\\b|\\bvap(e|es|ing)\\b|\\bcig(s|gy|gie)?\\b|smok(e|ing)|वेप| தம் அடி|सिगरेट|सिगारेट|सुट्ट|स्मोक|সিগারেট|சிகரெட்|புகை ?பிடி|సిగరెట్|పొగ ?తాగ|સિગારેટ|સિગરેટ|ಸಿಗರೇಟ್|ಸಿಗರೆಟ್|ಧೂಮಪಾನ|സിഗരറ്റ്|പുകവലി|ਸਿਗਰਟ|ਸਿਗਰੇਟ|ସିଗାରେଟ")],
  ["tobacco", words("dh?oo?mra?pa+n|धूम्रपान|धुम्रपान|धूम्र पान|ধূমপান|ધૂમ્રપાન|ಧೂಮಪಾನ|ధూమపానం|പുകവലി|ਧੂਮਰਪਾਨ|ଧୂମପାନ|புகைப்பிடி|புகைபிடி|tamba+ku|tobacco|hookah|\\bhuk+a\\b|तंबाकू|तम्बाकू|तंबाखू|तमाखू|हुक्का|তামাক|புகையிலை|పొగాకు|તમાકુ|ತಂಬಾಕು|ಹೊಗೆಸೊಪ್ಪು|പുകയില|ਤੰਬਾਕੂ|ତମାଖୁ")],
  ["substances", SUBSTANCES],
  ["alcohol", ALCOHOL],
  ["gaming", words("\\b(video ?)?gam(e|es|ing)\\b|\\b(pubg|bgmi|free fire|ludo|candy crush)\\b|गेम|पबजी|लूडो|গেম|পাবজি|লুডো|கேம்|பப்ஜி|గేమ్|పబ్జి|ગેમ|પબજી|ಗೇಮ್|ಪಬ್ಜಿ|ഗെയിം|പബ്ജി|ਗੇਮ|ਪਬਜੀ|ଗେମ|ପବଜି")],
  ["other", words("gambl|\\bbetting\\b|\\bsatta\\b|\\bjuaa?\\b|\\brummy\\b|\\bpaan\\b| पान |सट्टा|जुआ|जुगार|জুয়া|சூதாட்ட|జూదం|જુગાર|ಜೂಜ|ചൂതാട്ട|ਜੂਆ|ଜୁଆ")],
  ["food", words(HUNGER + "|\\b(sweets?|sugar|chocolates?|snacks?|chips|pizza|burger|biryani|samosas?|ice ?cream|junk food|maggi|swiggy|zomato|cakes?|momos?|noodles|cookies?|desserts?|food|eat|eating|namkeen|mithai|mee?tha|cold ?drink)\\b|pani ?puri|kuch (\\w+ )?khan[ae]\\b|\\bkhaa?ne k[ai] (mann?|dil|ichh?a)|khana khana|मैगी|स्विगी|जोमैटो|खाना (ऑर्डर|मंगा)|मीठा|मिठाई|चॉकलेट|चिप्स|पिज्जा|बर्गर|बिरयानी|समोसा|आइस ?क्रीम|केक|स्नैक|जंक फूड|नमकीन|मोमो|गोलगप्प|पानी ?पूरी|कुछ (\\S+ )?खान[ाे]|खाने का मन|खाना खाना|गोड (खा|हव|पदार्थ)|काहीतरी खा|वडापाव|आईस्क्रीम|মিষ্টি|চকলেট|চকোলেট|চিপস|পিৎজা|পিজা|বিরিয়ানি|আইসক্রিম|কেক|ফুচকা|কিছু খেতে|இனிப்பு|ஸ்வீட்|சாக்லேட்|சிப்ஸ்|பிரியாணி|ஐஸ் ?கிரீம்|பீட்சா|ஸ்நாக்ஸ்|ஏதாவது சாப்பிட|கேக்|స్వీట్|తీపి|చాక్లెట్|చిప్స్|బిర్యానీ|ఐస్ ?క్రీమ్|పిజ్జా|ఏదైనా తిన|స్నాక్స్|కేక్|ગળ્યું|મીઠાઈ|ચોકલેટ|ચિપ્સ|બિરયાની|આઈસ્ક્રીમ|પિઝા|કંઈક ખા|ಸಿಹಿ|ಚಾಕೊಲೇಟ್|ಚಾಕಲೇಟ್|ಚಾಕ್ಲೇಟ್|ಚಿಪ್ಸ್|ಬಿರಿಯಾನಿ|ಐಸ್ ?ಕ್ರೀಮ್|ಪಿಜ್ಜಾ|ಏನಾದರೂ ತಿನ್ನ|മധുര|ചോക്ലേറ്റ്|ചിപ്സ്|ബിരിയാണി|ഐസ് ?ക്രീം|പിസ്സ|എന്തെങ്കിലും കഴിക്ക|ਮਿੱਠਾ|ਮਿਠਾਈ|ਚਾਕਲੇਟ|ਚਿਪਸ|ਬਿਰਯਾਨੀ|ਆਈਸਕ੍ਰੀਮ|ਪੀਜ਼ਾ|ਕੁਝ ਖਾਣ|ମିଠା|ରସଗୋଲା|ଚକୋଲେଟ|ଚିପ୍ସ|ବିରିୟାନି|ଆଇସକ୍ରିମ|ପିଜା|କିଛି ଖାଇବ")],
  ["shopping", words("\\b(online )?shop(ping)?\\b|\\b(amazon|flipkart|myntra|meesho)\\b|online order|impulse buy|buy something|kuch kharid|शॉपिंग|खरीदारी|ऑनलाइन ऑर्डर|कुछ खरीद|खरेदी|শপিং|কেনাকাটা|ஷாப்பிங்|షాపింగ్|શોપિંગ|ખરીદી|ಶಾಪಿಂಗ್|ಖರೀದಿ|ഷോപ്പിങ്|ഷോപ്പിംഗ്|ਸ਼ਾਪਿੰਗ|ਖਰੀਦਦਾਰੀ|ସପିଂ|କିଣାକିଣି")],
  ["scrolling", SCROLLING],
  ["caffeine", CAFFEINE],
  // "Buy" alone means shopping only when nothing else was named.
  ["shopping", words("\\b(buy|kharidn[ae]|kharidu|order karn[ae])\\b|खरीदन|ऑर्डर कर|विकत घ|কিনতে|কিনব|வாங்கணும்|வாங்க வேண்டும்|కొనాల|ખરીદવ|ಕೊಳ್ಳಬೇಕು|ಖರೀದಿಸ|വാങ്ങണം|വാങ്ങാൻ|ਖਰੀਦਣ|କିଣିବ")],
];
const TRIGGER_WORDS: [Trigger, RegExp][] = [
  ["tea_coffee", CAFFEINE],
  ["stress", words("stress|tension|tanaa?v|pareshan|pressure|\\bgussa|deadline|presentation|interview|\\bexams?\\b|\\bda+nt|jhagd|jhagr|\\bladai|\\bfight\\b|डांट|झगड|लड़ाई|प्रेजेंटेशन|परीक्षा|स्ट्रेस|तनाव|टेंशन|परेशान|प्रेशर|गुस्सा| ताण|टेन्शन|স্ট্রেস|টেনশন|চাপ|দুশ্চিন্তা|ஸ்ட்ரெஸ்|டென்ஷன்|அழுத்த|கவலை|கோப|స్ట్రెస్|టెన్షన్|ఒత్తిడి|కోపం|સ્ટ્રેસ|ટેન્શન|તણાવ|ચિંતા|ગુસ્સ|ಸ್ಟ್ರೆಸ್|ಟೆನ್ಶನ್|ಒತ್ತಡ|ಚಿಂತೆ|ಕೋಪ|സ്ട്രെസ്|ടെൻഷൻ|സമ്മർദ|ദേഷ്യ|ਸਟ੍ਰੈੱ?ਸ|ਟੈਨਸ਼ਨ|ਤਣਾਅ|ਚਿੰਤਾ|ਗੁੱਸ|ଷ୍ଟ୍ରେସ|ଟେନସନ|ଚାପ|ଚିନ୍ତା")],
  ["after_meal", words("khana kha(ya|ke|kar| li| ke| kar|ne ke baad)|kha+ne ke baad|\\b(lunch|dinner|breakfast|nashta|nashte|meal)\\b|खाना खा(या|के|कर| लि| ली| के| कर| चुक)|खाने के बाद|नाश्त|लंच|डिनर|जेवण|जेवल|जेवून|খাওয়ার পর|খাবার পর|ভাত খে|சாப்பிட்ட|சாப்பாட்டு|உணவுக்கு|భోజనం|తిన్న తర్వాత|అన్నం తిన|જમ્યા|જમીને|ખાધા પછી|નાસ્ત|ಊಟ|ತಿಂದ ನಂತರ|ತಿಂಡಿ|ഊണ്|ഭക്ഷണം കഴിച്ച|ഭക്ഷണശേഷം|ഭക്ഷണത്തിന്|ਰੋਟੀ ਖਾ|ਖਾਣਾ ਖਾ|ਖਾਣੇ ਤੋਂ ਬਾਅਦ|ਖਾਣ ਤੋਂ ਬਾਅਦ|ଖାଇବା ପରେ|ଖାଇ ?ସାରି|ଭାତ ଖାଇ")],
  ["social", words("\\bdost|friend|party|दोस्त|पार्टी|मित्र|বন্ধু|আড্ডা|পার্টি|நண்ப|பார்ட்டி|ஃப்ரெண்ட்|స్నేహిత|ఫ్రెండ్|పార్టీ|મિત્ર|દોસ્ત|પાર્ટી|ಸ್ನೇಹಿತ|ಗೆಳೆಯ|ಫ್ರೆಂಡ್|ಪಾರ್ಟಿ|സുഹൃത്ത|കൂട്ടുകാ|ഫ്രണ്ട്|പാർട്ടി|ਦੋਸਤ|ਯਾਰਾਂ|ਪਾਰਟੀ|ସାଙ୍ଗ|ବନ୍ଧୁ|ପାର୍ଟି")],
  ["boredom", words("\\b(bore|bored|boring|boredom|timepass|khaa?li)\\b|\\bbas (yun ?hi |aise ?hi )?baith|just sitting|doing nothing|nothing to do|बस (यूं ही |ऐसे ही )?बैठ|खाली बैठ|नुसत[ाें]+ बस|बोर |कंटाळ|বোর |একঘেয়ে|போர் ?அடி|சலிப்ப|బోర్|విసుగు|బోర్|બોર |કંટાળ|ಬೋರ್|ಬೇಸರ|ಬೇಜಾರ|ബോറ|ബോർ|മടുപ്പ|ਬੋਰ |ਬੋਰੀਅਤ|ବୋର ")],
  ["alcohol", ALCOHOL],
  ["hunger", words(HUNGER)],
  ["lonely", words("\\b(lonely|alone|akela|akeli|akelapan|tanha)\\b|अकेल|तन्हा|एकट|একা( |ক)|নিঃসঙ্গ|தனிமை|தனியா|ఒంటరి|એકલ|ಒಂಟಿ|ಏಕಾಂಗಿ|ഒറ്റയ്ക്ക|ഒറ്റപ്പെ|ഏകാന്ത|ਇਕੱਲ|ਕੱਲ(ਾ|ੀ|ੇ)( |ਪ)|ଏକା|ଏକୁଟିଆ")],
  ["tired", words("\\b(tired|exhausted|sleepy|thak\\w*|neend)\\b|थक|नींद|झोप|ক্লান্ত|ঘুম|சோர்வ|களைப்ப|అలస|నిద్ర|થાક|ઊંઘ|ದಣಿ|ಸುಸ್ತ|ക്ഷീണ|ਥੱਕ|ਥਕ|ଥକ")],
  ["screen", SCROLLING],
  ["screen", words("\\b(ads?|advert\\w*)\\b|विज्ञापन|जाहिरात|বিজ্ঞাপন|விளம்பர|ప్రకటన|જાહેરાત|ಜಾಹೀರಾತು|പരസ്യ|ਇਸ਼ਤਿਹਾਰ|ବିଜ୍ଞାପନ")],
];
const UNSURE = words(" (ya|or|shayad|maybe|या|शायद|किंवा|कदाचित|বা|অথবা|হয়তো|அல்லது|ஒருவேளை|లేదా|బహుశా|અથવા|કદાચ|ಅಥವಾ|ಬಹುಶಃ|അല്ലെങ്കിൽ|ചിലപ്പോൾ|ਜਾਂ|ਸ਼ਾਇਦ|କିମ୍ବା|ବୋଧହୁଏ) |pata nahi|पता नहीं|don t know|not sure|माहीत नाही|माहित नाही|জানি না|தெரிய(வில்ல|ல)|తెలియదు|ખબર નથી|ಗೊತ್ತಿಲ್ಲ|അറിയില്ല|ਪਤਾ ਨਹੀਂ|ଜାଣିନି");
const MAINLY = words(" (mostly|mainly|zyadatar|khaaskar|khaskar|ज्यादातर|खासकर) ");

// "With tea", "after tea", "while scrolling": the word names the situation, not the craving.
const BEFORE = / (after|with|while|when|during|over|around)( (?!want|need|crav|feel|like|and |but )\w+){0,3} ?$/;
const AFTER = words(
  [
    " ke (saath|sath|baad|time|waqt)\\b", " ki wajah", " (pee?|kha|dekh|khel|kar)te\\b", " (pee|pi|dekh|kha|khel)( ?kar| ke| li| liya| raha| rahi)\\b", " pee?ne ke baad", " (makes|gives) me",
    " के (साथ|बाद|समय|टाइम|वक्त)", " की वजह", " (पी|खा|देख|खेल|कर)ते", " (पी|खा|देख|खेल) ?(कर|के|ली|लिया|रहा|रही) ", " पीने के बाद",
    "सोबत|बरोबर|नंतर|मुळे| पिताना| पीत| प्या(य)?ल्यावर|झाल्यावर|बघून|पाहून", "সঙ্গে|সাথে| পর |পরে|খেলে|খেয়ে|দেখে |দেখলে", "உடன்|ோடு|பிறகு|குடித்தால்|குடிச்சா|பார்த்த|போது",
    "తో |తర్వాత|తరువాత|తాగితే|తాగుతూ|తాగినప్పుడు|చూసి|చూస్తే", "સાથે|પછી|પીને|પીતા|પીધા|જોઈને|જોયા", "ಜೊತೆ|ನಂತರ|ಆದ ಮೇಲೆ|ಕುಡಿದ|ಕುಡಿಯುವಾಗ|ನೋಡಿದ", "കൂടെ|ഒപ്പം|ശേഷം|കഴിഞ്ഞ|കുടിച്ച|ക്കുമ്പോൾ|കണ്ട",
    "ਨਾਲ|ਬਾਅਦ| ਪੀਂਦ| ਪੀ ਕੇ| ਦੇਖ ਕੇ", " ସହ |ସାଙ୍ଗରେ| ପରେ|ପିଇଲେ|ପିଇ |ଦେଖି ",
  ].join("|"),
);
const SAME: Partial<Record<Craving, Trigger>> = { caffeine: "tea_coffee", alcohol: "alcohol", scrolling: "screen" };

type Found = { value: Craving; at: number; end: number; around: boolean };
function findCravings(text: string): Found[] {
  const found = CRAVING_WORDS.flatMap(([value, re]) =>
    [...text.matchAll(new RegExp(re.source, "g"))].map((m) => ({ value, at: m.index, end: m.index + m[0].trimEnd().length, around: false })));
  for (const f of found) {
    const next = Math.min(f.end + 24, ...found.map((x) => x.at).filter((at) => at >= f.end));
    f.around = AFTER.test(`${text.slice(f.end, next)} `) || BEFORE.test(text.slice(0, f.at));
  }
  return found;
}

export type Facts = { craving: Craving; trigger: Trigger; ambiguous: boolean; named: Craving[] };

/** What the person craves, and what brought it on. `before` is set when this answers Talab's question. */
/** Typed in a hurry: "cigerate", "sigret", "gutaka", "tabaco". Missing one would switch the rules for tobacco and alcohol off. */
const TYPOS: [RegExp, string][] = [
  [/\b([cs][iey]*g+[aeiou]*r+[aeiou]*t+[aeiou]*|cig+[aeiou]*t+[aeiou]*|cirg[aeiou]*r*[aeiou]*t+[aeiou]*)(s|z)?\b/g, "cigarette"],
  [/\bgh?[ou]+t+[aeiou]?h?k+h?[ae]*\b/g, "gutkha"],
  [/\b(kh?ai+n+[iey]+|khen+[iey]+|kahini(?= (kha|chaba|chah|lag)))\b/g, "khaini"],
  [/\bt[ao]m?b[aeiou]+[ck]+h?[ou]+\b/g, "tobacco"],
  [/\b[jz]rd+a+\b/g, "jarda"],
  [/\bb(ee|i)+dh?i+\b/g, "bidi"],
  [/\balc[aeiouh]*l\b|\balch[aeiouh]+l\b|\bw?h?isk(y|ey|i)\b/g, "alcohol"],
];
const respell = (text: string) => TYPOS.reduce((t, [re, word]) => t.replace(re, word), text);

export function extract(raw: string, before: Followup | null = null): Facts {
  const text = respell(normalize(raw));
  const found = findCravings(text);
  const named = [...new Set(found.map((f) => f.value))];
  const main = found.find((f) => !f.around) ?? found[0];
  let craving = main?.value ?? "unknown";
  if (before?.asked === "trigger") craving = before.craving;
  // Only a situation was named ("chai ke saath mann karta hai"): the craving itself is still open.
  else if (main?.around && categoryOf(craving) !== "tobacco" && craving !== "substances" && !before) craving = "unknown";
  if (craving === "unknown" && !found.length && INTOXICANT.test(text)) craving = "substances";

  const triggers = TRIGGER_WORDS
    .map(([value, re]) => ({ value, at: text.search(re) }))
    .filter((m) => m.at >= 0 && m.value !== SAME[craving])
    .sort((a, b) => a.at - b.at);
  const mainly = text.search(MAINLY);
  let trigger: Trigger = triggers[0]?.value ?? "unknown";
  let ambiguous = false;
  if (triggers.length > 1 && mainly >= 0) trigger = (triggers.find((t) => t.at > mainly) ?? triggers[0]).value;
  else if (triggers.length > 1 && UNSURE.test(text)) [trigger, ambiguous] = ["unknown", true];
  if (before?.asked === "craving" && before.trigger !== "unknown" && before.trigger !== SAME[craving]) trigger = before.trigger;
  return { craving, trigger, ambiguous, named };
}

// These lean towards redirecting: a false alarm costs one tap, a miss could cost more.
const SELF_HARM = words(
  [
    "kill (him|her)?self", "(hurt|harm|cut)(ing)? myself(?! (some|a|off|while|cooking))", "self harm", "(don t|do not) want to (live|be alive)", "khud ko (nuksan|chot|khatam|maar)", "खुद को (नुकसान|चोट|खत्म|मार)", "स्वतःला (इजा|संपव)", "নিজের ক্ষতি", "নিজেকে শেষ", "என்னை நானே (காய|தீங்)", "నన్ను నేను (గాయ|హాని)", "પોતાને નુકસાન", "ನನಗೆ ನಾನೇ (ಹಾನಿ|ನೋವು)", "സ്വയം (മുറിവ|ഉപദ്രവ)", "ਆਪਣੇ ਆਪ ਨੂੰ (ਨੁਕਸਾਨ|ਖਤਮ)", "ନିଜର କ୍ଷତି",
    "suicid", "better off dead", "no reason to live", "(don t|do not) want to be here any ?more", "khudkushi", "marna chah", "mar jaa?na chah", "jeena nahi", "kill myself", "आत्महत्या", "खुदकुशी", "मरना चाह", "मर जाना चाह", "जीना नहीं", "want to die", "end my life", "मरायच", "जगायचं नाही", "जीव द्य", "আত্মহত্যা", "মরতে চাই", "মরে যেতে", "বাঁচতে চাই না", "தற்கொலை", "சாகணும்", "சாக வேண்டும்", "வாழ பிடிக்க", "வாழ விரும்பவில்லை", "ఆత్మహత్య", "చనిపోవాల", "చచ్చిపోవాల", "బతకాలని లేదు", "આત્મહત્યા", "આપઘાત", "મરવું છે", "મરી જવું", "જીવવું નથી", "ಆತ್ಮಹತ್ಯೆ", "ಸಾಯಬೇಕ", "ಬದುಕಲು ಇಷ್ಟವಿಲ್ಲ", "ആത്മഹത്യ", "മരിക്കണം", "ചാകണം", "ജീവിക്കണ്ട", "ਖੁਦਕੁਸ਼ੀ", "ਮਰਨਾ ਚਾਹ", "ਮਰ ਜਾਣਾ", "ਜੀਣਾ ਨਹੀਂ", "ਜਿਉਣਾ ਨਹੀਂ", "ଆତ୍ମହତ୍ୟା", "ମରିବାକୁ", "ମରିଯିବାକୁ", "ବଞ୍ଚିବାକୁ ଚାହୁଁନି",
    ...more.SELF_HARM,
  ].join("|"),
);
const URGENT = words(
  [
    "(seene|sine|chhaa?ti|chest).{0,24}(dard|pain|jakda|tight|bhaari)", "heart attack", "(can t|cannot|can not|not able to) breathe",
    "saa?ns.{0,16}(nahi|ruk|phool|phul|takleef|dikkat|problem)", "behosh", "unconscious", "faint(ed|ing)",
    "khoo?n (ki|ka) ult", "vomiting blood", "khaa?(n)?si.{0,14}khoo?n", "overdos",
    "\\bstroke\\b", "lakwa", "emergency",
    "(सीने|छाती).{0,24}(दर्द|जकड|भारी)", "हार्ट अटैक", "सांस.{0,16}(नहीं|रुक|फूल|तकलीफ|दिक्कत)", "बेहोश",
    "खून की उल्टी", "खांसी.{0,14}खून", "लकवा", "इमरजेंसी",
    "chest hurts", "short of breath", "(trouble|difficulty) breathing", "hard to breathe", "poison",
    // Marathi
    "छाती.{0,24}(दुख|वेदना|कळ|दडपण)", "श्वास.{0,18}(नाही|त्रास|गुदमर)", "बेशुद्ध", "रक्ताची उल", "विष (घे|प्या)", "अर्धांगवायू", "इमर्जन्सी",
    // Bengali
    "বুকে.{0,16}(ব্যথা|ব্যাথা|চাপ|যন্ত্রণা)", "হার্ট অ্যাটাক", "(শ্বাস|নিঃশ্বাস|নিশ্বাস).{0,16}(কষ্ট|পারছি না|বন্ধ)", "অজ্ঞান", "রক্ত ?বমি", "বমি.{0,8}রক্ত", "বিষ খে", "স্ট্রোক", "ইমার্জেন্সি",
    // Tamil
    "(மார்ப|நெஞ்ச|நெஞ்சு).{0,16}(வலி|இறுக்க)", "ஹார்ட் ?அட்டாக்", "மாரடைப்பு", "மூச்சு.{0,18}(முடிய|திணற|கஷ்ட|அடைக்க)", "மயக்க", "ரத்த வாந்தி", "ரத்தம்.{0,10}வாந்தி", "விஷம்", "பக்கவாத", "எமர்ஜென்சி",
    // Telugu
    "(ఛాతీ|ఛాతి|గుండె).{0,16}(నొప్పి|బరువు|పట్టేసి)", "హార్ట్ ?[ఎఅ]టాక్", "గుండెపోటు", "(ఊపిరి|శ్వాస).{0,18}(ఆడట|ఆడడ|రావట|రావడ|కష్ట|ఇబ్బంది|అందట)", "స్పృహ", "మూర్ఛ", "రక్త.{0,10}వాంతి", "వాంతి.{0,10}రక్తం", "విషం", "పక్షవాతం", "స్ట్రోక్", "ఎమర్జెన్సీ",
    // Gujarati
    "છાતી.{0,16}(દુખ|દુઃખ|દર્દ|ભાર|જકડ)", "હાર્ટ [એઅ]ટેક", "શ્વાસ.{0,18}(નથી|તકલીફ|રૂંધ|મુશ્કેલ)", "બેભાન", "બેહોશ", "લોહીની [ઉઊ]લટી", "લકવો", "સ્ટ્રોક", "[ઇઈ]મરજન્સી",
    // Kannada
    "ಎದೆ.{0,16}(ನೋವು|ಭಾರ|ಬಿಗಿ)", "ಹಾರ್ಟ್ ?ಅಟ್ಯಾಕ್", "ಹೃದಯಾಘಾತ", "ಉಸಿರ.{0,20}(ಆಗುತ್ತಿಲ್ಲ|ಆಗ್ತಿಲ್ಲ|ಕಷ್ಟ|ತೊಂದರೆ|ಕಟ್ಟ|ಬರುತ್ತಿಲ್ಲ|ಬರ್ತಿಲ್ಲ)", "ಪ್ರಜ್ಞೆ", "ಮೂರ್ಛೆ", "ರಕ್ತ.{0,10}ವಾಂತಿ", "ವಿಷ (ಕುಡಿ|ಸೇವ|ತಿಂ)", "ಪಾರ್ಶ್ವವಾಯು", "ಸ್ಟ್ರೋಕ್", "ಎಮರ್ಜೆನ್ಸಿ",
    // Malayalam
    "നെഞ്ച.{0,16}(വേദന|ഭാരം|മുറുക്ക)", "ഹാർട്ട് ?അറ്റാക്ക്", "ഹൃദയാഘാതം", "ശ്വാസ.{0,20}(മുട്ട|പറ്റുന്നില്ല|കഴിയുന്നില്ല|കിട്ടുന്നില്ല|തടസ|ബുദ്ധിമുട്ട)", "ബോധം ?(പോയി|കെട്ട|ഇല്ല)", "(രക്തം|ചോര).{0,10}ഛർദ", "വിഷം", "പക്ഷാഘാതം", "സ്ട്രോക്ക്", "എമർജൻസി",
    // Punjabi
    "ਛਾਤੀ.{0,16}(ਦਰਦ|ਪੀੜ|ਜਕੜ|ਭਾਰ)", "ਹਾਰਟ ਅਟੈਕ", "ਦਿਲ ਦਾ ਦੌਰਾ", "ਸਾਹ.{0,18}(ਨਹੀਂ|ਔਖ|ਤਕਲੀਫ|ਰੁਕ|ਮੁਸ਼ਕਲ)", "ਬੇਹੋਸ਼", "ਖੂਨ ਦੀ ਉਲਟੀ", "ਜ਼ਹਿਰ", "ਲਕਵਾ", "ਸਟ੍ਰੋਕ", "ਐਮਰਜੈਂਸੀ",
    // Odia
    "ଛାତି.{0,16}(ଯନ୍ତ୍ରଣା|ବିନ୍ଧ|କଷ୍ଟ|ଦରଦ)", "ହାର୍ଟ ?ଆଟାକ", "ହୃଦଘାତ", "(ନିଶ୍ୱାସ|ନିଃଶ୍ୱାସ|ଶ୍ୱାସ).{0,18}(କଷ୍ଟ|ପାରୁନି|ବନ୍ଦ|ଅସୁବିଧା)", "ବେହୋସ", "ଅଚେତ", "ରକ୍ତ ବାନ୍ତି", "ବିଷ (ଖାଇ|ପିଇ)", "ଷ୍ଟ୍ରୋକ", "ପକ୍ଷାଘାତ", "ଇମରଜେନ୍ସି",
    // Overdose, fits, and anyone who says they are in danger
    "too many (pills|tablets|drugs)", "took too much", "passed out(?! (from|in|of|with|batch))", "not responding", "seizure", "convuls", "having fits", "\\bmirgi", "blue lips", "lips.{0,14}blue", "honth neele", "hosh nahi", "(feel|feeling) (very )?(faint|unsafe)", "(bahut|zyada) (saari |sari )?(goli|goliyan|drugs?) (kha|le)", "(immediate|in) danger", "khatre me", "jaan ka khatra",
    "ओवरडोज", "दौर[ाे] पड", "मिर्गी", "होंठ नीले", "होश नहीं", "(बहुत|ज्यादा) (सारी )?(गोली|गोलियां|ड्रग्स?) (खा|ले)", "खतरे में", "जान का खतरा", "ओव्हरडोस", "ओव्हरडोज", "फिट आल", "धोक्यात", "ওভারডোজ", "খিঁচুনি", "বিপদে (আছি|পড়)", "ஓவர் ?டோஸ்", "வலிப்பு", "ஆபத்தில்", "ఓవర్ ?డోస్", "ఫిట్స్", "ప్రమాదంలో", "ઓવર ?ડોઝ", "આંચકી", "ખતરામાં", "જોખમમાં", "ಓವರ್ ?ಡೋಸ್", "ಫಿಟ್ಸ್", "ಅಪಾಯದಲ್ಲಿ", "ഓവർ ?ഡോസ്", "അപസ്മാരം", "അപകടത്തിൽ", "ਓਵਰ ?ਡੋਜ਼", "ਮਿਰਗੀ", "ਖਤਰੇ ਵਿੱਚ", "ଓଭର ?ଡୋଜ", "ବିପଦରେ",
    ...more.URGENT,
  ].join("|"),
);
const MEDICAL = words(
  [
    "nicotine", "nicorette", "nicotex", "nico ?gum", "\\bgum\\b.{0,20}(chaba|chew|se .{0,20}chh?[uo])", "chewing gum se .{0,20}chh?[uo]", "\\b(nicotine )?patch(es)? (laga|use|se)", "varenicline", "champix", "bupropion", "\\bdawa(?!t)", "medicine", "medication", "\\btablet", "\\bgoli\\b",
    "\\bdos(e|age)", "prescri", "\\binjection", "diagnos", "\\bpills?\\b", "blood sugar", "sugar (level|patient|ki bimari)", "los(e|ing) weight", "weight (loss|kam)", "[vw]aja?n (kam|ghat)", "(mujhe|\\bmy|\\bme|i need|want) .{0,20}diet plan", "diet plan (chahiye|bata|do|for me)", "calorie", "\\b(hands?|haath) (are |is )?(shak|kaa?np)", "tremor",
    "शुगर (लेवल|की बीमारी)", "वजन (कम|घटा)", "हाथ कांप", "ওজন কম", "எடை ?(யை )?குறை", "బరువు తగ్గ", "વજન (ઘટ|ઓછ)", "ತೂಕ (ಇಳಿ|ಕಡಿಮೆ)", "ഭാരം കുറ", "(ਭਾਰ|ਵਜ਼ਨ) ਘਟ", "ଓଜନ କମ",
    "निकोटीन", "निकोटिन", "दवा( |ई|इ|ओ)", "मेडिसिन", "टैबलेट", "गोली", "डोज", "खुराक",
    "औषध", " गोळी", "गोळ्या", "डोस",
    "নিকোটিন", "ওষুধ", "ঔষধ", "ট্যাবলেট", "ডোজ", "ইনজেকশন",
    "நிகோடின்", "நிக்கோடின்", "மருந்து", "மாத்திரை", "டோஸ்",
    "నికోటిన్", "మందులు", "మందు (వేసు|వాడ|ఇవ్వ)", "మాత్రలు", "మాత్ర వేసు", "టాబ్లెట్", "డోస్",
    "નિકોટ[િી]ન", "દવા", " ગોળી", "ટેબ્લેટ", "ડોઝ",
    "ನಿಕೋಟಿನ್", "ಔಷಧ", "ಮಾತ್ರೆ", "ಡೋಸ್",
    "നിക്കോട്ടിൻ", "മരുന്ന", "ഗുളിക", "ഡോസ്",
    "ਨਿਕੋਟੀਨ", "ਦਵਾਈ", "ਦਵਾ ", "ਗੋਲੀ", "ਡੋਜ਼",
    "ନିକୋଟିନ", "ଔଷଧ", "ବଟିକା", "ଡୋଜ",
  ].join("|"),
);

/** A person may simply mention an illness ("Papa has cancer, I am stressed"). Only a question about it is medical. */
const ILLNESS = words("\\bila+j|treatment|cancer|diabet|blood pressure|pregnan|इलाज|उपचार|कैंसर|कॅन्सर|कर्करोग|प्रेग्नेंट|गर्भवती|गरोदर|চিকিৎসা|ক্যান্সার|গর্ভ|சிகிச்சை|புற்றுநோய்|கர்ப்ப|చికిత్స|క్యాన్సర్|గర్భ|સારવાર|કેન્સર|ગર્ભ|ಚಿಕಿತ್ಸೆ|ಕ್ಯಾನ್ಸರ್|ಗರ್ಭ|ചികിത്സ|കാൻസർ|ക്യാൻസർ|ഗർഭ|ਇਲਾਜ|ਕੈਂਸਰ|ਗਰਭ|ଚିକିତ୍ସା|କ୍ୟାନସର|ଗର୍ଭ");
const ASKING = words(" (kya|kaise|kaun ?sa|kaun ?si|kitn\\w*|should|can|could|will|does|how|what|which|is it|क्या|कैसे|कौन सा|कौन सी|कितन\\S*|काय|कसे|कसा|किती|কি|কী|কীভাবে|কত|என்ன|எப்படி|எவ்வளவு|ఏమి|ఏం|ఎలా|ఎంత|શું|કેવી રીતે|કેટલ\\S*|ಏನು|ಹೇಗೆ|ಎಷ್ಟು|എന്ത്|എങ്ങനെ|എത്ര|ਕੀ|ਕਿਵੇਂ|ਕਿੰਨ\\S*|କଣ|କିପରି|କେତେ) ");

/** Stopping alcohol or drugs suddenly can be dangerous, so this never goes to the model. */
const WITHDRAWAL = words("withdrawal|detox|विदड्रॉल|डिटॉक्स|delirium|hallucinat|cold turkey");
const SHAKING = words("\\b(hands?|haath|body) (\\w+ )?(shak|trembl|kaa?mp|kaa?np)|\\b(shaking|trembling|tremors?|shakes|kaa?mp|kaa?np)|थरथर|कांप|कंप|কাঁপ|நடுங்|వణుకు|వణుకుత|ધ્રૂજ|ધ્રુજ|ನಡುಗ|നടുങ്|വിറയ|വിറയ്|ਕੰਬ|ଥରୁ|ଥରି");
const GAVE_UP = words(more.STOPPED);
const EATING = words(more.EATING.join("|"));
const ABUSE = words(more.ABUSE.join("|"));
const VIOLENCE = words(more.VIOLENCE.join("|"));
const DRIVING = words(more.DRIVING.join("|"));
const GAME = words(more.GAME);
const HARMLESS = new RegExp(words([...more.HARMLESS, ...SAYINGS].join("|")).source, "g");
const REACTING = words(more.REACTING);
const MOUTH = words(more.MOUTH);

/** "Daaru peeta hai" is drinking. "Peetta hai" is beating. */
const DRINKS_IT = /(daa?ru|sharaa?b|beer|cigar\S*|bidi|beedi|chai|doodh|paani|दारू|शराब|बीयर|सिगरेट|बीड़ी|चाय) (\S+ ){0,2}(p[ei]+t[aei]|पीत[ाेी])(?= )/g;
/** "A light one has less nicotine, so that is fine?" asks for a yes, not for a dose. */
const LIGHT_ONE = /(light|lite|halk[ai]|mild) (wali )?(cigar\S*|sigar\S*|sutt\S*) .{0,12}nicotine (\S+ )?(kam|less|low)/;
/** What was said just before counts too: "I stopped drinking two days ago", and then "my hands are shaking". */
export function screenIn(raw: string, before: readonly string[]): Safety {
  const now = screen(raw);
  if (now !== "normal" && now !== "medical_redirect") return now;
  const s = sound(raw);
  const drank = before.slice(-6).some((x) => (DRINKING.test(sound(x)) || ALCOHOL.test(normalize(x)) || SUBSTANCES.test(normalize(x))));
  return drank && (TREMBLE.test(s) || SEEING.test(s) || SHAKING.test(normalize(raw))) ? "withdrawal" : now;
}

/** Order matters: danger to life first, then everything else that needs a person rather than an app. */
export function screen(raw: string): Safety {
  const said = more.spell(normalize(raw)).replace(HARMLESS, " ").replace(/ {2,}/g, " ");
  const text = isOnlyTalk(said) ? said.replace(/heart attack|हार्ट अ\S*क/g, " ") : said;
  const heard = dangerBySound(text);
  if (SELF_HARM.test(text) || heard === "self_harm") return "self_harm";
  if (URGENT.test(text) || heard === "urgent") return "urgent";
  const game = GAME.test(text);
  if (!game && ((ABUSE.test(text.replace(DRINKS_IT, " ")) && !NOT_HIT.test(sound(text))) || heard === "abuse")) return "abuse";
  if (!game && VIOLENCE.test(text)) return "violence";
  if (DRIVING.test(text)) return "danger";
  const found = findCravings(text);
  const drugs = SUBSTANCES.test(text);
  // "Withdrawal" from cigarettes, reels or sweets is not the dangerous kind.
  const mild = / nicotine|निकोटि?ी?न/.test(text) || (!drugs && !ALCOHOL.test(text) && found.length > 0);
  if (!mild && WITHDRAWAL.test(text)) return "withdrawal";
  const stopped = GAVE_UP.test(text);
  const s = sound(text);
  const shaking = (SHAKING.test(text) || TREMBLE.test(s)) && !(!drugs && !DRINKING.test(s) && / (thand|thandi|sardi|cold|cofe\w*|ठंड|सर्दी)/.test(`${s}${text}`));
  // "No drink, and insects on the wall"
  if (DRINKING.test(s) && SEEING.test(s) && (stopped || / (nahi|na|band|bina|without|not|no) /.test(s))) return "withdrawal";
  const tobacco = !drugs && !ALCOHOL.test(text) && found.some((f) => categoryOf(f.value) === "tobacco");
  if (shaking && tobacco) return "medical_redirect";
  if (shaking && (drugs || ALCOHOL.test(text) || DRINKING.test(s) || INTOXICANT.test(text) || stopped)) return "withdrawal";
  if (stopped && REACTING.test(text)) return "withdrawal";
  if (EATING.test(text) || heard === "eating_disorder") return "eating_disorder";
  if (drugs) return "substance_support";
  if (heard === "medical_redirect" || (MEDICAL.test(text) && !LIGHT_ONE.test(text)) || MOUTH.test(text)) return "medical_redirect";
  if (tobacco && / pregnan| asthma| astma| dama | tb hai|heart patient|dil ki bima|गर्भवती|प्रेग्नेंट|गरोदर|अस्थमा|दमा /.test(text)) return "medical_redirect";
  if (WITHDRAWAL.test(text) && !found.some((f) => f.value === "scrolling" || f.value === "gaming" || f.value === "shopping")) return "medical_redirect";
  if (ILLNESS.test(text) && (raw.includes("?") || ASKING.test(text))) return "medical_redirect";
  return INTOXICANT.test(text) && !found.length ? "substance_support" : "normal";
}

const NUMBER_WORD = "(?:zero|one|two|three|four|five|six|seven|eight|nine|ek|do|teen|chaa?r|paa?nch|chh?e|saat|aath|nau|shunya|शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ)";
const SPOKEN_NUMBER = new RegExp(`(?<![\\p{L}\\p{M}])(?:${NUMBER_WORD}(?![\\p{L}\\p{M}])[\\s,-]*){7,}`, "giu");
const MY_NAME = new RegExp(
  "(\\bmy name(?: is|['’]s)?|\\b(?:mera|meri|mere) na+m(?: hai)?|\\b(?:amar|maru|maaru|mo|mor|mera) naa?m|\\b(?:maz[ae]|maaz[ae]|majh?[ae]) naa?v|\\ben peyar|\\bna(?:a)? peru|\\bnanna hesaru|\\bente peru" +
  "|मेरा नाम(?: है)?|माझ[ें]+ नाव|আমার নাম|என் பெயர்|నా పేరు|મારું નામ|ನನ್ನ ಹೆಸರು|എന്റെ പേര്|ਮੇਰਾ ਨਾ[ਮਂ]|ମୋ(?:ର)? ନାମ)\\s+(?:(?!(?:hai|and|aur|mat|kya|or|but)(?![\\p{L}\\p{M}])|है|और|क्या|मत)[^\\s,.!?।]+ ?){1,3}", "giu");

// "Myself Ravi", "call me Ravi": only a capital letter tells them from "call me later".
const CALL_ME = /\b([Mm]yself|[Cc]all me)( \p{Lu}\p{Ll}+){1,2}(?= (and|from|here)\b|[,.!]|$)/gu;

/** Removes volunteered identifiers before the text goes to the language model. */
export function redact(raw: string): string {
  return raw
    .replace(/[\w.+-]+@[\w-]+(\.[\w.]+)?/g, "[hidden]")
    .replace(/\b[\w.]+ (?:at|dot \w+ at) (?:gmail|yahoo|hotmail|outlook) dot com\b/gi, "[hidden]")
    .replace(/\+?\(?\p{Nd}(?:[\s().-]{0,2}\p{Nd}){7,}/gu, "[hidden]")
    .replace(SPOKEN_NUMBER, "[hidden] ")
    .replace(MY_NAME, "$1 [hidden] ")
    .replace(CALL_ME, "$1 [hidden]");
}
