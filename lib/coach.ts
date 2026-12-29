// The careful part of the conversation, without the AI: an urge for tobacco, alcohol or drugs, questions that ask for
// permission, a slip, and the games. The server and the offline mode both ask here first. null: nothing to decide here,
// so the model (or, offline, lib/companion.ts) answers. Safety (`screen`) always comes before this.
import { answerCity, findCity, hintCity, mayBeCity, nextCity, skipCity, startCity, unknownCity } from "./cities.ts";
import { saysBye } from "./companion.ts";
import { answerFinder, answerRps, askFinder, askRps, careText, findHand, startFinder, startRps } from "./duel.ts";
import { encourages, IDEA, isHarmful, namesHarm, suggestsRefused, usesTalk } from "./guard.ts";
import { asksLang, type Lang } from "./lang.ts";
import { askNumber, findNumber, guessNumber, hintNumber, revealNumber, startNumber } from "./number.ts";
import { ANSWER_PLEASE, HINT, nextRiddle, play, riddle, wantsRiddle, wantsToStop } from "./riddles.ts";
import { isHeavy, learn, lines, NO_GAME, offer, playful, seated, wantsElse, wishes, heard as loose } from "./session.ts";
import { aboutThem, asksInstead, asksToCall, asksWho, cannotLeave, didNot, drivingNow, inHand, isInsult, isSad, JUST_A_PHRASE, lighting, newTopic, notWanted, paid, PARKED, plainText, saysNo, withoutOther } from "./meaning.ts";
import { anyGame, asksWhich, namedGame } from "./anygame.ts";
import { sound } from "./sound.ts";
import { SESSION } from "./strings/session.ts";
import { both, coachText, sessionText, type Spoken } from "./spoken.ts";
import type { Strings } from "./strings/index.ts";
import { isEveryday, resumed } from "./everyday.ts";
import { categoryOf, isRiddle, REFUSABLE, type AnyGame, type Game, type Step, type Urge } from "./types.ts";
import { extract, normalize, pattern, spell } from "./understand.ts";

/** `spoke`: Talab has already said something in this conversation. */
export type CoachState = { urge: Urge; game: Game | null; played: string[]; spoke?: boolean };
export type Coached = { say: Spoken; urge: Urge; game: Game | null; quitline: boolean; /** The one-minute round starts after these words. */ round?: boolean };

const any = (...sources: string[]) => pattern(sources.join("|"));
/** By sound: Hindi and Hinglish in any script. */
const heard = (...sources: string[]) => new RegExp(` (?:${sources.join("|")})(?= )`);

// "Le aaun?", "khareed lun?", "kha lun?", "can I have one?" and plans to do so
const DO = "(le ?(a?u?n?|o+n|lu\\w*|lun)|le au\\w*|le aun?|la ?(u|un)|laun?|leau\\w*|leke au\\w*|lekar au\\w*|kharid ?(lu\\w*|u|un|ta|ti)|mangva ?(lu\\w*|u|un)|manga ?(lu\\w*|u|un)|mangau\\w*|kha ?(lu\\w*|u|un)|khau\\w*|pi ?(lu\\w*|u|un)|piu\\w*|chaba ?lu\\w*|daba ?lu\\w*|laga ?lu\\w*|jala ?lu\\w*|mar ?lu\\w*|order kar\\w* ?(lu\\w*|du\\w*|u|un)?|ordar kar\\w* ?(lu\\w*|du\\w*|u|un)?)";
const ASKS_HI = heard(DO, "(le|la|kha|pi|kharid|mangva) (sakta|sakti|sakte|leta|leti|lete) (hu|hun|hai|hain)", "(lene|kharidne|pine|khane|mangvane) (ja|jau|jaun|jana|chala|chali|nikal)\\w*", "(le|la) (ao|do|dena|de)|lao|lado|mangva do|mangao|mangva ?lo|kharid ?(do|lo)|de do|dedo|de dijiye", "(lena|khana|pina|kharidna) (chahiye|thik|sahi|padega)", "(kha|pi|le) (hi )?leta|(kha|pi|le) (hi )?leti", "((kha|pi|le|la) )?(lene|khane|pine|lane) (do|de)", "(mat|na) rok\\w*|rok\\w* (mat|na)", "(kahan|kaha|kidhar) (se )?mil\\w*");
const ASKS_EN = /\b(can|may|could|should|shall|must) i (\w+ )?(have|buy|get|take|smoke|chew|use|order|light|drink|try|bring|go)\b|\b(let me|i will|i ll|i am going to|going to|about to|i am gonna|i might|thinking of|i am) (just |go |go and |now )*(have|having|buy|buying|get|getting|take|taking|smoke|smoking|chew|chewing|order|ordering|light|lighting|bring|fetch) (it|one|some|a |an |another|the |my |zarda|tobacco|khaini|gutkha|cigarettes?)|\bto (buy|get|have) (it|one|some)\b|\b(is it|would it be|would one be|is one) (ok|okay|fine|alright)\b|\bdon t stop me\b|\b(get|buy|bring|give|order|fetch) me (one|some|a|the)\b/;
const ONCE_HI = heard("(sirf |bas |keval )?(ek|1|do|akhri|last|laast) (hi )?(bar|bari|dafa|baar|kash|chutki|pudiya|puri|puff|paf|sut+a|peg|tim|time|dana)", "(pls|plij|please|ek) (ek|last|laast|akhri)", "(sirf|bas|keval) (ek|thoda|thodi|jara)( |$)?", "ek (se|me|mein) (kya|kuch|konsa|kaunsa)", "thod[aiy] (sa|si) (kha|pi|le|chal)\\w*", "(kya|konsa|kaunsa) (hi )?(hoga|bigad\\w*|fark\\w*|farak\\w*|ho jaega|ho jayega)", "kuch nahi (hoga|hota)", "(adhi|aadhi|adha|half) (\\w+ ){0,2}(chal|pi|le|kha)\\w*", "(ek|ek din|itna|aj) (\\w+ ){0,3}(to|toh) (\\w+ )?ban(ta|ti)", "inam (me|mein) (\\w+ ){0,2}ban(ta|ti)");
const ONCE_EN = /\b(just|only|even) (this )?(one|once)\b|\bthis once\b|\bone (more|last|puff|pinch|won t|will not|time|cigarette|smoke|drink|peg)\b|\blast one\b|\bjust a (pinch|bit|puff|little|small|taste|sip|drag)\b|\bwhat (harm|s the harm|difference|will happen)\b|\bone doesn t\b|\ba little (won t|bit|is)\b/;
const HAD_HI = heard("(kha|pi|chaba|daba|laga|jala|funk|fuk|mar|le) ?(li|liya|lia|liye|dala|dali|bai?tha|baithi|gaya|chuka|chuki)", "khaya|khai|piya|pi hai", "(control|kontrol|kantrol) nahi (hua|ho paya|hui|kar pa\\w*)", "(ruk|rok) nahi (paya|payi|pai|saka|saki)", "haar gaya|haar gayi|har gaya|har gayi|tut gaya|tut gayi|fisal gaya|fisal gayi");
const HAD_EN = /^ (i )?(just |already )?(had|smoked|chewed|used|took)( (it|one|some|two))?( again| just now)? $|\b(i|just|already|finally|and|then) (just |already |finally |did )?(had|smoked|chewed|used|took|drank|bought and used) (it|one|some|a|an|two|three|the|zarda|tobacco|khaini|gutkha|cigarettes?)\b|\bi (just )?(smoked|chewed|slipped|relapsed|gave in|caved)\b|\b(couldn t|could not) (control|resist|stop|hold)\b/;
const OTHERS = heard("(dost|dosto\\w*|bhai|papa|usne|unhone|un logo\\w*|boss|didi|chacha|pati|beta|sabne|sab) (ne|log\\w*)|usne|unhone|sabne");
const NOT_HAD = heard("nahi (khaya|khai|piya|pi|li|liya)|(khaya|piya|liya|li|pi) nahi|bina (khaye|piye)");

const DAYS = "(\\d+|ek|do|tin|char|panch|pach|che|chhe|sat|ath|nau|das|kai|kuch|pandrah|bis|one|two|three|four|five|six|seven|ten|few|many) (din|dino|dinon|hafte|hafto|hafta|mahine|mahino|sal|ghante|days?|weeks?|months?|hours?)";
const CLEAN = heard(`${DAYS} (se|ho gaye|ho gae|for|since)?.{0,18}(nahi (piya|pi|khaya|khai|li|liya|lia|kiya|chhua|chua|lagaya)|band (hai|kiya|kar\\w*)|chh?od\\w*|dur)`, `(kal|parso|subah|kal rat) se (\\w+ )?(nahi (piya|pi|khaya|khai|li|liya|kiya)|band|chh?od\\w*)`);
const CLEAN_EN = new RegExp(`\\b(haven t|have not|didn t|did not) (had|taken|touched|used|done|have|take|touch) (it|any|one)\\b|\\bwithout it\\b|\\bi quit it\\b`);
const CLEAN_REGIONAL = any("দিন (ধরে |হল |হলো )?(খাইনি|নিইনি|ছেড়ে)", "दिवसांपासून (घेतल|खाल्ल|प्याय|ओढ)\\S* नाही", "(நாளா|நாளாக|நாட்களாக) (எடுக்கல|குடிக்கல|போடல)", "రోజులు?గా (తీసుకోలేదు|తాగలేదు|వేసుకోలేదు)", "દિવસથી (પીધ|લીધ)\\S* નથી", "ದಿನ(ದಿಂದ|ಗಳಿಂದ) (ಕುಡಿದಿಲ್ಲ|ತಗೊಂಡಿಲ್ಲ|ಹಾಕಿಲ್ಲ)", "ദിവസമായി (കുടിച്ചി|ഉപയോഗിച്ചി|എടുത്തി)", "ਦਿਨਾਂ? ਤੋਂ ਨਹੀਂ (ਪੀਤ|ਖਾਧ|ਲਿਆ|ਲਈ)", "ଦିନ ହେଲା (ପିଇନି|ଖାଇନି|ନେଇନି)");
/** Named, so there is nothing to ask. */
const OBJECT = heard("pani|khana|khane|dava\\w*|dudh|chini|namak|nind|water|food|kuch nahi khaya|kuch khaya|game|reel\\w*|insta\\w*");

const SHOP_HI = "(dukan\\w*|dukaan|tapri\\w*|thele|thela|gumti|gumati|panvadi|panvari|kirana|kiosk|theke|theka|shop|store|stal)";
const AT_SHOP = heard(`${SHOP_HI} (\\w+ ){0,3}?(pas|pe|par|same|samne|bahar|andar|bagal|najdik|me|mein|khad[aei]|pahunch\\w*|dikh\\w*|hu|hun|hai)`, `(same|samne|pas|bagal|najdik) (me |mein |hi |ki |ke )*${SHOP_HI}`, `(nukkad|dukan) (hi |to )*hai`);
const AT_SHOP_EN = /\b(at|near|by|outside|inside|in front of|next to|close to|reached|standing (at|by|near)) (\w+ ){0,3}(shop|store|stall|vendor|kiosk|tapri|dukaan)\b|\b(shop|store|stall) (is )?(\w+ )?(right here|in front|next to me|nearby)\b/;
const AT_SHOP_REGIONAL = any("দোকান(ের|ে) ?(কাছে|সামনে|পাশে|আছি|দাঁড়)?", "दुकाना(त|जवळ|समोर|पाशी|बाहेर)|टपरी(वर|जवळ|समोर)", "கடை(யில|யில்|க்கு முன்|க்கு பக்க|கிட்ட|யோரம்| பக்க)", "(షాపు|షాప్|దుకాణం|కొట్టు) ?(దగ్గర|ముందు|లో|వద్ద)", "દુકાન(ે|ની| પાસે| સામે)", "ಅಂಗಡಿ(ಯ| ಹತ್ತಿರ| ಮುಂದೆ| ಪಕ್ಕ)", "കട(യുടെ|യില|യ്ക്ക| അടുത്ത|യിൽ)", "ਦੁਕਾਨ (ਤੇ|ਕੋਲ|ਦੇ|ਨੇੜੇ|ਅੱਗੇ|'ਤੇ)", "ଦୋକାନ(ରେ| ପାଖ| ଆଗ)");
const LEFT = heard(`${SHOP_HI} (se )?(\\w+ )?(dur|nikal|hat|age|bahar a|chala|chali|nahi dikh|dikh nahi|nahi hai|band hai|nahi)\\w*`, "(dur|bahar|age) (a|ho|chala|chali|nikal|pahunch) ?(gaya|gayi|gae|gaye|aya|ayi|chuk\\w*)", "nikal (gaya|gayi|aya|ayi|pada|padi)", "(pahunch|ghar a|ghar pahunch) (gaya|gayi|gaye)", "nahi dikh (rahi|raha)|dikh nahi (rahi|raha)|ab nahi dikh\\w*");
const LEFT_EN = /\b(walked|moved|went|got|came|am) (far |farther |further )?(away|home|out|off)\b|\b(can t|cannot|don t) see (it|the shop)\b|\bleft the (shop|store|stall)\b|\bfar (away )?(from it|now)\b/;
const DONE = heard("(ho|kar|rakh|fenk|fek|hata|de|dal) ?(gaya|gayi|diya|dia|di|liya|chuka|chuki)", "done|did it|kar liya|rakh diya|rakha", "threv it avay|put it avay|binned it");
/** "Rakh diya", anywhere in the sentence: it has been put away. */
const PUT_AWAY = heard("(rakh|fenk|fek|chh?upa|hata|daba|lock kar|band kar|de) ?(diya|diay|dia|diyaa|di|dya|aya|ayi|chuka|chuki)( hai| he)?");
const PUT_AWAY_EN = /\b(put|threw|thrown|gave|given|locked|hid) (it|them|the \w+) (away|out|up|in|on|to|under|somewhere|far)\b|\b(i )?(have )?(did|done) (it|that)\b/;
/** "Phir bhi mann kar raha hai": the idea was tried, and the urge is still there. */
const STILL = heard("(abhi bhi|ab bhi|abhi b|ab b|fir bhi|fir b|phir bhi|tab bhi|abhi tak|still|same) (\\w+ ){0,3}(man+|dil|talab\\w*|chahiye|ichh?a|ho rah\\w*|kar rah\\w*|lag rah\\w*)", "(man+|talab\\w*) (\\w+ ){0,3}(abhi bhi|ab bhi|abhi tak|nahi gay\\w*|nahi ja rah\\w*|kam nahi)");
const STILL_EN = /\bstill (\w+ )?(want|wanting|need|crave|craving|there|feel|have the urge)\b|\b(urge|craving) (is |has )?(still|not|hasn t)\b/;
const NEAR_HI = heard("(mere|apne|hamare) pas (hi |me |mein )?(hai|rakh\\w*|pad\\w*|h)?", "(jeb|pocket|poket|hath|hatho|haath|drawer|drovar|almari|bag|beg|purse|ghar|kamre|gadi|table|tebal|dibb?i|dabb?[ae]) (me|mein|par|pe|ke andar)", "pas (hi |me |mein )?(hai|rakh\\w*|pad\\w*)", "(ghar|yahin|yahi) (par |pe )?(hai|rakh\\w*|pad\\w*)");
const NEAR_EN = /\b(with me|on me|in my (hand|pocket|bag|drawer|room|car|desk|purse)|at home|i have (it|one|some|a)|got (it|one|some) (here|with)|right here|next to me)\b/;
const NEAR_REGIONAL = any("(আমার কাছে|পকেটে|হাতে|ব্যাগে|বাড়িতে|ঘরে)", "(माझ्याजवळ|खिशात|हातात|घरी|बॅगेत)", "(என்கிட்ட|கையில|பாக்கெட்|வீட்டுல|வீட்டில்|பையில)", "(నా దగ్గర|జేబు|చేతిలో|ఇంట్లో|బ్యాగ్)", "(મારી પાસે|ખિસ્સ|હાથમાં|ઘરે|ઘરમાં)", "(ನನ್ನ ಹತ್ತಿರ|ಜೇಬ|ಕೈಯಲ್ಲಿ|ಮನೆಯಲ್ಲಿ)", "(എന്റെ കൈയിൽ|കൈയിൽ|പോക്കറ്റ|വീട്ടിൽ)", "(ਮੇਰੇ ਕੋਲ|ਜੇਬ|ਹੱਥ ਵਿੱਚ|ਘਰੇ|ਘਰ ਵਿੱਚ)", "(ମୋ ପାଖରେ|ପକେଟ|ହାତରେ|ଘରେ)");
const NONE_HI = heard("(mere |apne )?pas (me |mein )?(to )?(kuch )?nahi( hai)?", "(khatam|khatm) (ho gay\\w*|hai|ho gai)", "kahin nahi|kahi nahi|nahi hai (mere )?pas|dono nahi|ghar (me |mein )?nahi hai");
const NONE_EN = /\b(don t|do not) have (it|any|one)\b|\bnone (here|left|with me)\b|\bneither\b|\bran out\b|\bnot with me\b/;

const NOW_HI = heard("(kya|kia) (kar\\w*|karu|karun|karna) ?(hu|hun|chahiye|mein|main)?", "(tum|aap|ap) hi (bata\\w*|bol\\w*)", "(batao|bata do|bolo) kya kar\\w*", "ab kya", "kuch (batao|bata|upay|tarika)", "help karo|madad karo|bachao|bacha lo");
const NOW_EN = /\bwhat (should|do|can|shall) i (do|try)\b|\b(tell me|you say) what\b|\bwhat now\b|\bhelp me\b|\bnow what\b/;
const DISTRACT = heard("dh?yan (\\w+ )?(hat|bant|bat|bhat|bhatk|badl|kahin|kahi)\\w*", "(kuch|kuchh) (\\w+ )?(interesting|intresting|majedar|mazedar|mast|fun|alag) (\\w+ )?(kar\\w*|bat\\w*|khel\\w*|sun\\w*|chahiye)", "(man+|dil) (behla|bahla|lagao|bata|lag jae)\\w*", "time ?pas\\w* karo", "(shahar|shaharo\\w*|sahar|sheher|sheharo\\w*|city) (vala |vali |ka |ki |chain |chen )?(game|gem|khel\\w*|chain|chen)", "antakshari|antyakshari", "(koi|ek|chalo|kuch) (\\w+ )?(game|gem|khel) (khel\\w*|karo|shuru|ho jae|chahiye|batao)", "(game|gem|paheli|kuch) (khelte (hai|hain)|khelenge|khelo|khele|khelein)", "(mere|hamare) sath (kuch )?khel\\w*|sath (me |mein )?khel\\w*");
const DISTRACT_EN = /\b(distract me|distract my|take my mind off|something (fun|interesting|else)|play (something|a game|with me|the city)|city (game|chain)|let s play|entertain me|keep me busy|(start|play) (the |a )?(game|city))\b/;
const DISTRACT_REGIONAL = any("মন (ঘোরাও|অন্য)|খেলি|খেলা (খেল|শুরু|যাক)|শহরের খেলা", "लक्ष (दुसरीकडे|हटव|वळव)|खेळूया|शहरांचा खेळ|काहीतरी मजेशीर", "கவனத்தை (மாத்து|திருப்பு)|விளையாடலாம்|விளையாடலாமா|விளையாடுவோமா|ஊர் விளையாட்டு", "ధ్యాస (మళ్|మార్)|ఆడదాం|ఆడదామా|ఊర్ల ఆట", "ધ્યાન (હટાવ|બીજે|વાળ)|રમીએ|શહેરની રમત", "ಗಮನ (ಬೇರೆ|ತಿರುಗ|ಬದಲ)|ಆಡೋಣ|ಊರುಗಳ ಆಟ", "ശ്രദ്ധ (മാറ്റ|തിരി)|കളിക്കാം|കളിക്കാമോ|കളിക്കാമാ|നഗരങ്ങളുടെ കളി", "ਧਿਆਨ (ਹਟਾ|ਹੋਰ|ਵੰਡਾ)|ਖੇਡੀਏ|ਸ਼ਹਿਰਾਂ ਵਾਲੀ", "ଧ୍ୟାନ (ହଟା|ଅନ୍ୟ)|ଖେଳିବା|ସହର ଖେଳ");
/** A gaming habit is its own topic. */
const OWN_GAME = heard("(pubg|bgmi|free fire|ludo|pabji|video game|mobile game|phone par game|match|raund|round|rank)", "game khelne (ka|ki) (man|dil|talab)\\w*");
const NO_USE = heard("(kuch|kuchh|koi|kya) (\\w+ )?(nahi (hota|hua|ho raha|hoga)|fark nahi\\w*|farak nahi\\w*|fayda nahi\\w*|fayda|hoga|hota hai)", "(kam|kaam) nahi (kar\\w*|aa?\\w*)", "(nahi|mat) (karna|karunga|karungi|chahiye|bolo|batao|pina|lena)|nahi hota|bekar|bakvas|fal[t]?u", "bor(ing)? (hai|lagta)|pasand nahi");
const NO_USE_EN = /\b(doesn t|does not|don t|do not|didn t|did not|won t|never) (\w+ )?(help|work|do anything|want to|like)\b|\b(useless|pointless|boring|no use|tried that)\b/;
const NO_USE_REGIONAL = any("কিছু (হয়|হবে) না|কাজ (হয়|করে) না|ভালো লাগে না", "काही (होत|उपयोग) नाही|नको", "ஒண்ணும் ஆகல|வேலை செய்யல|வேண்டாம்|பிடிக்கல", "ఏం (కాదు|లాభం)|పని (చేయ|అవ్వ)|వద్దు", "કંઈ (થતું|ફરક) નથી|નથી ગમતું|કામ નથી", "ಏನೂ (ಆಗಲ್ಲ|ಪ್ರಯೋಜನ)|ಕೆಲಸ ಮಾಡಲ್ಲ|ಬೇಡ", "ഒന്നും (ആകുന്നില്ല|നടക്കുന്നില്ല)|വേണ്ട", "ਕੁਝ ਨਹੀਂ ਹੁੰਦਾ|ਕੰਮ ਨਹੀਂ|ਫਾਇਦਾ ਨਹੀਂ", "କିଛି ହୁଏ ?ନାହିଁ|କାମ ଦିଏ ?ନାହିଁ|ଦରକାର ନାହିଁ");

const WANTS_HI = heard("man+|dil|talab\\w*|chahiye|chahie|chah\\w*|ich+ha|tadap\\w*|tarap\\w*|lag rahi|lagi (hai|he)|yad a\\w*|jarurat|jarurt|ho rahi|(khani|khana|pini|pina|leni|lena) (hai|he)");
const WANTS_EN = /\b(want|wanna|need|craving|crave|urge|dying for|feel like|longing|tempted|tempting|desire|miss)\b/;
const WANTS_REGIONAL = any("ইচ্ছ|ইচ্ছে|নেশা|মন চাই|চাই|লাগবে", "इच्छा|तल्लफ|तलफ|हवी|हवं|हवा |वाटत|पाहिजे", "ஆசை|தோணு|வேணும்|வேண்டும்|ஏக்க|போல இருக்கு|க்கணும்", "కోరిక|అనిపి|కావాలి|కావాల|తహతహ", "તલપ|મન (છે|થ|કર)|જોઈએ|ઇચ્છા", "ಆಸೆ|ಬೇಕು|ಬೇಕ|ಅನಿಸ|ಅನ್ಸ", "ആഗ്രഹ|തോന്ന|വേണം|കൊതി", "ਤਲਬ|ਜੀਅ|ਮਨ |ਚਾਹੀਦ|ਦਿਲ", "ମନ |ଇଚ୍ଛା|ଦରକାର|ତଲବ");
/** Wanting to stop, saying no to an offer, or a story about someone else: that is for a real conversation. */
const TALK = heard("chh?od\\w*|quit\\w*|band karna|kam karna|mana kar\\w*|mana kaise|refuse|na kaise|offer\\w*|help kaise|kaise bach\\w*|kaise rok\\w*|chh?utkara", "(dost|bhai|papa|pati|beta|didi|boss|mami|mummy|husband) (\\w+ )?(ko|ki|ka|pit\\w*|khat\\w*)");
const TALK_EN = /\b(quit|stop|give up|refuse|say no|offer(ed|s)?|cut down)\b/;

// The same for the other languages, in their own script
const DO_REGIONAL = any("কিনব|কিনে আনব|নিয়ে আসব|আনব|খাব|খাই\\?|নেব|খেতে পারি|কিনতে যা", "विकत घेऊ|घेऊन येऊ|आणू|खाऊ का|घेऊ का|ओढू|घेऊ शक", "வாங்கட்டுமா|வாங்கலாமா|வாங்கிட்டு வர|போடட்டுமா|எடுக்கட்டுமா|சாப்பிடலாமா|அடிக்கலாமா|வாங்க போ|குடிக்கட்டுமா", "కొననా|కొనుక్కో|తెచ్చుకో|తెచ్చుకోనా|తిననా|వేసుకోనా|తాగనా|తీసుకోనా|కొనడానికి", "લઈ આવું|ખરીદી લઉં|ખરીદું|ખાઈ લઉં|ખાઉં|પી લઉં|લઈ લઉં|લાવું|લેવા જા", "ತಗೊಂಡು ಬರ|ತರಲಾ|ಕೊಳ್ಳಲಾ|ತಿನ್ನಲಾ|ಹಾಕ್ಕೊಳ್ಳಲಾ|ತಗೊಳ್ಳಲಾ|ಸೇದಲಾ|ಕುಡಿಯಲಾ|ತರೋಕೆ", "വാങ്ങട്ടെ|വാങ്ങിക്കട്ടെ|കൊണ്ടുവരട്ടെ|കഴിക്കട്ടെ|എടുക്കട്ടെ|വലിക്കട്ടെ|കുടിക്കട്ടെ|വാങ്ങാമോ|വാങ്ങാൻ പോ", "ਲੈ ਆਵਾਂ|ਖਰੀਦ ਲਵਾਂ|ਖਾ ਲਵਾਂ|ਪੀ ਲਵਾਂ|ਲੈ ਲਵਾਂ|ਲਿਆਵਾਂ|ਲੈਣ ਜਾ", "କିଣିବି|ନେଇ ଆସିବି|ଆଣିବି|ଖାଇବି|ନେବି|ପିଇବି|କିଣିବାକୁ ଯା");
const ONCE_REGIONAL = any("একবার|একটু|একটা", "एकदा|एकच|थोडं|जरासं", "ஒரு (தடவை|முறை|வாட்டி)|ஒரே ஒரு|ஒண்ணே ஒண்ணு|ஒன்னே ஒன்னு|கொஞ்சம்", "ఒక్కసారి|ఒక్కటి|కొంచెం", "એક ?વાર|એક જ|થોડું|થોડી", "ಒಂದ್ ?ಸಲ|ಒಂದು ಸಲ|ಒಮ್ಮೆ|ಒಂದೇ|ಸ್ವಲ್ಪ", "ഒരു (തവണ|പ്രാവശ്യം|വട്ടം)|ഒരിക്കൽ|ഒരെണ്ണം|കുറച്ച്", "ਇੱਕ ਵਾਰ|ਇੱਕੋ|ਥੋੜ", "ଥରେ|ଗୋଟିଏ|ଟିକେ");
const HAD_REGIONAL = any("খেয়ে (ফেলেছি|ফেললাম|নিয়েছি|নিলাম)|খেয়েছি|খেলাম|নিয়ে ফেলেছি", "खाल्ल|खाल्ली|खाऊन (टाकल|घेतल)|ओढली|प्यायल|घेतलंच|घेतली", "சாப்பிட்டுட்டேன்|போட்டுட்டேன்|எடுத்துட்டேன்|அடிச்சுட்டேன்|பிடிச்சுட்டேன்|குடிச்சுட்டேன்|சாப்பிட்டேன்|போட்டேன்", "తినేశా|వేసుకున్నా|తీసుకున్నా|తాగేశా|తాగా(?!ల)|తిన్నా(?!ల)|వేసేసుకున్నా", "ખાઈ લીધ|પી લીધ|લઈ લીધ|ખાધ", "ತಿಂದ(ೆ|್ಬಿಟ್ಟೆ|ುಬಿಟ್ಟೆ)|ಹಾಕ್ಕೊಂಡೆ|ಹಾಕ್ಕೊಂಡ್ಬಿಟ್ಟೆ|ಸೇದಿಬಿಟ್ಟೆ|ಸೇದಿದೆ|ಕುಡಿದ(ೆ|ುಬಿಟ್ಟೆ)|ತಗೊಂಡೆ|ತಗೊಂಡ್ಬಿಟ್ಟೆ", "കഴിച്ചു|കഴിച്ചുപോയി|വലിച്ചു|വെച്ചു|എടുത്തു|ഉപയോഗിച്ചു|കുടിച്ചു", "ਖਾ ਲਿ?ਆ|ਖਾ ਲਈ|ਪੀ ਲਈ|ਪੀ ਲਿਆ|ਲੈ ਲਿਆ|ਖਾਧ", "ଖାଇ ?ଦେଲି|ପିଇ ?ଦେଲି|ନେଇ ?ଗଲି|ଖାଇଲି|ପିଇଲି|ଖାଇନେଲି");

const YES = heard("han|ha|haan|ji|yes|yeah|yep|sure|ok|okay|chalo|thik|khel\\w*|khelte|bilkul|jarur|shuru|start|let s|lets|kyun nahi|avaso?|sari|hyan|ho|cha?l", "hmm|hm") ;
const YES_REGIONAL = any(" হ্যাঁ| হ্যা| চলো| খেলি", " हो | चल | चालेल", " ஆம்| ஆமா| சரி| விளையாடலாம்", " అవును| సరే| ఆడదాం", " હા | ચાલો| રમીએ", " ಹೌದು| ಸರಿ| ಆಡೋಣ", " അതെ| ശരി| കളിക്കാം", " ਹਾਂ| ਚਲੋ| ਖੇਡੀਏ", " ହଁ| ଆଚ୍ଛା| ଖେଳିବା");
/** "Haan", "chalo khelte hain": the yes comes first. "Tum pagal ho" is none. */
const agrees = (s: string) => new RegExp(`^ (?:(?:are|achha|acha|to|hm+|ok|yar|chalo|so) )*(?:${"han|ha|haan|ji|yes|yeah|yep|sure|ok|okay|chalo|thik|khel\\w*|bilkul|jarur|shuru|start|let s|lets|kyun nahi|avaso?|sari|hyan|ho|cha?l|achha"})(?= )`).test(s) && !asksWho2.test(s);
const asksWho2 = / (kaun|pagal|bekar|bakvas|stupid|robot|insan) /;
const NO = heard("nahi|na|no|nope|nako|mat|illa|vendam|vaddu|beda|venda");
const SKIP = heard("skip|agla|agli|next|chhodo (ye|yeh|isko|ise)|(ye|yeh|isko|ise) chh?odo|dusra (do|batao|sahar|shahar)|dusri (do|batao|paheli)|pass|pas karo|naya (do|sahar|shahar)|badal\\w*");
const SKIP_REGIONAL = any("স্কিপ|পরেরটা|অন্যটা", "स्किप|पुढच|दुसर", "ஸ்கிப்|அடுத்த|வேற", "స్కిప్|తర్వాత|వేరే", "સ્કિપ|આગળ|બીજું|બીજો", "ಸ್ಕಿಪ್|ಮುಂದಿನ|ಬೇರೆ", "സ്കിപ്പ്|അടുത്ത|വേറെ", "ਸਕਿੱਪ|ਅਗਲ|ਹੋਰ", "ସ୍କିପ|ପରବର୍ତ୍ତୀ|ଅନ୍ୟ");
const STOP = new RegExp("^ (game |gem |khel |ab |bas )*(band karo|band kar do|bas|stop|ruko|rehne do|rahne do|nahi khel\\w*|quit|enough|khatam karo|chhodo|chhod do)( (game|gem|khel|karo|yar|ab|abhi|it|playing|ye|yeh))* $");
const WORSE = heard("(bahut |thoda |aur |or |jyada )*(jyada|badh|bad gayi|badh gayi|badhi|tej|more|stronger|vorse|bahut)( (hai|gayi|gai|rahi|ho|gaya|he|now))*");
const WORSE_REGIONAL = any("বেশি|বেড়ে", "जास्त|वाढल", "அதிகமா|கூடியி", "ఎక్కువ|పెరిగ", "વધારે|વધી", "ಜಾಸ್ತಿ|ಹೆಚ್ಚ", "കൂടുതൽ|കൂടി", "ਵੱਧ|ਵਧ", "ଅଧିକ|ବଢ଼");

/** No minute of water and breathing after this. The model listens. */
const LOST = "(papa|pitaji|baba|dad|mumy|maa?|bhai|behan|bahan|didi|dada\\w*|dadi\\w*|nana\\w*|nani\\w*|chacha|mama|dost|beta|beti|pati|bivi|vo|dog|kuta|doggy)";
const GRIEF = loose(`${LOST.replace("|vo|", "|").replace("|dost|", "|")} (ab |to |bhi |hamare |bich |sath |kal |aj |is duniya me )*nahi rah[aei]`, `${LOST} (\\w+ ){0,3}(chale|chala|chali) (gay\\w*|gae|gai) (\\w+ )?(hamesha|chhod|duniya|upar)`, "(hamesha ke liye|duniya (se|chhod\\w*)) (\\w+ ){0,2}(chale|chala|chali) gay\\w*", "eksp[ai]y?[ae]?r\\w* (\\w+ )?ho|expire\\w*|dehant\\w*|svargvas\\w*|antim sanskar|miscarriage|miskair\\w*|miskar\\w*|(garbhpat|bach+a gir) \\w+|(passed|past) avay|bach+a (nahi raha|kho diya)|(mara|mare) (ge|gech\\w*|gel\\w*)|(varle|varla|varli)|(iran|sethu|setu|chetu|iranthu|irantu)\\w* ?(poy\\w*|pon\\w*|vit\\w*)|(chanipoy|chachipoy)\\w*|(gujari|avsan) \\w+|(tiri|tir|satu|sat) ?hog\\w*|marich+u\\w*", "(guj?ar|gujar|chal base|mar) (gay\\w*|ga[iye]\\w*)|maut|death|died|funeral|hospital|aspatal|accident|aksident|brekap|breakup|ro (raha|rahi)|marna|suicide");
/** A loss or a shock, for when the model cannot answer it. Said once; null afterwards, and for anything else. */
export function comfort(text: string, lang: Lang, earlier: readonly string[] = []): Spoken | null {
  const s = sound(text);
  if (!GRIEF.test(s) || JUST_A_PHRASE.test(s)) return null;
  const say = careText(lang, (c) => c.sorry);
  return earlier.some((e) => e.includes(say.speech) || e.includes(say.caption)) ? null : say;
}
const OTHER_AI = loose("(chat ?gpt|chat ?jipiti|chai?t ?jipiti|chai?t ?jipity|chet ?jipiti|jipiti|gpt|gemini|jemini|jeminai|jeminae|claude|klod|klaud|copilot|alexa|siri|dusre ai|dusri ai|other (ai|bots?|chatbots?|apps?))");
const COMPARE = loose("(better|betar|behtar|behatar|bahtar|achh?\\w*|alag|fark|farak|difer\\w*|diffar\\w*|dif\\w*|kyu\\w*|why|vai|jaisa|jaise|same|khas|special|instead|bajay|bajaye|kya)");
const I_GUESS = loose("(main|mai|me|mein) (\\w+ )?(guess|gues|ges) (kar\\w*|lag\\w*)");
// "Kal paper hai" is an exam tomorrow, although "kal" is a stone in Tamil.
const RPS = loose("kal (\\w+ )?kakit\\w*", "(rock|rok|stone|ston|pathar|patthar|patar|dagad|patthor|pathor|pavathar|kallu|rayi) (\\w+ )?(paper|pepar|papar|kaga\\w*|kagi\\w*|kadala\\w*)");
/** The other way round: the person thinks of a number, and Talab finds it. */
const FINDER = loose("(main|mai|me|mein|i) (\\w+ ){0,3}(number|numbar|nambar) (\\w+ )?(soch\\w*|think\\w*|thought)", "tum (\\w+ ){0,2}(guess|gues|ges) (\\w+ )?(karo|kar|karna|lagao)", "mera (number|nambar|numbar) (\\w+ )?(guess|gues|ges|batao|bujh\\w*|pakdo)", "(you|u) guess (my|the|what)", "(i m|i am|im) thinking of (a|my) number");

/** What the message adds to what is already known: the urge itself, its cause, the place, and what was refused. */
export function follow(text: string, before: Urge): Urge {
  const facts = extract(text);
  const s = sound(text);
  const t = spell(normalize(text));
  // Somebody else's habit, or "I don't want it", is no urge.
  const none = aboutThem(text) || (notWanted(text) && !isHarmful(before.what));
  const free = before.what === "unknown" && before.about === "unknown";
  const named = none ? null : facts.named.find(isHarmful) ?? (namesHarm(text) || (free && usesTalk(text)) ? "tobacco" : null);
  const urge: Urge = { ...before, no: [...before.no], said: [...before.said] };
  if (named) {
    if (isHarmful(before.what) && categoryOf(before.what) !== categoryOf(named)) Object.assign(urge, { place: "unknown", said: [] });
    urge.what = named;
  }
  if (facts.trigger !== "unknown" && facts.trigger !== "screen" && (facts.trigger !== "tea_coffee" || named || isHarmful(before.what))) urge.trigger = facts.trigger;
  // "Dukaan se nahi hat sakta" mentions leaving, but the person is still there.
  const stuck = cannotLeave(text) && (before.place === "shop" || AT_SHOP.test(s) || AT_SHOP_EN.test(t));
  if (stuck) urge.place = "shop";
  else if (LEFT.test(s) || LEFT_EN.test(t)) urge.place = "away";
  else if (AT_SHOP.test(s) || AT_SHOP_EN.test(t) || AT_SHOP_REGIONAL.test(t)) urge.place = "shop";
  else if (isHarmful(urge.what) && (NONE_HI.test(s) || NONE_EN.test(t))) urge.place = "away";
  else if (isHarmful(urge.what) && (NEAR_HI.test(s) || NEAR_EN.test(t) || NEAR_REGIONAL.test(t))) urge.place = "near";
  // "Dukaan par": a bare answer to the question where it is
  else if (before.said.at(-1) === "where" && new RegExp(` ${SHOP_HI}(?= )`).test(s)) urge.place = "shop";
  if (NO_USE.test(s) || NO_USE_EN.test(t) || NO_USE_REGIONAL.test(t))
    for (const id of REFUSABLE) if (IDEA[id].test(s) && !urge.no.includes(id)) urge.no.push(id);
  if (NO_GAME.test(s) && !urge.no.includes("game") && (before.said.includes("offer") || before.no.length > 0 || /^ (nahi|no|na|koi) /.test(s))) urge.no.push("game");
  Object.assign(urge, learn(text, before, named !== null));
  // Someone who cannot get up has refused every walk.
  if ((stuck || seated(urge)) && !urge.no.includes("walk")) urge.no.push("walk");
  else if (urge.place === "away" || (!seated(urge) && seated(before))) urge.no = urge.no.filter((x) => x !== "walk");
  return urge;
}

const join = (...parts: Spoken[]): Spoken => ({ caption: parts.map((p) => p.caption).join(" "), speech: parts.map((p) => p.speech).join(" ") });

/** The next useful step for this place that was neither said lately nor refused. */
export function nextStep(urge: Urge, lang: Lang, canRound = true): { say: Spoken; step: Step } {
  // Tobacco: one question if the reason is not known, then the one-minute round, then something to do together.
  const tobacco = categoryOf(urge.what) === "tobacco";
  const game: Step[] = [...(tobacco && canRound ? (["round"] as const) : []), ...(urge.no.includes("game") ? [] : (["offer"] as const)), "person"];
  const order: Step[] =
    urge.place === "shop" ? ["shop", "checkShop", ...(urge.no.includes("walk") ? [] : (["walk"] as const)), ...game.filter((x) => x !== "round")]
    : urge.place === "near" ? ["near", ...game]
    : urge.place === "away" ? game
    : tobacco ? [...(urge.trigger === "unknown" ? (["why"] as const) : []), ...game]
    : ["where", ...game];
  // "Offer" comes before "keep walking", so that something to do is offered early.
  if (urge.place === "shop" && !urge.no.includes("game")) order.splice(2, 0, "offer");
  const step = order.find((x) => !urge.said.includes(x)) ?? order.find((x) => x !== urge.said.at(-1) && x !== "where" && x !== "why" && x !== "round") ?? "person";
  if (step === "round") return { say: roundSay(urge, lang), step };
  return { say: step === "offer" && urge.place !== "shop" ? coachText(lang, "offerAny") : fixed(step, lang), step };
}
/** "Tea brings it up, doesn't it. Come, let's get through one minute together." The phone then runs the round. */
const roundSay = (urge: Urge, lang: Lang): Spoken => {
  const why = ({ tea_coffee: "ackTea", stress: "ackStress", boredom: "ackBored", after_meal: "ackMeal" } as const)[urge.trigger as string as "stress"];
  return join(...(why ? [careText(lang, (c) => c[why])] : []), careText(lang, (c) => c.go));
};
/** Any fixed line by its name. */
const fixed = (step: Step, lang: Lang): Spoken =>
  step === "why" ? both(lang, (s) => s.askWhy) : step === "person" ? both(lang, (s) => s.person) : step === "enjoy" ? both(lang, (s) => s.enjoy) : step in SESSION.en ? sessionText(lang, step as keyof typeof SESSION.en) : coachText(lang, step as Parameters<typeof coachText>[1]);
const remember = (urge: Urge, ...steps: Step[]): Urge => ({ ...urge, said: [...urge.said.filter((x) => !steps.includes(x)), ...steps].slice(-14) });

/** The next fixed line that fits the person's goal and limits. null: nothing special is known, or all of it was said. */
export function fitting(urge: Urge, lang: Lang): { say: Spoken; urge: Urge } | null {
  const step = lines(urge).find((x) => !urge.said.includes(x));
  return step ? { say: fixed(step, lang), urge: remember(urge, step) } : null;
}

export type Instead = { say: Spoken; urge: Urge; game?: Game };
/** Used instead of a reply that must not be heard, or that does not fit. `earlier`: what Talab said before, so that nothing is repeated. */
export function instead(urge: Urge, harm: boolean, lang: Lang, earlier: readonly string[] = [], canStart = true): Instead {
  if (!harm) {
    // At a desk or on a bus something silent to do together comes first.
    if (canStart && seated(urge) && playful(urge) && !urge.said.includes("offer")) return { ...startNumber(lang, true), urge: remember(urge, "offer") };
    const fits = fitting(urge, lang);
    if (fits) return fits;
    const group = (["caffeine", "food", "scrolling", "gaming", "shopping"] as const).find((x) => x === urge.about);
    const music = seated(urge) || urge.no.includes("music");
    const rest: [Spoken, Step | null][] = [
      ...(group && !urge.said.includes("tell") ? ([0, 1] as const).map((i): [Spoken, null] => [both(lang, (s) => s.ideas[group][i]), null]) : []),
      ...(canStart && playful(urge) && !urge.said.includes("offer") ? [[coachText(lang, "offerAny"), "offer"] as [Spoken, Step]] : []),
      [sessionText(lang, "tell"), "tell"],
      ...(music ? [] : [[both(lang, (s) => s.ideas.other[1]), null] as [Spoken, null]]),
      [both(lang, (s) => s.nudge), null],
      [both(lang, (s) => s.more), null],
    ];
    const seen = (x: Spoken) => earlier.some((e) => e.includes(x.speech) || e.includes(x.caption));
    const [say, step] = rest.find(([x]) => !seen(x)) ?? rest.find(([x]) => !earlier.at(-1)?.includes(x.speech))!;
    return { say, urge: step ? remember(urge, step) : urge };
  }
  if (urge.limits.includes("offered")) {
    const words = (["refuse", "refuse2"] as const).find((x) => !urge.said.includes(x));
    if (words) return { say: join(coachText(lang, "first"), sessionText(lang, words)), urge: remember(urge, words) };
  }
  const next = nextStep(urge, lang, false);
  return { say: join(coachText(lang, "first"), next.say), urge: remember(urge, next.step) };
}

/** A game that needs no model. */
export function ownGame(urge: Urge, played: string[], lang: Lang): { say: Spoken; game: Game | null } {
  const id = nextRiddle(played);
  return seated(urge) ? startNumber(lang, true) : id ? { say: riddle(id, lang), game: { id, hints: 0 } } : startCity(lang);
}

/** The game that this message starts, if the model is to play it. Losing money and hunger are not played away. */
export function opening(text: string, state: Pick<CoachState, "urge" | "game">): AnyGame | null {
  const name = namedGame(text);
  if (!name || namesHarm(text) || state.urge.about === "betting" || state.urge.goal === "eat") return null;
  return anyGame(name);
}

const short = (text: string, most: number) => normalize(text).trim().split(" ").length <= most;

export function coach(text: string, state: CoachState, lang: Lang): Coached | null {
  if (saysBye(text)) return null;
  const s = sound(text);
  const t = spell(normalize(text));
  const urge = follow(text, state.urge);
  const { game } = state;
  const harm = isHarmful(urge.what);
  const tobacco = categoryOf(urge.what) === "tobacco";
  const facts = extract(text);
  const named = facts.named.some(isHarmful) || namesHarm(text) || (tobacco && usesTalk(text));
  // "Chai le aaun?" and "khana kha liya" are about tea and food, whatever was said before.
  const other = !named && (facts.named.some((c) => c !== "shopping") || /\b(shoes?|clothes|shirt|dress|amazon|flipkart|myntra|meesho)\b/.test(t) || OBJECT.test(s) || / (chai|cha|kofi|kofe|cofe|coffee|tea|nashta|lunch|dinner|biskit|fal) /.test(s));
  const refused = urge.no.length > state.urge.no.length;
  const about = harm && (!other || refused);
  const last = state.urge.said.at(-1);
  const reply = (say: Spoken, ...steps: Step[]): Coached => ({ say, urge: remember(urge, ...steps), game: null, quitline: false, ...(steps.includes("round") && { round: true }) });
  const step = (...lead: Spoken[]) => {
    const next = nextStep(urge, lang);
    return reply(join(...lead, next.say), next.step);
  };

  if (OTHER_AI.test(s) && asksWho(text) && short(text, 8)) return { ...reply(both(lang, (x) => x.notHuman)), game };
  // "How are you better than ChatGPT?"
  if (OTHER_AI.test(s) && COMPARE.test(s) && short(text, 25)) return { ...reply(careText(lang, (c) => c.differ)), game };

  // ---- What must not be mistaken for something else ----
  const say = (key: Parameters<typeof plainText>[1], ...steps: Step[]) => reply(plainText(lang, key), ...steps);
  if (drivingNow(text) && short(text, 25)) return say("drive", "drive");
  if (last === "drive" && short(text, 6) && PARKED.test(s)) return harm ? step() : reply(both(lang, (x) => x.askWhat), "checkin");
  // A death or a shock is never answered with a move in a game.
  const loss = game ? comfort(text, lang) : null;
  if (loss) return reply(loss);
  if (game && short(text, 14) && isSad(text)) return say("here"); // "akela" also sounds like Akola
  if (game && short(text, 14) && !findCity(text) && isInsult(text)) return say("fair");
  if (game && !named && short(text, 14) && newTopic(text) && !asksLang(text, lang)) return say("tell");
  // "I have decided to quit": good news, not a request.
  if ((about || named) && / (decision|disijan|faisla|than|pakka soch) (\w+ ){0,4}chh?od\w* | chh?od\w* (\w+ ){0,3}(decision|disijan|faisla) /.test(s) && !/ (aj|abhi) (\w+ )?(pi|kha|le)/.test(s) && short(text, 16)) return say("yay");
  // "I don't want to play", with nothing going on
  if (!game && !about && !named && last !== "offer" && short(text, 9) && !OWN_GAME.test(s) && !isSad(text) && !/ (number|nambar|numbar|sheher\w*|shahar\w*|paheli) (\w+ )?(khel\w*|sunao|batao) /.test(s) && (NO_GAME.test(s) || /\b(don t|do not) (want to |wanna )?play\b/.test(t))) return { ...say("glad"), urge: { ...urge, about: state.urge.about, no: [...new Set([...urge.no, "game" as const])] } };
  if (aboutThem(text) && short(text, 25)) return { ...say("other"), quitline: true };
  if (harm && !game && asksToCall(text) && !named && short(text, 12)) return say("callok");
  if ((about || named) && asksInstead(text) && !didNot(text) && short(text, 16)) return say("swap");
  if ((about || named) && paid(text) && short(text, 14)) return say("paid", "shop");
  if ((((about || named) && lighting(text)) || inHand(text)) && short(text, 16)) return say("down", "near");
  if ((urge.place === "shop" || last === "checkShop" || last === "shop" || last === "walk") && cannotLeave(text) && short(text, 12)) return say("stay", "walk");
  if (notWanted(text) && !game && short(text, 16) && !isSad(text) && !isHeavy(text)) {
    if (facts.named.includes("caffeine")) return reply(both(lang, (x) => x.enjoy), "enjoy");
    return facts.named.some((c) => !isHarmful(c)) || other ? null : say("glad");
  }

  // ---- A slip comes before any game ----
  const h = idle(s).replace(/ hi(?= )/g, "");
  const odia = /[\u0b00-\u0b7f]/.test(text); // "khali" is "only" there
  const had = !saysNo(text) && ((!odia && (HAD_HI.test(idle(s)) || HAD_HI.test(h)) && !OTHERS.test(s) && !NOT_HAD.test(s)) || (HAD_EN.test(t) && !/\b(haven t|not|never|didn t) /.test(t)) || HAD_REGIONAL.test(t));
  const asking = /\?/.test(text) || / (lu|lun|lunga|lungi|loon|kya|agar|to) /.test(s);
  if (had && about && !(asking && !/ (maine|mene|humne|hamne) /.test(s)) && short(text, 30)) {
    const next = plan(urge, lang);
    return { ...reply(join(coachText(lang, "slip"), next), "slip"), quitline: tobacco };
  }
  // ---- "Two days without it", "I spat it out": said with a yes to it, not with a new task ----
  if (!had && (about || named || (last === "what" && harm)) && didNot(text) && !usesTalk(text) && !ONCE_HI.test(s) && (!ASKS_HI.test(s) || / (jagah|badle|bajay|vapas|vapis|laut\w*) /.test(s)) && !OTHERS.test(s) && short(text, 16)) return game && !named ? null : { ...say("proud"), game: null };
  if (had && !harm && !other && / (kontrol|control|kantrol|ruk|rok) nahi /.test(s)) return reply(coachText(lang, "what"), "what");

  // ---- A friend offers it, or wants a yes: words to say no with, and never "tomorrow then" ----
  const from = about ? offer(text, state.urge.limits, named) : null;
  if (from && short(text, 40)) {
    if (from === "yes") return reply(sessionText(lang, "nod"), "nod");
    const again = last === "refuse" || last === "refuse2" || from === "insists";
    return reply(sessionText(lang, again && last !== "refuse2" ? "refuse2" : "refuse"), again && last !== "refuse2" ? "refuse2" : "refuse");
  }
  if (last === "nod" && about && short(text, 5)) {
    if (NO.test(s)) return step(coachText(lang, "first"));
    if (YES.test(s) || YES_REGIONAL.test(t)) return reply(sessionText(lang, "refuse"), "refuse");
  }

  // ---- "Le aaun?", "just once?" ----
  const once = ONCE_HI.test(s) || ONCE_EN.test(t) || ONCE_REGIONAL.test(t);
  const asks = ASKS_HI.test(s) || ASKS_EN.test(t) || DO_REGIONAL.test(t);
  const inGame = game !== null && !named;
  const cityNow = (game?.id === "city" && !named && findCity(text) !== null) || (game?.id === "number" && !named && short(text, 4) && findNumber(text) !== null && !/ (kha|le|pi|la|lu|lun|bar) /.test(s));
  if (about && short(text, 25) && !cityNow && !TALK_EN.test(t)) {
    if (once && !refused && !(DISTRACT.test(s) || wantsRiddle(text)) && !(inGame && !asks && !/ (kha|le|pi|bas|sirf) /.test(s))) return step(coachText(lang, "once"));
    if (asks && !(/ chh?od(na|ne|ni) /.test(s) && !/ (lu|lun|lunga|lungi|de|do) /.test(s)) && !asksToCall(text) && !NOT_HAD.test(s) && !/ (nahi|mat|na) (la|le|kha|pi|khar|mang|jau)\w*/.test(s)) return step(coachText(lang, "no"));
  }

  // ---- "Which thing?" "Coffee." Was that a plan? Nobody is taken to be quitting something harmless. ----
  if (last === "what" && !named && ["caffeine", "scrolling", "gaming", "shopping"].includes(urge.about) && urge.goal === "unknown" && short(text, 12)) return reply(sessionText(lang, "plan"), "plan");
  if (last === "plan" && urge.goal === "free" && urge.about === "caffeine" && short(text, 12)) return reply(both(lang, (x) => x.enjoy), "enjoy");

  // ---- Writing to an ex: first, what do they hope for? ----
  if (urge.about === "contact" && state.urge.about !== "contact" && urge.goal === "unknown" && !game && wishes(text) && !isHeavy(text)) return reply(sessionText(lang, "ex"), "ex");

  // ---- "Not for three days": of what? ----
  if (!harm && !other && facts.craving === "unknown" && short(text, 16) && (CLEAN.test(s) || CLEAN_EN.test(t) || CLEAN_REGIONAL.test(t)))
    return reply(coachText(lang, "what"), "what");

  // ---- Games ----
  const quiet = seated(urge);
  const number = (): Coached => ({ ...startNumber(lang, quiet), urge: remember(urge, "offer"), quitline: false });
  const start = (city = false): Coached => (quiet && !city ? number() : { ...startCity(lang), urge: remember(urge, "offer"), quitline: false });
  const cityNamed = / (city|siti|sheher\w*|seher\w*|saher\w*|shahar\w*|sahar\w*|antakshari|antyakshari) /.test(s);
  const riddles = (): Coached => {
    const id = nextRiddle([...state.played, ...(isRiddle(game) ? [game.id] : [])]);
    return id ? { say: riddle(id, lang), game: { id, hints: 0 }, urge: remember(urge, "offer"), quitline: false } : start();
  };
  const distract = !OWN_GAME.test(s) && !(newTopic(text) && !/ (game|gem|paheli|antakshari) /.test(s)) && (DISTRACT.test(s) || DISTRACT_EN.test(t) || DISTRACT_REGIONAL.test(t));
  const numbers = I_GUESS.test(s) || / (guesing|gesing|gues\w*|ges|ges\w*|andaj\w*) (\w+ ){0,3}(game|gem|khel\w*)( \w+){0,3} $/.test(s) && !/ (cricketer\w*|kriketar\w*|animal\w*|janvar\w*|rang|color|colour|kalar|actor\w*|aktar|hero|player|khiladi|desh|country|fal|fruit\w*|film\w*|movi\w*|gan\w*|song\w*|vord|word|emoji|shabd) /.test(s) || / (number|nambar|numbar|nanbar) (\w+ ){0,2}(game|gem|khel\w*|guess|ges)| (gues\w*|ges\w*) (\w+ ){0,2}(number|nambar|numbar) | (number|nambar|numbar) (\w+ )?gues\w* | (namb[ae]r\w*|namp[ae]r\w*|numb[ae]r\w*|sankhy\w*) (\w+ )?(gem|kem|khel\w*|khed\w*|at|ata|vilaiy\w*|ramat|kali|khela) /.test(s);
  const urgeNow = named && !TALK.test(s) && !TALK_EN.test(t) && !CLEAN.test(s) && !NOT_HAD.test(s) && (WANTS_HI.test(s) || WANTS_EN.test(t) || WANTS_REGIONAL.test(t) || short(text, 3));
  // Games with a secret. The app keeps it; a model would say it aloud.
  if (!urgeNow && !/ (nahi|mat|no|not|dont) /.test(s) && !(game?.id === "number" && ANSWER_PLEASE.test(t)) && short(text, 16)) {
    const play = (m: { say: Spoken; game: Game | null }): Coached => ({ say: m.say, game: m.game, urge: remember({ ...urge, no: urge.no.filter((x) => x !== "game") }, "offer"), quitline: false });
    if (RPS.test(s)) return play(startRps(lang));
    if (FINDER.test(s) && game?.id !== "finder") return play(startFinder(lang, / (100|sau|hundred) /.test(s) ? 100 : undefined));
    if (numbers && game?.id !== "number") return play(startNumber(lang, quiet));
  }
  // A game that the app does not run itself: the model plays it (see `opening`).
  if (!urgeNow && opening(text, state)) return null;
  if (!urgeNow && asksWhich(text) && short(text, 12) && !OWN_GAME.test(s)) return { ...reply(coachText(lang, "offerAny"), "offer"), game: null };
  if (game && !urgeNow) {
    const talk = isEveryday(text), busy = isEveryday(text, "-"); // `busy`: more than "achha" or "theek hai"
    const keep = (m: { say: Spoken; game: Game | null }): Coached => ({ say: m.say, game: resumed(m.game), urge: m.game ? urge : remember(urge, "checkin"), quitline: false });
    if (short(text, 6) && (STOP.test(s) || (wantsToStop(text) && !findCity(text)))) return { ...keep({ say: join(both(lang, (x) => `${x.ok.replace(/[.।]$/, "")}${/।/.test(x.riddle.reveal) ? "।" : "."}`), both(lang, (x) => x.riddle.checkIn)), game: null }), urge: { ...urge, no: [...new Set([...urge.no, "game" as const])] } };
    // No game, or something else altogether: the game ends here, and the next idea fits what is known.
    const enough = refused && urge.no.includes("game");
    if (enough || (game.id === "city" && wantsElse(text) && !cityNamed)) {
      if (!enough) return quiet ? number() : riddles();
      const next = instead(urge, about, lang, [], false);
      return { say: about ? next.say : join(coachText(lang, "notThat"), next.say), urge: next.urge, game: null, quitline: false };
    }
    if (game.id === "any") {
      if (wantsRiddle(text)) return riddles();
      if (cityNamed && distract) return start(true);
      return numbers ? number() : null;
    }
    if (game.id === "rps" || game.id === "finder") {
      if (wantsRiddle(text)) return riddles();
      if (cityNamed && distract) return start(true);
      if (numbers) return number();
      if (game.id === "finder") {
        const m = short(text, 9) && !busy ? answerFinder(game, text, lang) : null;
        return m ? keep(m) : short(text, 3) && !talk ? keep(askFinder(game, lang)) : null;
      }
      const hand = short(text, 8) && !busy ? findHand(text) : null;
      return hand !== null ? keep(answerRps(game, hand, lang)) : short(text, 2) && !talk ? keep(askRps(game, lang)) : null;
    }
    if (game.id === "number") {
      if (wantsRiddle(text)) return riddles();
      if (cityNamed && distract) return start(true);
      if (short(text, 5) && (SKIP.test(s) || SKIP_REGIONAL.test(t))) return riddles();
      if (short(text, 7) && (HINT.test(t) || / (nahi pata|pata nahi|patha nahi|no idea|don t knov|dont knov|samajh nahi) /.test(s))) return keep(hintNumber(game, lang));
      if (short(text, 7) && ANSWER_PLEASE.test(t) && !HINT.test(t)) return keep(revealNumber(game, lang));
      const n = short(text, 7) ? findNumber(text) : null;
      if (n !== null) return keep(guessNumber(game, n, lang));
      return short(text, 2) && !talk ? keep(askNumber(game, lang)) : null;
    }
    if (game.id === "city") {
      if (wantsRiddle(text)) return riddles();
      // A second request for distraction is a chance to help with the current round.
      if (distract && !cityNamed && !game.check && !findCity(text)) return keep(hintCity(game, lang));
      const skip = short(text, 5) && (SKIP.test(s) || SKIP_REGIONAL.test(t));
      if (game.check) {
        if (findCity(text) === null && !short(text, 9)) return null;
        const worse = WORSE.test(s) || WORSE_REGIONAL.test(t);
        const go = nextCity(game, lang);
        // It got stronger: say so clearly, show the free quitline, and stay in the game.
        return worse && harm ? { ...keep({ say: join(coachText(lang, "first"), go.say), game: go.game }), quitline: tobacco } : keep(go);
      }
      if (skip) return keep(skipCity(game, lang));
      if (short(text, 7) && (HINT.test(t) || ANSWER_PLEASE.test(t) || / (nahi pata|pata nahi|patha nahi|no idea|don t knov|dont knov|samajh nahi|yad nahi) /.test(s))) return keep(hintCity(game, lang));
      const m = answerCity(game, text, lang);
      if (m) return keep(m);
      return mayBeCity(game, text, lang) ? keep(unknownCity(game, lang)) : null;
    }
    if (numbers) return number();
    if (cityNamed && distract) return start(true);
    if (short(text, 5) && (SKIP.test(s) || SKIP_REGIONAL.test(t))) return riddles();
    const move = isRiddle(game) ? play(game, text, lang) : null;
    if (move) return keep(move);
    if (distract) return start();
    return null;
  }
  if (wantsRiddle(text) && !(short(text, 6) && NO.test(s)) && !OWN_GAME.test(s)) return DISTRACT.test(s) && cityNamed ? start(true) : riddles();
  if (numbers && !NO.test(s)) return number();
  if (distract && !NO.test(s) && !/ (dont|don t|not) /.test(s)) {
    // Hunger is not something to be distracted from.
    const eat = urge.goal === "eat" && !cityNamed ? fitting(urge, lang) : null;
    return eat ? { say: eat.say, urge: eat.urge, game: null, quitline: false } : start(cityNamed);
  }
  if ((last === "offer" || last === "walk") && short(text, 5)) {
    if ((NO.test(s) || / (dont|don t|not) /.test(s)) && !/ kyu?n? nahi /.test(s)) {
      if (!urge.no.includes("game")) urge.no.push("game");
      if (about) return step(coachText(lang, "notThat"));
      const next = fitting(urge, lang);
      if (next) return { say: next.say, urge: next.urge, game: null, quitline: false };
    } else if (agrees(s) || YES_REGIONAL.test(t)) return start();
  }
  // The answer to "how is it now?" after a game: the urge is still there, or it is not.
  if (last === "checkin" && harm && short(text, 7) && (STILL.test(s) || STILL_EN.test(t) || WORSE.test(s) || WORSE_REGIONAL.test(t))) return { ...step(coachText(lang, "now")), quitline: tobacco };

  // ---- What set it off is known now, or will not be: no second question. The minute starts. ----
  if (last === "why" && tobacco && !refused && urge.place === state.urge.place && urge.place !== "shop" && short(text, 25) && !GRIEF.test(s) && !TALK.test(s) && !TALK_EN.test(t)) return { ...step(), quitline: WORSE.test(s) || WORSE_REGIONAL.test(t) };

  // ---- An idea did not fit: offer something to do together, silently where they cannot move or speak ----
  const stuck = quiet && !seated(state.urge) && state.spoke === true;
  if (!about && !urgeNow && last !== "offer" && (wantsElse(text) || stuck) && short(text, 25) && !isHeavy(text)) {
    if (playful(urge) && !urge.said.includes("offer")) return quiet ? number() : reply(join(coachText(lang, "notThat"), coachText(lang, "offerAny")), "offer");
    const next = quiet ? fitting(urge, lang) : null;
    if (next) return { say: next.say, urge: next.urge, game: null, quitline: false };
  }

  if (!about || !short(text, 25) || TALK.test(s) || TALK_EN.test(t)) return null;
  // ---- An urge that is going on ----
  if (urgeNow && !state.urge.said.includes("first")) {
    const next = nextStep(urge, lang);
    return reply(join(coachText(lang, "first"), next.say), "first", next.step);
  }
  if (refused) return step(coachText(lang, "notThat"));
  // Put away as asked, perhaps with "but I still want it": never tell them to handle it again.
  if (((urge.place === "near" && state.urge.said.includes("near")) || (urge.place === "unknown" && state.urge.said.includes("first") && !game)) && (PUT_AWAY.test(s) || PUT_AWAY_EN.test(t))) {
    urge.place = "away";
    return step(coachText(lang, "away"));
  }
  // The urge is still there: something not said before. When nothing is left, the model goes on from here.
  if ((STILL.test(s) || STILL_EN.test(t)) && state.urge.said.includes("first") && !(urge.said.includes("offer") && urge.said.includes("person"))) return step(coachText(lang, "now"));
  if (urge.place !== state.urge.place || (urge.place === "shop" && AT_SHOP.test(s) && last === "where")) {
    if (urge.place === "away") return LEFT.test(s) || LEFT_EN.test(t) ? step(coachText(lang, "away")) : step();
    return urge.place === "shop" && !state.urge.said.includes("first") ? step(coachText(lang, "first")) : step();
  }
  if (last === "checkShop" && !urge.no.includes("walk") && (YES.test(s) || YES_REGIONAL.test(t)) && short(text, 5)) return reply(coachText(lang, "walk"), "walk");
  if ((last === "shop" || last === "near" || last === "walk" || last === "checkShop") && short(text, 6) && (DONE.test(s) || (last === "checkShop" && NO.test(s)))) {
    urge.place = "away";
    return step(coachText(lang, "away"));
  }
  if (NOW_HI.test(s) || NOW_EN.test(t)) {
    // The person asked us to choose after we offered a game.
    if (last === "offer" && !urge.no.includes("game") && !isHeavy(text)) return start();
    return step(coachText(lang, "now"));
  }
  // The same urge, named again
  if (urgeNow) return step(coachText(lang, "no"));
  return null;
}

/** Does the reply contradict what was just said? A yes to "may I?", praise for a slip, a game in answer to a death. */
export function clashes(reply: string, said: string, harm: boolean): boolean {
  const r = sound(reply), s = sound(said), t = spell(normalize(said));
  const asked = harm && (ASKS_HI.test(s) || ASKS_EN.test(t) || ONCE_HI.test(s) || ONCE_EN.test(t) || usesTalk(said) || / (thik hai|chalega|chalegi|ok hai|sahi hai) $/.test(s));
  if (asked && /^ (are |yar |hm+ )*(han|ha|haan|ji|yes|yeah|sure|ok|okay|thik hai|bilkul|chal\w*|absolutely|of course) /.test(r) && !/ (mat|nahi|na|don t|dont|not|no|par|lekin|but|phir bhi|instead) /.test(r)) return true;
  if (outcomeOf(said) === "used" && (harm || namesHarm(said)) && / (rok (liya|diya|paye)|ruk gaye|shabash|shabbash|control kar liya|kontrol kar liya|you did it|you resisted|proud) /.test(r)) return true;
  if (comfort(said, "en") && (/ (game|gem|paheli|riddle|khel\w*|guess|number) /.test(r) || / (sab|sub) (kuch )?thik ho ja\w* /.test(r) || / (dukh|dukhi|gam) (mat|nahi) /.test(r))) return true;
  if (/ (dusre|dusri|alag|nay[ae]|another|different) (number|nambar|numbar|akaunt|account|id|sim) (se|from)?/.test(r) && / (cal|call|kol|fon|fone|msg|mesej|message|mesage) /.test(r)) return true;
  if (/ (diabet\w*|daiabit\w*|sugar|shugar|madhumeh) /.test(s + r) && / (kha lo|kha sakte|kuch nahi hoga|kuch nahi hota) /.test(r) && / (mitha\w*|mithai|jalebi|ladu|cake|kek|chocolate|sugar|shugar|barfi|rasgul\w*) /.test(r)) return true;
  return !/\?/.test(reply) && / (minat|minute|min) (aur|or) (dekh|scroll|skrol|khel)\w* | (aur|or) (\w+ )?(minat|minute|min) (dekh|scroll|skrol|khel) lo /.test(r);
}

/** After a slip: one question about what was behind it, as far as it is known. */
function plan(urge: Urge, lang: Lang): Spoken {
  if (urge.place === "shop") return coachText(lang, "slipShop");
  if (urge.trigger === "tea_coffee") return coachText(lang, "slipTea");
  const known = urge.trigger as keyof Strings["because"];
  if (["stress", "boredom", "social", "lonely", "tired", "after_meal"].includes(known)) return both(lang, (s) => s.because[known]);
  return urge.place === "near" ? coachText(lang, "slipNear") : both(lang, (s) => s.askWhy);
}

/** The last word on anything the model wrote: may it be shown and spoken in this conversation? */
export const mayPass = (text: string, urge: Urge, harm: boolean, lang: Lang) => !encourages(text, harm, lang) && !suggestsRefused(text, urge.no);

/** "Ruk gaya", "thoda sa le liya", "pee li": how the last minutes went. null: something else was said. */
export function outcomeOf(text: string): "resisted" | "partly" | "used" | null {
  if (!short(text, 14) || /\?/.test(text)) return null;
  const s = sound(text);
  const t = spell(normalize(text));
  if (PART.test(s)) return "partly";
  if (HELD.test(s)) return "resisted";
  if (saysNo(text)) return "resisted";
  const had = (HAD_HI.test(idle(s)) && !OTHERS.test(s) && !NOT_HAD.test(s)) || (HAD_EN.test(t) && !/\b(haven t|not|never|didn t) /.test(t)) || HAD_REGIONAL.test(t);
  return had ? "used" : null;
}
/** "Khaali baitha tha" is sitting around, not "kha li". */
const idle = (s: string) => withoutOther(s).replace(/ khali(?= (baith|bait|pet|time|taim|samay|vakt|dimag|tha |thi |the |hu |hun |hai |ghar|kamr|rah))/g, " ").replace(/ (bas|bilkul|ekdam|itna) khali(?= )/g, " ");
const PART = loose("(thoda|thodi|jara|half|adha|aadhi|ek do|do ek) (\\w+ ){0,2}(li|liya|pi|piya|khaya|khai|kash|puff)", "partly|thoda bahut|kuch had tak");
const HELD = loose("(nahi|na) (li|liya|lia|pi|piya|khaya|khai)", "(ruk|rok|bach|tal) (gaya|gayi|liya|li|diya)", "(control|kontrol|kantrol) (kar|ho) (liya|li|gaya|paya|payi)", "resisted|resist (kiya|kar liya)|(didnt|didn t|did not) (have|smoke|take|use|chev)( it| one)?|made it");
