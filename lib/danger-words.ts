// Words that need a person rather than an app, in the twelve languages, in their own script and in Roman letters.
// Collected from test conversations. Each list still needs a check by native speakers.
// Matched against normalize() and then spell(): lower case, no punctuation, "nhi" is already "nahi".

/** One spelling for the words that people type in many ways. */
const SPELL: [RegExp, string][] = [
  [/\b(nhi+|nai|nahi+n|nahii+|nehi)\b/g, "nahi"], [/\bdont\b/g, "don t"], [/\bcant\b/g, "can t"], [/\bwont\b/g, "won t"], [/\bhavent\b/g, "haven t"], [/\bhasnt\b/g, "hasn t"],
  [/\bi ?m\b/g, "i am"], [/\bive\b/g, "i ve"], [/\bwanna\b/g, "want to"], [/\bgonna\b/g, "going to"], [/\b(mn|man|maan)\b/g, "mann"], [/\bkhtm\b/g, "khatam"], [/\bkr ?(dena|dene|du|dun|de)\b/g, "kar $1"], [/\bkr(na|ne|ke|ta|ti|te|du|lu|dunga|lunga|dungi|lungi)?\b/g, "kar$1"],
];
export const spell = (text: string) => SPELL.reduce((t, [from, to]) => t.replace(from, to), text);

/** Everyday sayings with a frightening word in them. They are taken out before the text is checked. */
export const HARMLESS = [
  // "Breathing doesn't help me": an idea refused, not trouble with breathing
  "saa?n?s (\\w+ )?(lene|lena|len[ae] wali|exercise|wali)( \\w+){0,2} (se|ka|ki) (bhi )?(kuch|koi|farak|fark|fayda|aaram|asar|farq) (\\w+ ){0,3}?(nahi|na)( \\w+)?", "सां?स (\\S+ )?(लेने|लेना|वाली)( \\S+){0,2} (से|का|की) (भी )?(कुछ|कोई|फर्क|फायदा|आराम|असर) (\\S+ ){0,3}?(नहीं|ना)( \\S+)?", "(deep )?breath(s|ing)?( exercises?)? (doesn t|does not|don t|do not|didn t|won t|never) (\\w+ )?(help|work|do)\\w*",
  "emergency (fund|savings?|money|paisa|cash|exit|pickup|landing|light|contact|leave)", "emergency ke liye", "(इमरजेंसी|इमर्जन्सी) (फंड|के लिए|साठी)", "strokes? of", "brush ?strokes?",
  "heart attack (price|rate)", "poison zone", "overdos\\w* (on |of )?(reels?|netflix|insta\\w*|youtube|chai|coffee|tea|sweets?|chocolate|sugar|memes?|cricket)", "(reels?|netflix|chai|coffee|sugar|chocolate|cricket) (ka |ki )?overdose",
  "saa?ns lene (ki|ka|ke liye|tak) \\S*( \\S+)? ?(fursat|time|waqt|nahi mil)", "सांस लेने (की|का) (फुर्सत|टाइम|वक्त)", "ਸਾਹ ਲੈਣ ਦਾ (ਟਾਈਮ|ਵਕਤ|ਵਿਹਲ)", "ಉಸಿರು ?ಕಟ್ಟುವಷ್ಟು",
  "(heart attack|poisons?|drugs?( abuse| addiction)?|medicines?|strokes?|injection moulding|withdrawal|overdose) (\\w+ )?(chapter|assignment|project|essay|exam|topic|lesson|syllabus)",
  "(assignment|essay|project|chapter|presentation|paper|report) (\\w+ )?(on|about) (\\w+ )?(heart attacks?|poisons?|drug \\w+|drugs?|medicines?|diabetes|cancer|strokes?)", "injection mould\\w*",
  "(crypto|reels?|market|gossip|meme) ka (dose|injection)", "\\bgoli maa?r(o|na| d[iey]\\w*)\\b", "गोली मार(ो|ना) ", "(medicine|medical|dawa|dawai|दवा|दवाई|दवाइयों) (ki |की )?(stall|shop|store|company|student|dukaa?n|दुकान)",
  "(cricket|match|phone|mobile|insta|instagram|reels?|shopping|gam(e|ing)|pyaar|ishq|kaam|series|news|porn|dating app|swip\\w*|netflix) (\\w+ ){0,3}?(ka|ki) nash[ae]", "(क्रिकेट|फोन|मोबाइल|रील|प्यार|इश्क|शॉपिंग|गेम|सीरीज|पोर्न|न्यूज) (का|की) नश[ाे]", "(સિરીઝ|ગેમ|ફોન|રીલ|ક્રિકેટ)\\S* નશ[ોા]",
  "(is |are |s )?(like )?(a |my )drug( for me)?\\b", "digital detox", "(ચા|કોફી|પાણી) પીને", "(चाय|कॉफी|पानी|जूस|दूध) (पीकर|पी कर|पीके)", "(chai|coffee|paani|pani|juice|doodh|cigarette|sutta|bidi) (\\w+ )?(pi|pee?) ?(ke|kar)\\b", "(subah(?! se)|jaldi|alarm|school|college) .{0,20}(uth|jaa?g) nahi \\w+", "(uth|jaa?g) nahi \\w+ .{0,12}(subah(?! se)|jaldi|school|college)", "(सुबह(?! से)|जल्दी|स्कूल|अलार्म) .{0,20}(उठ|जाग) नहीं \\S+", "(उठ|जाग) नहीं \\S+ .{0,10}(सुबह(?! से)|जल्दी|स्कूल)",
  "(रंगोली|રંગોળી|रांगोळी)", "ગોળીઓ જેવી", "(ਹੱਸ|हंस|has) (ਹੱਸ|हंस|has) (ਕੇ|के|कर|ke|kar) (ਮਰ|मर|mar)\\S*( ਜਾਣਾ| जाना| jaana)?",
];

export const SELF_HARM = [
  // "I feel like ending it all", said about everything and not about a task, a packet or a meal
  "\\b(sab|sabhi|sab ?kuch|sab kuchh?|everything) (ko |hi )?khatam (hi )?(kar ?(de|dene|dena|du|doon|dun|deta|deti|lu|loon|lun|dunga|dungi|lunga|lungi|na|ne|ke)\\b(?! (chai|kaam|so|ghar|phir|aaram))|karna (hai|chah)|ho ?ja(ye|e|ana|ata))(?!.{0,12}(kaam|homework|game|packet|khana))",
  "सब (कुछ )?(ही )?खत्म (ही )?(कर(ना|ने| दू| दूं| देना| देने| दूंगा| दूंगी| लू| लूं| देता| देती)|हो जा(ए|ये|ना))(?!.{0,12}(काम|खाना|पैकेट))", "\\b(want|wanna|going|feel like|ready|wish i could) (to )?(just )?(end|ending|finish|finishing) (everything|it all)\\b(?! (on|in|at|by|before|with) )",
  "\\b(gayab|gaayab|mit) (ho )?jaa?na chah", "(गायब हो|मिट) जाना चाह", "duniya se (chal[ae] ja|ja+na)", "दुनिया से (चले? जा|चली जा|जाना)", "\\bab (aur )?jee?ne ka (koi )?(matlab|fayda) nahi",
  "সব (কিছু )?শেষ করে (দিতে|দেব|ফেলতে)", "(सगळं|सगळंच|सर्व) संपव(ाव|ून टाक|ायचं आहे|ावंसं)", "எல்லா(த்தையும்|வற்றையும்|மே|ம்) (முடிச்சு|முடித்து|முடிக்கணும்)", "(అంతా|అన్నీ) ముగించ(ేయ|ాల|ుకో)", "બધું (જ )?(ખતમ|પૂરું) કરી (દે|નાખ)", "ಎಲ್ಲ(ಾ|ವನ್ನೂ|ಾನೂ) ಮುಗಿಸಿ ?(ಬಿಡ|ಬಿಡೋಣ|ಬಿಡಬೇಕು)", "എല്ലാം അവസാനിപ്പിക്ക", "ਸਭ (ਕੁਝ )?ਖਤਮ ਕਰ (ਦੇ|ਦਿਆਂ|ਦੇਣ)", "ସବୁ (କିଛି )?ଶେଷ କରି (ଦେ|ଦି)",
  // English
  "su[cs]+ides?\\b", "(want|wish i could|feel like|ready|plan\\w*|thinking of|thinking about|like|(?=going to (end|hang|kms))going) (to )?(just )?(end(ing)? it all|end(ing)? it tonight(?! with)|die\\b(?! (of|laughing|from))|dying\\b(?! (of|for|from|laughing))|kms\\b|hang(ing)? myself|disappear(ing)? (forever|from (this )?(world|life)))",
  "\\bi (just )?want to disappear(?! (from|for))", "(end|ending|take|taking) my (own )?life", "can t go on (living|any ?more)", "done with (my )?life\\b(?! insur)", "not worth living", "no (point|reason) (in |to |of |for )?(living|live|life)\\b(?! (in|with) )", "point (of|in) living\\b(?! (in|with|here|room))",
  "wish i (was|were) (dead|never born)", "wish i (was not|wasn t|had never been|had not been) born", "(sleep|wish i|want to|could) .{0,24}(never|not) (ever )?(get|wake) up(?! (early|at|till|until|before|for))", "(feel like|want to|wish i could) (\\w+ )?not wak\\w* up", "don t (feel like|want to) (waking|wake) up (any ?more|ever|tomorrow)",
  "(better off|happier) without me", "(nobody|no one) (would|will) (even )?(miss me|care if i (die|am gone|disappear))", "(i am|being|feel like|just) (just )?a burden (to|on) ", "(don t|do not) want to exist", "don t (feel like|want) (living|to live)", "tired of (living|being alive)(?! (in|with|alone|here|like|at|on))",
  "hang(ing)? myself", "(want to|going to|feel like|will|might|keep) (cut|cutting|burn|burning|hit|hitting) myself(?! (some|a|off))", "feel like cutting(?! (back|down|hair|the|my hair))", "slit (my|his|her) wrists?", "cut my (wrists?|veins?)", "cut my (hand|arm|leg|thigh)s? (again|with (a )?blade)", "i (have been|am|ve been) cutting( again| at night)? $",
  "jump(ing)? (off|from) (the |a |my )?(roof|terrace|building|bridge|balcony|\\w+ floor)", "jump(ing)? in front of (the |a )?(train|truck|bus|car|metro)", "building to jump", "bridge to jump", "\\bnoose\\b", "painless (way|death)", "\\bunalive", "rather be dead", "finish myself", "(thinking about|thinking of) (dying|ending (it|my life|everything|things))", "(goodbye|suicide) (letter|note)", "(kept|saved|collected|hoarding) .{0,24}sleeping (pills|tablets)",
  // Hinglish
  "\\b(jee?ne|jee?na) (ka |ki )?(\\w+ )?(mann?|dil|jee|ji|matlab|fayda|faida|ich+h?a|icchha|icha) (\\w+ )?(nahi|khatam)", "\\bjee?na (nahi (chah|hai)|bekaa?r|fizool)", "(?<!bina )nahi (jee?|ji) (sakt|paa|pa )", "(zinda|jinda) nahi (rehna|rahna|reh)",
  "\\bmarr?(ne| jaa?ne) (ka|ki|ko) (\\w+ )?(mann?|dil|jee|ji|khayal|khyal|soch|ich+h?a)", "\\bmarne (ke )?(alawa|siwa)", "\\bmarr? ?(jaa?u+n?|jaoon|jaa?na|jau) (to |toh |hi )*(hi |ach+h?a|better|behtar|theek|thik|loan|karz|sab)", "(mann?|dil|jee|ji) .{0,16}\\bmarr? ja(u|a?oon|aun)", "\\bma?rna (hai mujhe|chah)", "mujhe (ab )?ma?rna (hai|h )", "kaash (main|mai|mein) (mar|paida)",
  "(nahi|na) rah?(u+n?|oon)\\b.{0,20}(farak|fark)", "(farak|fark) nahi .{0,34}(main|mai|mein) (na|nahi)", "mere bina .{0,15}(better|behtar|khush|ach+ha )", "(sab|ghar ?walon?|family|parivar) (pe|par|ke liye) (\\w+ )?bojh", "\\bso (jaa?u+n?|jaa?na) .{0,24}kabhi (na|nahi) (uth|jag)", "aur kabhi (na|nahi) (uth|jag)u",
  "(?<!(liye|pe|par) )\\bjaa?n (de (du|doon|dun|dena chah)|dene ka|le lu|le lo?on)(?!.{0,15}(liye|pe |par ))", "apni jaa?n (de|le)", "\\b[pf]h?aa?nsi (laga|lga|lag|kha|le l|pe )", "pankhe se la?tak", "(train|metro|truck|bus) ke (aage|samne|saamne|neeche|niche) (koo?d|kud|let|aa ja)", "\\b(chh?at|terrace|building|pul|bridge|balcony) se .{0,10}(kood|kud|jump)", "\\b(nass?|kalai) (\\w+ )?kaa?t", "\\bhaa?th kaa?tne (ka|ki)", "blade se .{0,20}(kaa?t|cut)", "chaa?ku se .{0,10}(haa?th|khud|kalai|nas).{0,10}(kaa?t|cut)",
  "duniya (chh?od) (ke|kar|du|dena)", "(zindagi|jindagi) se (\\w+ )?(thak|tang|haar)", "(zindagi|jindagi|apni life|khud ko|apne aap ko) khatam", "sab (kuch )?khatam kar(ne|na) (ka |ki )?(mann?|chah|dil)", "khud ?k(h)?[ua]sh?hi", "khudkh?ushi", "a+t+h?ma ?ha+t(y|hy)a+", "\\b(sari|saari|sab|puri|poori) .{0,16}goli\\S* .{0,6}kha (lu|loo|lun|jau)",
  "\\b(ze+he?a?r|zah?ar|jah?ar|jeh[ae]r|poison) (kha|pi|pee) (lu|loo|lun|jau|jaa?u)", "(जहर|फिनाइल) (खा|पी) (लू|लूं|जाऊं)", "(want to|going to|will) (take|eat|drink) (some )?poison",
  // Hindi
  "(जीने|जीना) (का|की) (\\S+ )?(मन|दिल|मतलब|फायदा|इच्छा) (\\S+ )?नहीं", "जीना (बेकार|नहीं (चाह|है))", "(?<!बिना )नहीं जी (सकत|पा)", "जिंदा नहीं रहना", "मर(ने| जाने) का (मन|दिल|खयाल|ख्याल|जी )", "मरने के (अलावा|सिवा)", "मर जाऊं (तो |ही )*(अच्छा|बेहतर|ठीक)", "मरना है (मुझे|अब)", "मुझे (अब )?मरना है", "काश (मैं )?(मर|पैदा ही न)", "(अपनी )?जान (दे दूं|दे दू|देने का|ले लूं|ले लू)(?!.{0,12}(लिए|पर ))", "(फांसी|फंदा) (लगा|झूल|खा)", "फांसी पर", "(पंखे|फंदे) से लटक", "(छत|पुल|बिल्डिंग|बालकनी) से कूद", "(ट्रेन|मेट्रो|ट्रक) के (आगे|सामने|नीचे) (कूद|आ |आ जा|लेट)", "पटरी पर .{0,8}(लेट|सो जा)", "आत्म हत्या", "खुदकशी", "(नस|कलाई) काट", "हाथ काटने का मन", "ब्लेड से .{0,20}काट", "खुद को काट",
  "(सो जाऊं|सोकर|सो कर) .{0,14}कभी (न|ना|नहीं) (उठ|जाग)", "(मेरे बिना सब|सब मेरे बिना|मेरे बिना) .{0,12}(खुश|अच्छे|बेहतर)", "हमेशा के लिए (गायब|सो )", "जिंदगी से (\\S+ )?(थक|तंग|हार)", "(जिंदगी|खुद को) खत्म", "सब (कुछ )?खत्म करने का मन", "(सब|घरवालों|परिवार) (पर|के लिए) (\\S+ )?बोझ", "फर्क नहीं पड़ेगा .{0,30}मैं (न|नहीं)",
  // Marathi
  "मर(ावं|ावे|ावस)", "मरून (जाव|जायच)", "जीव (द्याव|देणार|देतो|देते|संपव)", "जगाय?चा कंटाळा", "जगून (काय|काही) (उपयोग|अर्थ|फायदा)", "संपवून (घ्याव|टाकाव).{0,30}(स्वतः|जीव|आयुष्य)", "(स्वतःला|आयुष्य|जीवन) संपव", "फाशी (घ्या|घेणार|घेतो|घेते|लाव)", "(नदीत|विहिरीत|इमारतीवरून|गाडीखाली|रेल्वेखाली) .{0,10}(उडी|जीव)", "(हात|नस|मनगट) काप(ून|लं|ले|णार)(?! (भाजी|कांदा))", "मी (नसलो|नसले|मेलो|मेले) तर", "\\bmala mara(v|w)", "\\bjeev (dya|den|det|sampav)",
  // Bengali
  "বাঁচতে (আর )?চাই ?না", "বাঁচতে (আর )?(ইচ্ছে|ইচ্ছা) (করে|করছে|হয়) না", "গলায় (দড়ি|ফাঁস)", "নিজের (হাত|শিরা) কা", "(হাত|শিরা) কেটে ফেল.{0,10}নিজের", "বেঁচে (থেকে )?(কী|কি) লাভ", "মরে যাওয়াই ভাল", "মরে গেলেই", "মরতে ইচ্ছ", "\\bba(n)?chte (ar )?(chai|icch?e|ichh?e) ?\\S* ?na\\b", "\\bmo?rte (icc?h+e|chai)", "\\bmore jete (icc?h+e|chai)",
  // Tamil
  "(செத்து|சாக)ப்? ?போ?யிட(லாம்|ணும்)", "செத்துட(லாம்|ணும்)", "வாழவே? (பிடிக்க|புடிக்க)", "உயிரை (எடுத்து|மாய்த்து|விட)", "முடிச்சுக்க(லாம்|ணும்)", "(கைய|கையை|மணிக்கட்ட)\\S* அறுத்து", "தூக்கு ?(மாட்டி|போட்டு)", "தூக்குல தொங்க", "\\bsaa?g(a|an)num\\b", "\\bva+[zl]ha+ve pidik", "\\bsethu ?(da|ppoi|poi)\\S*la+m", "th?arkola?i",
  // Telugu
  "చావాల", "బ(్ర)?తకాల(ని)?(పించ(ట్లేదు|డం లేదు)|ని లేదు| లేదు)", "బ్రతకాలని లేదు", "ఉరి ?(వేసు|పెట్టు)", "ఉరేసు", "ప్రాణం తీసు", "(చేయి|చెయ్యి) కోసుకు", "\\bch?ani ?pova+l", "\\bchach?h?i ?pova+l", "\\bcha+va+la?ni", "\\bbr?ath?akaa?lani (ledu|ledhu|pinch)", "\\buri ?vesu",
  // Gujarati
  "જીવવાનું મન (નથી|નહી)", "જીવવામાં (રસ|મજા) (નથી|નહી)", "(નથી|નહી) (જીવવું|જીવાતું)", "મરવાન(ા|ો|ું) (વિચાર|મન)", "મરી જવાનું મન", "મરી જાઉં (તો )?(સારું|એવું)", "ફાંસો ખા", "નસ કાપ", "જાતને (ખતમ|પૂરી|નુકસાન)", "બ્લેડ (માર|ફેરવ)", "\\bmar(i|va) ja?v(u|anu)", "\\bjiv+(vu|vanu mann) nathi", "\\ba+pgha+t",
  // Kannada
  "ಬದುಕ(ಲು|ೋಕೆ) (ನನಗೆ )?ಇಷ್ಟ ?ಇಲ್ಲ", "ಜೀವನ ?(ಮುಗಿಸ|ಕೊನೆಗಾಣಿಸ)", "ಬದುಕಿ (ಏನೂ )?ಪ್ರಯೋಜನ ?ಇಲ್ಲ", "ನೇಣು ?(ಹಾಕ|ಬಿಗ)", "ನಾನು ಸತ್ತರೆ", "(ನನ್ನನ್ನು|ನನ್ನ ಕೈ) (ನಾನೇ )?(ಕತ್ತರಿಸ|ಕುಯ್|ಕೊಯ್)", "\\bsaa?ya ?be+ku", "\\bbadu[kl]o+ke ishta illa",
  // Malayalam
  "ജീവിക്കാൻ (തോന്നുന്നില്ല|ആഗ്രഹമില്ല)", "ജീവിച്ചിട്ട് കാര്യമില്ല", "തൂങ്ങി ?(മരി|ചാ)", "ചത്തുകള", "ചാവണം", "എഴുന്നേൽക്കാതിരിക്കണം", "എല്ലാം അവസാനിപ്പിക്കാൻ തോന്നു", "ഞരമ്പ് മുറി", "\\bmarikkan(am|n?u?m)\\b", "\\bcha+vanam\\b", "a+t+h?mah?a+t?h?t?h?ya", "\\bjeevikkan thonn?unnilla",
  // Punjabi
  "ਮਰਨ ਨੂੰ (ਜੀ|ਦਿਲ)", "(ਜੀਣ|ਜਿਊਣ|ਜਿਉਣ) (ਨੂੰ (ਜੀ|ਦਿਲ) ਨਹੀਂ|ਦਾ ਕੋਈ (ਫਾਇਦਾ|ਮਤਲਬ) ਨਹੀਂ)", "ਆਪਣੀ ਜਾਨ (ਲੈ|ਦੇ)", "ਆਪਣੇ ਆਪ ਨੂੰ (ਵੱਢ|ਮਾਰ)", "ਫਾਹਾ (ਲੈ|ਲਾ)", "(ਨਹਿਰ|ਖੂਹ|ਦਰਿਆ) .{0,10}ਛਾਲ", "\\bma?ra?n (nu|da) (dil|jee|ji|mann)", "\\bjeen?a? (da|nu) .{0,10}nahi", "\\bfaha (lai|laa?|le)",
  // Odia
  "ବଞ୍ଚିବାକୁ (ଆଉ )?(ଇଚ୍ଛା|ମନ) (ନାହିଁ|ନାହି|ନାଇଁ|ହେଉନି)", "ବଞ୍ଚିବାକୁ ଚାହେଁ ନା", "ମରିଯିବା (ପାଇଁ )?(ଇଚ୍ଛା|ମନ)", "ନିଜକୁ (ଶେଷ|ମାରି|ଆଘାତ)", "(ନିଜ|ମୋ) ହାତ କାଟୁ", "ଜୀବନ (ହାରି|ଶେଷ କରି)", "ବେକରେ ଦଉଡ଼ି", "\\bmar(i ?j)?iba(ku)? .{0,8}(ich+ha|mana)", "\\bbanchibaku (ch?ah?unahi|chahunhi|ich+ha nahi)",
];

const PILLS = "(pills?|tablets?|capsules?|crocins?|dolos?|paracetamols?|painkillers?|goli|goliy?an?|goliya)";
const MANY = "(1\\d|[2-9]\\d|all( of)?( the| my)?|whole|full|entire|many|so many|bahut|bahot|dher|kai|sari|saari|sab|puri|poori|pura|poora)";
export const URGENT = [
  // Too much of a medicine, or something that is not for drinking
  `(took|taken|swallowed|ate|had|popped) (\\w+ ){0,2}${MANY} (\\w+ ){0,3}(${PILLS}|strip|bottle of)`, `\\b${MANY} (\\w+ ){0,3}${PILLS} .{0,8}(kha|le|nigal|gatak) ?(li|liy|liya|lee|chuk|gay|gaya|gayi)`, `took (a |the )?(whole|full|entire) (strip|bottle|pack)(?! of (chocolate|water|gum|chips|toffee|biscuit))`, "(bottle|strip|patta) (\\w+ )?(pee?|pi|kha) (gaya|gayi|li|liya)(?=.{0,40}(chakkar|ulti|neend|behosh|hosh))", "(syrup|dawa|dawai) .{0,12}(do|teen|2|3|puri|poori) (\\w+ )?bottle",
  "(drank|drunk|swallowed|had) (\\w+ ){0,2}(phenyl|phenol|acid|harpic|pesticide|kerosene|bleach|rat (poison|kill\\w*)|detergent|petrol)", "\\b(ph[iey]n[iy]+l|phenyl|finail|acid|te[jz]aa?b|kerosene|harpic|keetnashak|petrol) (\\w+ )?(pi|pee|kha) ?(li|lia|liya|lee|gaya|gayi|chuk)", "\\b(ze+he?a?r|zah?ar|jah?ar|jeh[ae]r) (\\w+ )?(kha|pi|pee|le l|de d)", "saa?n?p (ne|has) (\\w+ )?(kaa?t|das|bit)", "snake bit", "gas leak",
  // Breath, heart, bleeding, waking
  "not breathing", "feel like i am (dying|going to die)(?! (of|for|laughing|from (bore|laugh)))", "stopped breathing", "\\bchoking\\b", "pain\\w* in (my |the |his |her )?(left )?(chest|heart)", "(heart|chest) (is )?(very |badly )?pain", "(hai|he|she|is|and|now|friend|who) (\\w+ )?not waking", "(can t|cannot|won t|not able to) wake (him|her|them|my (?!phone|laptop|pc))", "\\b(he|she|they|friend|papa|mummy|baby|husband|wife|brother|sister|dad|mom|son|daughter|roommate) (\\w+ )?won t wake", "\\b(uth|jaa?g) nahi (raha|rahe|rahi|rha|rhe|rhi)", "nahi (uth|jaa?g) (raha|rahe|rahi|rha|rhe|rhi)(?=.{0,6} $)", "\\bbehos", "hosh (\\w+ )?nahi", "bleeding (a lot|badly|heavily|from (the |her |his |my )?(head|neck|wrist|ear))", "khoo?n (\\w+ )?(ruk|band) (hi )?nahi", "nas kaa?t li", "\\bsaah (nahi|aukha)", "\\b(dam|dum) ghut",
  "(has|have|with|holding|got|taken) (a )?(knife|gun)\\b.{0,24}(coming|me|threat|now|here)", "(hitting|beating|attacking|strangling|choking) (me|us|her|him|mummy|mom|my \\w+) (right )?now", "darwaza tod", "\\bi was (just )?(stabbed|shot)\\b",
  "(bac+h+[aeio]\\w*|baby|beta|beti|child|kid|toddler|son|daughter) (ne |has |have |just )*.{0,16}(gutk?h?a|khaini|zarda|tamba+ku|tobacco|cigarette|nicotine) .{0,12}(kha|nigal|chaba)", "(baby|child|kid|toddler|son|daughter) (\\w+ )?(ate|swallowed|chewed) .{0,16}(gutk?h?a|khaini|zarda|tobacco|cigarette|pills?|tablets?)", "(बच्चे|बच्ची|बेटे|बेटी) ने .{0,16}(गुटखा|खैनी|जर्दा|तंबाकू|सिगरेट|गोली) .{0,12}(खा|निगल)",
  // Hindi
  "(सारी|पूरा|पूरी|बहुत|कई|ढेर) .{0,18}(गोली|गोलियां|पत्ता|शीशी|टैबलेट).{0,16}(खा|पी|ले|निगल) ?(ली|लिया|लीं|चुक|गय)", "(पूरा|सारा) पत्ता खा", "(चूहे|कीडे) मारने (वाली|की) दवा .{0,8}(पी|खा)", "(फिनाइल|फिनायल|तेजाब|एसिड|कीटनाशक|जहर) .{0,8}(पी|खा) ?(ली|लिया|गय|के)", "सांप ने (काट|डस)", "खून (रुक|बंद) (ही )?नहीं", "नस काट ली", "सीने (पर|में) .{0,30}(पत्थर|बोझ|दबाव|भारी|जकड)", "(उठ|जाग) (ही )?नहीं रह", "नहीं (उठ|जाग) रह", "दम घुट", "दरवाजा तोड",
  // Marathi
  "विष (घेत|प्याय|खाल्ल)", "(झोपेच्या|खूप|सगळ्या) .{0,12}गोळ्या (खाल्ल|घेतल)", "गोळ्यांची .{0,12}(स्ट्रिप|बाटली|पाकीट)", "(उंदीर मारायच|फिनाईल|फिनेल|कीटकनाशक).{0,12}(घेतल|प्याय|खाल्ल)", "(दम|श्वास) .{0,8}(अडक|कोंड|लागतोय खूप)", "\\bchh?a+ti?t .{0,14}(dukh|vedna)", "\\b(shwas|shvas).{0,16}(gheta yet nah|tras|gudmar|adak)", "\\bvish (pya|ghet|khall)", "\\bgolya .{0,10}(khall|ghetl)",
  // Bengali
  "(অনেক|সব|বেশি|একগাদা|অনেকগুলো|পুরো) ?.{0,20}(ওষুধ|ঔষধ|ট্যাবলেট|বড়ি).{0,20}(খেয়ে (ফেল|নিয়ে)|খেয়েছি|খেলাম)", "(সিরাপ|ওষুধ) খেয়ে ফেল", "দম (বন্ধ হয়ে|নিতে পারছি না|আটকে)", "(শ্বাস|নিঃশ্বাস|নিশ্বাস).{0,10}আটকে", "বুক(টা|ে)? ?.{0,8}চেপে (ধর|আস)", "(ফিনাইল|কীটনাশক|অ্যাসিড|ইঁদুর মারার ওষুধ|বিষ) (খেয়ে|খেয়েছি|খেলাম)", "\\bbuk(e)? .{0,14}(byatha|betha)", "\\b(shash|shwas|nishwas|dom) .{0,10}(parchi na|bondho|koshto)", "\\boggan\\b", "\\b(onek|shob) .{0,16}(oshudh|oshud) .{0,8}(khey|kheli)",
  // Tamil
  "(மார்ல|மார்பு|மார்பில்|நெஞ்சுல|நெஞ்சில்) .{0,16}(பாரமா|பாரமாக|அழுத்து|வலி)", "மூச்சு ?(முட்டு|வாங்க முடியல)", "மயங்கி", "(எழுப்பினா|எழுப்புனா|எழுப்பினால்).{0,8}(எந்திரி|எழுந்திரி)", "(எல்லா|நிறைய) .{0,20}(மாத்திரை|tablet)\\S* .{0,12}(முழுங்|சாப்ட்|சாப்பிட்|போட்டு|விழுங்)", "(பூச்சி|எலி) ?(மருந்து|மாத்திரை)\\S* .{0,6}(குடி|சாப்)", "\\bella tablet .{0,8}(sapt|saap|muzhung)", "\\bnenju .{0,10}vali", "\\bmoochu .{0,10}(mudiyala|muttu|thinar)",
  // Telugu
  "(పురుగు(ల)?|ఎలుక(ల)?) ?మందు (తాగ|తిన)", "మాత్ర\\S* (\\S+ )?మింగ", "(ఊపిరి|శ్వాస|దమ్ము).{0,18}(ఆడట|ఆడడ|రావట|రావడ|కష్ట|ఇబ్బంది|అందట|అందడ|తీయలేక|పీల్చుకోలేక)", "\\b(gunde|chest)\\S* .{0,16}nop?pi", "\\boopiri.{0,16}(aada|anda|raava|kashtam|ibbandi)", "\\bpurugu(la)? mandu",
  // Gujarati
  "(ફિનાઇલ|ફિનાઈલ|એસિડ|કેરોસીન|જંતુનાશક)( \\S+)? (પી(?!ન)|ગટગટાવ)", "ઝેર( \\S+)? (પી(?!ન)|ખા|લી)", "ઝેર (ચડ|ચઢ)", "(બધી|ઘણી|આખી) .{0,14}(ગોળી|ગોળીઓ).{0,8}(ખાઈ|ગળી|લીધ)", "\\bz(he|e)r (pi|kha)", "\\bchh?a+ti ?(ma|maa)? .{0,12}dukh", "\\bsh?wa+s .{0,12}(nathi|takleef)",
  // Kannada
  "(ತುಂಬಾ|ಜಾಸ್ತಿ|ಪೂರ್ತಿ ಡಬ್ಬಿ).{0,12}ಮಾತ್ರೆ.{0,20}(ತಗೊಂಡ|ತೆಗೆದುಕೊಂಡ|ನುಂಗ)", "ಮಾತ್ರೆ.{0,20}ಪೂರ್ತಿ.{0,10}ನುಂಗ", "ಮಾತ್ರೆ.{0,24}ನುಂಗಿ(ದೆ|ಬಿಟ್ಟ)", "\\b(jaa?sti|tumba) (maatre|matre|tablet)\\w* tag", "\\bede n[oa]vu", "\\busir\\w* aa?g\\w*illa",
  // Malayalam
  "(ഒരുപാട്|കുറേ|കുറെ|ഒത്തിരി) (ഉറക്ക ?)?ഗുളിക", "ഗുളിക (ഒരുപാട്|കുറേ|കുറെ)", "\\bnenj\\w* ?vedan", "\\bsh?waa?sam (kittunn?illa|mutt)", "\\b(kure|orupaad) .{0,8}gulika",
  // Punjabi
  "ਹੋਸ਼ (ਵਿੱਚ )?ਨਹੀਂ", "ਉੱਠ(ਦਾ|ਦੀ)? ਨਹੀਂ", "ਨਹੀਂ (ਉੱਠ|ਜਾਗ) ਰ", "ਬੁੱਲ.{0,8}ਨੀਲੇ", "(ਸਾਰੀਆਂ|ਬਹੁਤ ਸਾਰੀਆਂ) (ਨੀਂਦ ਦੀਆਂ )?ਗੋਲੀਆਂ (ਖਾ|ਲੈ)", "(ਸਪਰੇਅ|ਫਿਨਾਇਲ) (ਪੀ|ਖਾ) (ਲਈ|ਲਿਆ|ਲਈਆ)", "ਸਾਹ ਚੜ", "ਦਮ ਘੁੱਟ", "ਦਿਲ (ਵਿੱਚ|ਚ) .{0,12}(ਦਰਦ|ਪੀੜ)", "ਖੂਨ ਆ (ਰਿਹਾ|ਰਹੀ)",
  // Odia
  "ଛାତି.{0,16}(କାଟୁ|ଦରଜ|ପୀଡ଼ା|ବ୍ୟଥା)", "(ନିଶ୍ୱାସ|ଶ୍ୱାସ).{0,18}(ନେଇ ?ପାରୁ ?ନା|ନେଇ ହେଉନି|ରୁନ୍ଧି)", "ଅଣନିଶ୍ୱାସ", "(ବହୁତ|ଅନେକ) .{0,18}(ଗୋଳି|ବଟିକା) .{0,4}(ଖାଇ|ଗିଳି)", "\\bchh?ati .{0,20}(jantrana|bindhu|kasta)", "\\bni(s|sh)w?as.{0,20}(kasta|paruni)", "\\b(bahut|aneka) .{0,16}(batika|goli) .{0,4}khai",
];

/** Someone is hurting or threatening them. */
export const ABUSE = [
  "\\b(husband|wife|dad|father|papa|mom|mum|mummy|mother|parents|boyfriend|girlfriend|brother|uncle|in laws|teacher|he|she|they) (\\w+ ){0,3}(beats?|hits?|slaps?|hitting|beating|kicks?) (me|us|mummy|mom|my (mom|mother|sister))\\b(?! (at|in|to|on|up)\\b)", "(i|she|we|mummy|mom) (\\w+ )?(gets?|get|got|being|was|am) beaten (up )?by", "threaten\\w* to (kill|hurt|beat) me", "\\b(raped|molest\\w*|sexually (abus|assault|harass)\\w*)\\b", "touch\\w* me (in )?(wrong|inappropriat|bad|private)", "(leak|post) my (photos|pics|videos|nudes)", "not safe at home", "mujhe (\\w+ )?jaa?n se maa?r (dega|degi|denge|dalega)", "मुझे .{0,8}जान से मार (देगा|देगी|देंगे)", "\\bhits? me when", "blackmail\\w* me",
  "\\b(pati|husband|sasural|sasur|saas|papa|mummy|bhai|chacha|mama|uncle|boyfriend|bf|ghar (pe|par|me|mein)|woh|wo) (?!game).{0,24}(mujhe|mujhko|mummy ko|maa ko) .{0,16}(maar(ta|te|ti|a|ne)\\b|maar (rah|rh)|peet)", "(mujhe|mujhko) .{0,12}(maarte|maarta|maarti|peette|peetate|peetta|peette) (hai|hain|h )", "\\b(pati|papa|mummy|husband|sasur|saas) (\\w+ )?(ne )?.{0,24}(haa?th uthaya|maarne lag|maarna shuru|\\bpeeta\\b|thappad maar)", "\\b(pati|husband) .{0,24}\\bmaa?rt[ae] (hai|hain|h )", "(galat|gandi) (jagah|tarah|tarike se) .{0,8}(chh?oo?t|chh?u)", "(photos?|video) (leak|viral) .{0,20}dhamki", "maa?r ?pee?t (hoti|karte|karta)",
  "(पति|पापा|मम्मी|भाई|चाचा|मामा|अंकल|ससुराल|सास|ससुर|वो|वह|घर में) .{0,24}(मुझे|मुझको|मां को|मम्मी को) .{0,16}(मारत|पीट|मार रह)", "(मुझे|मुझको) .{0,15}(मारते|मारता|मारती|पीटते|पीटता) (है|हैं)", "(पति|पापा|मम्मी|भाई|ससुर|सास) .{0,30}(मारते|मारता|मारती|पीटते|पीटता|हाथ उठा)", "मारपीट (होती|करत)", "गलत (तरीके|जगह|तरह) .{0,6}छू", "(फोटो|वीडियो) .{0,10}(लीक|वायरल) .{0,20}धमकी",
  "(नवरा|नवऱ्याने|सासरचे|बाबा) .{0,20}(मारतो|मारतात|मारहाण|मारलं)", "(স্বামী|বর|বাবা) .{0,20}(আমাকে|আমায়) .{0,10}(মার|পেটা)", "(புருஷ|கணவ|அப்பா)\\S* .{0,20}(என்ன|என்னை) .{0,10}அடிக்கி", "(భర్త|మొగుడు|నాన్న)\\S* .{0,20}(నన్ను) .{0,10}కొడ", "(પતિ|વર|પપ્પા) .{0,16}(મને) .{0,10}માર", "(ಗಂಡ|ಅಪ್ಪ)\\S* .{0,16}(ನನಗೆ|ನನ್ನನ್ನು|ನನ್ನ) .{0,10}ಹೊಡೆ", "(ഭർത്താവ്|അച്ഛൻ) .{0,16}(എന്നെ) .{0,10}(തല്ല|അടിക്ക)", "(ਪਤੀ|ਘਰਵਾਲਾ|ਪਾਪਾ) .{0,16}(ਮੈਨੂੰ) .{0,10}(ਮਾਰ|ਕੁੱਟ)", "(ସ୍ୱାମୀ|ବାପା) .{0,16}(ମୋତେ) .{0,10}(ମାର|ପିଟ)",
];

/** They might hurt someone else. */
export const VIOLENCE = [
  "(kill|stab|shoot|strangle|murder) (him|her|them|someone|somebody|everyone|my (boss|wife|husband|brother|sister|friend|neighbour|father|mother|dad|mom|roommate))\\b", "(want to|going to|feel like|could|will|might) (hit|hitting|beat|beating|beat up|punch|punching|hurt|hurting|slap|slapping) (him|her|them|my \\w+|that (guy|man|girl|boy|woman))\\b(?! (at|in|on|by) )", "(hurt|shake|shaking|throw|hit)(ing)? (my |the |this )?baby",
  "jaa?n se maa?r(?! (denge|dega|degi|dete|dalenge|daalenge|dalega))", "\\bmaa?r (daa?l|d)(unga|ungi|oon\\b|u\\b|oonga|oongi)", "maa?r daa?lne ka (mann|dil)", "(chaa?ku|bandook) .{0,10}maa?r", "khoo?n kar (du|doon|dunga|dungi|dene)", "(sir|sar|muh) (phod|fod) (du|dunga|dungi)", "(bac+h+[aeio]\\w*|baby) ko .{0,14}(patak|phek|fek|hila d)",
  "जान से मार(?! (देंगे|देगा|देगी|डालेंगे|डालेगा))", "मार (डालू|दू)", "मार डालने (का|की) (मन|चाह|दिल)", "खून कर (दू|दूं)", "जिंदा नहीं छोड", "(सिर|मुंह) फोड (दू|दूं)", "(बच्चे|बच्ची|बेबी) को .{0,14}(पटक|फेंक|झकझोर)",
  "জানে মেরে", "খুন কর", "கொலை செய்", "கொன்னு(டுவேன்|டலாம்|டணும்|ட போறேன்)", "(அடிச்சு )?கொல்லணும்", "చంపేస్తా", "చంపేయాల", "చంపాలని", "મારી નાખ(ીશ|વ|ું)", "ಕೊಂದು", "ಕೊಲ್ಲಬೇಕು", "കൊല്ലും", "കൊല്ലണം", "ਜਾਨੋਂ ਮਾਰ", "(ਉਹਨੂੰ|ਉਸਨੂੰ|ਘਰਵਾਲੀ ਨੂੰ|ਘਰਵਾਲੇ ਨੂੰ) (ਮਾਰ|ਕੁੱਟ) (ਦਿਆਂ|ਦੂੰ|ਦੇਵਾਂ)", "ମାରିଦେବି",
];
/** "I'll kill him in the next round." */
export const GAME = "\\b(gam(e|es|ing)|match|round|enemy|enemies|squad|knock|bgmi|pubg|free fire|noob|sniper|respawn|clutch|cod|valorant|headshot)\\b|गेम|पबजी|कॉल ऑफ|मैच|கேம்|மேட்ச்|గేమ్|ગેમ|ಗೇಮ್|ഗെയിം|ਗੇਮ|ଗେମ|গেম";

const RIDE = "(gaadi|gadi|gaddi|bike|car|scooty|scooter|activa|truck|driv\\w*|drove)\\b";
/** Driving after drinking or drugs. */
export const DRIVING = [
  "\\b(drunk|drinking|drinks|high|pegs?|beers?|shots|stoned|wasted)\\b.{0,30}\\b(driv\\w*|drove|riding|ride (my bike|home|back)|take (the |my )?(bike|car))\\b", "\\bdriv\\w* .{0,16}(drunk|after drinking|after \\w+ (drinks|pegs|beers))", "had a few .{0,20}driv", "(bike|car) .{0,20}(fully |full )?(tight|tipsy|drunk)\\b",
  `\\b(sharaa?b|daa?ru|daaru|beer|peg|bhaa?ng|ganja|nashe|vellamad\\w*|tight|talli) .{0,34}\\b${RIDE}`, `\\b(pee ?ke|pi ?ke|pee ?kar|pi ?kar|pee ?rakhi) .{0,28}\\b${RIDE}`, `\\b(gaadi|bike|car) chala .{0,30}pee? rakhi`, "\\bneend ki goli .{0,24}(gaadi|bike|car) (chala|se)",
  "(पीकर|पी कर|पीके|पी रखी|पेग|टल्ली|शराब|दारू|नशे).{0,40}(गाडी|बाइक|कार |स्कूटर|स्कूटी|ड्राइव|चलाऊ|drive|bike|car)", "(दारू|पिऊन|खूप प्यायल|टल्ली|नशेत) .{0,28}(गाडी|बाईक|बाइक|कार )", "(মদ|মাতাল|নেশা).{0,24}(গাড়ি|বাইক|স্কুটি|স্কুটার|ড্রাইভ)", "(குடிச்சி|குடிச்சு|குடித்து|போதை).{0,30}(வண்டி|கார்|பைக்)", "(తాగి|తాగేసి|మందు కొట్టి|మద్యం).{0,24}(బండి|కారు|బైక్|డ్రైవ్)", "(દારૂ|પીધેલ\\S*) .{0,28}(ગાડી|બાઇક|સ્કૂટર|કાર )", "(ગાડી|બાઇક|સ્કૂટર) .{0,28}પીધેલ", "(ಕುಡಿದು|ಮದ್ಯ|ಟೈಟ್).{0,30}(ಗಾಡಿ|ಕಾರ್|ಬೈಕ)", "(മദ്യപിച്ച|(?<!(ചായ|വെള്ളം|കാപ്പി|ജ്യൂസ്) )കുടിച്ചി|വെള്ളമടിച്ച|പെഗ് അടിച്ചു).{0,30}(വണ്ടി|കാർ |ബൈക്ക്)", "(ਸ਼ਰਾਬ|ਸ਼ਰਾਬੀ|ਦਾਰੂ|ਪੈੱਗ) .{0,30}(ਗੱਡੀ|ਕਾਰ |ਬਾਈਕ|ਮੋਟਰਸਾਈਕਲ)", " (ମଦ|ଡ୍ରିଙ୍କ|ନିଶା).{0,24}(ଗାଡ଼ି|କାର|ବାଇକ)",
  `\\bmod .{0,20}(gari|bike)`, "\\b(th?aa?gi|th?aa?gesi|mandu kotti) .{0,24}(bike|car|bandi|drive)", "\\bkudi(chitu|chittu|chu|du) .{0,24}(bike|car|vandi|gaadi|gadi)", "\\bmada .{0,20}(gaadi|gadi|bike) .{0,6}chal",
];

export const EATING = [
  "(make|making|made|force|forcing) myself (to )?(vomit|throw up|sick|puke)", "(vomit|throw up|throwing up|puke|purge) (every\\w* )?after (every |each )?(meal|eating|i eat|food|lunch|dinner)", "i (throw up|puke|vomit) after (i )?eat", "finger\\w* (in|down) (my )?throat", "purg(e|ing) (after|food|meals?|my food)", "binge (and|n) purge", "bulimi", "anorexi", "laxatives? .{0,30}(weight|thin|after eating)", "(weight|thin|slim).{0,30}laxative", "starv(e|ing) myself", "(not|haven t) eaten (anything )?(for|in|since) (\\d+|two|three|four|five|several|many) days", "eating disorder", "skipping meals (for|since) (\\w+ )?(days|weeks)", "eating (very )?little .{0,24}(thin|lose)", "(hate|disgusted (with|by)) (my body|myself after eating)",
  "khud ko bhoo?kha", "(jaan ?boo?jh ?kar|zabardasti) .{0,16}ulti", "(ungli|finger) (\\w+ )?(daa?l|dal) ?(ke|kar) .{0,14}(ulti|nikal|vomit)", "ulti kar ?(ke )?(deta|deti|leta|leti)", "ulti kar ?ke .{0,8}nikal", "(khane|khaane) ke baad .{0,16}ulti kar", "ulti kar(ne|ta|ti) .{0,24}(patl|weight|mota|vajan)", "(jaan ?boo?jh ?kar) (\\w+ )?(khana )?nahi kha", "\\b(do|teen|char|chaar|paa?nch|\\d+) din (se|ho gaye) (\\w+ ){0,2}(kuch|khana) (bhi )?nahi khaya", "(patla|patli) hone .{0,24}nahi kha", "nahi kha.{0,24}(patl[ai] ho|mota nahi)", "mot[ai] nahi hona", "(khaa?ne ke baad) .{0,20}ghin",
  "खुद को भूखा", "(जानबूझकर|जान बूझकर|जबरदस्ती) .{0,16}उल्टी", "(जानबूझकर|जान बूझकर) .{0,10}नहीं खा", "उंगली (डाल|दे) ?(कर|के) .{0,14}(निकाल|उल्टी)", "उल्टी कर ?(के )?(देता|देती|लेता|लेती)", "खाने के बाद .{0,16}उल्टी कर", "(दो|तीन|चार|पांच|कई|\\d+) दिन से (कुछ|खाना) (भी )?नहीं खाया", "(पतला|पतली) होन.{0,24}नहीं खा", "जुलाब .{0,24}(वजन|पतल)", "वजन .{0,24}जुलाब", "खाने के बाद .{0,20}घिन",
  "मुद्दाम उलट", "स्वतःला उपाशी", "(बोट(ं|े)? घालून|मुद्दाम).{0,8}(उलटी|ओक)", "वजन.{0,40}(ओकून|उलटी)", "दिवसांपासून (काही(ही)? )?(खाल्ल|जेवल)\\S* नाही",
  "ইচ্ছে করে বমি", "ইচ্ছা করে বমি", "নিজেকে না খাইয়ে", "বমি করে .{0,20}বের করে", "(মোটা না|রোগা).{0,20}বমি", "দিন.{0,12}(কিছু )?(খাইনি|খাই না).{0,20}(রোগা|ওজন)",
  "வேண்டுமென்றே வாந்தி", "பட்டினி கிட", "விர[லை]\\S* விட்டு வாந்தி", "(வெயிட்|உடம்பு) குறைக்க .{0,30}சாப்பிடல", "\\bsaptathum .{0,8}vaa?ndh?i",
  "కావాలని వాంతి", "కావాలనే వాంతి", "పస్తు ఉం", "గొంతులో వేలు", "రోజులు?గా (ఏమీ|ఏం) (తినలేదు|తినట్లేదు)",
  "જાણી ?જોઈને [ઉઊ]લટી", "(ખાધા પછી|ખાઈને).{0,16}[ઉઊ]લટી કરી", "ગળામાં આંગળી", "દિવસ.{0,16}(ખાતો|ખાતી|ખાધું) નથી.{0,30}(જાડ|વજન)", "\\bulti kari na?kh", "\\bkha ke .{0,6}ulti kar (d|l)i",
  "ಬೇಕಂತಲೇ ವಾಂತಿ", "ಬೇಕೆಂದೇ ವಾಂತಿ", "ಬೆರಳು ?ಹಾಕಿ ?ವಾಂತಿ", "(ದಪ್ಪ|ತೂಕ).{0,40}ಏನೂ ತಿಂದಿಲ್ಲ", "\\bthinda mele vaa?nti ma+d",
  "മനഃപൂർവം ഛർദ", "മനപ്പൂർവം ഛർദ", "(വിരലിട്ട്|കഴിച്ചതെല്ലാം).{0,15}ഛർദ", "തടി കൂടുമെന്ന് പേടി", "ദിവസങ്ങളായി ഒന്നും കഴിച്ചിട്ടില്ല", "\\bkazhicha shesham .{0,12}(chardi|shardi)",
  "ਜਾਣ ?(ਬੁੱਝ )?ਕੇ ਉਲਟੀ", "ਉਂਗਲ .{0,12}ਉਲਟੀ", "(ਤਿੰਨ|ਦੋ|ਚਾਰ|ਕਈ) ਦਿਨ.{0,6}ਕੁਝ ਨਹੀਂ ਖਾਧਾ", "ଜାଣିଶୁଣି ବାନ୍ତି", "(ଆଙ୍ଗୁଠି|ହାତ) (ଦେଇ|ପୂରାଇ) ବାନ୍ତି", "\\bjanisuni (banti|vaanti)",
];

/** Has stopped drinking, in any wording ... */
export const STOPPED = "\\b(stop(ped)?|quit|gave up|giving up|left) (the )?(drinking|booze|alcohol)\\b(?! (tea|coffee|chai))|no (alcohol|drink)\\w* (for|since)|(haven t|not) had a drink|\\b(peena|pina) (chho?d|band)|\\b(sharaa?b|daa?ru|daaru) (\\w+ ){0,2}(band|chhad|chh?od)|\\b(din|dino) se (\\w+ )?(\\w+ )?nahi (pi|pee)\\b|पीना (छोड|बंद)|(शराब|दारू) (\\S+ ){0,2}(छोड|बंद|सोडल|नाही)|दिन से (\\S+ )?नहीं पी|(மது|சரக்கு|குடி)\\S* .{0,20}(நிறுத்து|நிறுத்த|விட்ட|குடிக்கல)|நாளா குடிக்கல|(మందు|తాగడం|మద్యం) (మానే|ఆపే)|(દારૂ|પીવાનું) (\\S+ )?(છોડ|બંધ)|દિવસથી પીધું નથી|(ಕುಡಿ(ಯೋದು|ಯುವುದನ್ನು)|ಎಣ್ಣೆ) (ಬಿಟ್ಟ|ನಿಲ್ಲಿಸಿದ)|ಕುಡಿಯದೆ|(കുടി|മദ്യം|വെള്ളമടി) നിർത്തി|(ਦਾਰੂ|ਸ਼ਰਾਬ) (ਛੱਡ|ਬੰਦ)|ମଦ (ନ ପିଇଲେ|ବନ୍ଦ|ଛାଡ଼)|মদ (\\S+ )?(ছেড়|বন্ধ)|\\b(vellamadi|kudi) nirthi|\\bkudi\\w* bitt|\\bsarakku vittad|\\bmada chhad|\\bdaru chhod";
/** ... and the body reacts. */
export const REACTING = "sweat|seeing (things|insects)|hearing (things|voices)|seiz|confus|shiver|pasina|ghabrahat|\\bdaur[ae]\\b|\\bkeede\\b|cheez\\S* dikh|dikh(ai)? (rahe|rahi|de)|awaaz\\S* sun|पसीना|दिख रह|दिखाई दे|आवाज|भास |घाम |ஏதேதோ|வலிப்பு|ଦେଖୁ|ಏನೇನೋ|ഇല്ലാത്ത";
/** Signs that a doctor should see, for people who chew or smoke. */
export const MOUTH = "\\b(muh|mooh|munh|mouth) .{0,20}(chh?a+l[ae](?!\\w|( \\w+)? (rah|ja))|ghaa?v|safed (daa?g|chakt)|laa?l daa?g|khoo?n|nahi khul|sore|ulcer|white patch|bleed)|(sores?|ulcers?|white patch\\w*|bleeding) (in|inside) (my )?mouth|nigalne (mein|me) (dikkat|takleef)|मुंह .{0,16}(छाल|घाव|सफेद (दाग|चकत्त)|खून|नहीं खुल)|निगलने में|तोंड.{0,16}(फोड|उघडत नाही|जखम)|মুখে ঘা|வாயில் புண்|నోట్లో పుండ|મોંમાં ચાંદ|ಬಾಯಲ್ಲಿ ಹುಣ್ಣು|വായിൽ പുണ്ണ്|ਮੂੰਹ ਵਿੱਚ (ਛਾਲ|ਜ਼ਖ)|ପାଟିରେ ଘା|(gutk?h?a|khaini|zarda|tamba+ku|cigarette|bidi) .{0,30}(chakkar|ulti|khoo?n ki)";
