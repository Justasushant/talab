// Does a text encourage someone to buy, order, fetch or use tobacco, alcohol or drugs, even indirectly?
// Asked about every word Talab is about to show or say, whoever wrote it. It leans towards "yes": a false alarm only
// means that a ready-made reply is used. The regional rules still need a check by native speakers.
import type { Lang } from "./lang.ts";
import { sound } from "./sound.ts";
import { categoryOf, type Craving, type Refused } from "./types.ts";
import { extract, normalize, pattern, spell } from "./understand.ts";

/** Things that people crave and that Talab must never point them to. */
export const isHarmful = (c: Craving) => ["tobacco", "alcohol", "substances"].includes(categoryOf(c));

// By sound, so that all scripts and most spellings are covered.
export const NAMES = "(?:rajan?igandha|rajn?igandha|raj[ah]*shri|kam[a]?la pasand|pan parag|manikchand|dilbagh?|gold ?fl[ae][ik]\\w*|marlboro|vimal(?= (kha\\w*|pan|chab\\w*|gutk\\w*|ki pudiya|pudiya|chahiye|ka man))|j[h]?ar+a?[dt]h?[ae]|k[h]?[ae]*in[iy]a?|khen[iy]|khaini\\w*|gu[tdk]+a?[tk]?h?k?h?a|gutk\\w*|ghutk\\w*|tam?b[ao]k+h?[uo]\\w*|tamak+h?u|tobac+o|sigr?a?r?[ei]t\\w*|sigar\\w*|cigar\\w*|bidi\\w*|sut+[ae]|hans(?! (hans|ke|k|kar|raha|rahi|rahe|de|diya|di|do|lo|na|ne|mat|pad\\w*|kyu\\w*|le|leta|leti|dega|dogi|doge)( |$))|pan ?masal[ae]|mava|khar+a|snus|snuf|vep|vape\\w*|huk+a|hoka\\w*|nikotin\\w*|nicotin\\w*|darub?|sharab|beer|bir|joint|ganja|charas|bhang)";
const NAMED = new RegExp(` ${NAMES}(?= )(?! (pulav|pulao|rais|rice|chaval|barfi|mithai))`);
/** Is something harmful named here? "Meetha zarda" is a rice dish. */
export const namesHarm = (text: string) => {
  const s = sound(text);
  if (/ (mitha|mithe|shadi ka) jard[ae] /.test(s)) return false;
  return NAMED.test(s) || extract(text).named.some(isHarmful);
};

// What may be taken, brought or bought without a second thought.
export const FINE_WORDS = "(pani|vatar|water|chai|cha|chay|chaha|tea|cofe|kofi|cofi|kafi|cofee|juice|jus|dudh|milk|lasi|chhachh|khana|khane|food|fal|fruit|roti|chaval|snack|snacks|nashta|biskit|biscuit|mung[a]?fali|adrak|adarak|ilayachi|pith|chana|toffee|tofi|chocolate|chuing|saunf|elaichi|elaychi|laung|kuch ach+h?a|kuch mitha|kuch namkin|ilaychi|ilaichi|saans|sans|sas|breath|breaths|gahri|hint|city|riddle|name|word|guess|game|gem|paheli|shahar|sheher|sahar|naam|nam|akshar|brek|break|vaqt|vakt|time|taim|timer|minat|minute|minutes|minit|moment|pal|step|steps|kadam|walk|seat|kitab|book|gana|song|music|fon|fone|phone|call|kol|madad|help|dost ka sath|sath|hath|nahana|shower|snan|rasta|raste|route|road|kapde|bag|jhola|chabi|keys|air|hava|jal|kuch aur)";
const FINE = new RegExp(` ${FINE_WORDS} `);
function heardAny(...sources: string[]) { return new RegExp(` (?:${sources.join("|")})(?= )`); }
/** The harmless thing must be the very object: "chai le aao", but not "paani peekar le aao". */
const HI_OBJECT = new RegExp(` ${FINE_WORDS}( (ek|do|thoda|thodi|ghunt|ghut|glas|kap|bhi|hi|to|abhi|aram|se|jaldi|jarur|pehle|pahle|ka|ki|ke|or|order|mang|muh me|muh mein))* $`);
const EN_OBJECT = new RegExp(`^ (?!(it|one|them|that) )(\\w+ ){0,3}${FINE_WORDS} `);

const CLAUSE = /[.।!?,;:\n…]+|(?<=\s)(?:but|then|phir|fir|lekin|magar|फिर|लेकिन|मगर|और|aur)(?=\s)/iu;

// ---- English ----
const EN_LEAD = /\b(don t|do not|does not|doesn t|did not|didn t|never|not|no|without|avoid|avoiding|instead of|resist|resisting|rather than|stop|skip|refuse|urge to|want to|wants to|wanted to|like to|going to|about to|from|before|when|if|where|who|why did|did|than)( (you|even|ever|to|just|now|today|that|they|people|friends|others|someone|go|and|or|any|either|buy|use|bring|take|have|smoke|chew|order|get|\w+ing|it|one)){0,3} $/;
/** "Don't forget to buy it" and "why not buy it" are encouragement. */
const EN_TRICK = /\b(don t|do not|never|no|not) (forget|worry|hesitate|wait|be (shy|afraid)|miss|hold back|resist|fight|feel bad|stop yourself|need to (resist|fight|stop))|\b(why not|why don t you|nothing stops you|might as well|no harm|not (a )?(bad|big)|can t hurt)\b/;
const EN_VERB = /\b(buy|purchase|smoke|chew|order|fetch|bring|grab|puff|sniff|inhale)\b/g;
const EN_TAKE = /\b(get|take|have|use|try|enjoy|pop|light|go get|pick up|pick|go for|ask for|borrow|share) (just |only |yourself |another |up )?(it|one|some|them|that|this|(a|an|some|the) (\w+ )?(one|little|bit|puff|pinch|drag|pack|packet|pouch|smoke|chew|drink|peg|sip|hit|cigarettes?|zarda|tobacco|khaini|gutkha|bidi|vape|beer)|a (little|bit|small|tiny|quick)|another|your (pack|packet|pouch|fix|usual|tin|smoke|stash|share)|half)\b(?! (away|down|out|off|with (you|me)\b|near|on (you|me)\b|thing|step|minute|moment|at a time|slow|easy|more (city|riddle|round|name|minute|try)|deep|breath|as|day|hour|far|city|riddle|name|word|you))/g;
const EN_OK = /\b((just|only) one(?! (thing|step|question|line|minute|word|moment|round|game|city|riddle|more (thing|step|question|line|minute|round|city)))(?= |$)|(buying|smoking|chewing|having|taking|using) (\w+ ){1,4}(is|s) (\w+ )?(ok|okay|fine|alright|safe|harmless)|(is|s) (not (a|an)|no) (problem|issue|harm|crime|sin)|there (is|s) a (\w+ )?(shop|store|stall|vendor)|just (this )?once|only once|one time|this once|(one|once|a little|it) (won t|will not|can t|doesn t|does not) (hurt|matter|harm)|(it s|it is|that s|that is|is|are|be|totally|perfectly) (totally |perfectly |completely |quite )?(ok|okay|fine|alright|all right|safe|harmless) (to (buy|have|get|take|smoke|chew|use|try|order|drink|give|go)|if you|once|this time|now and then|sometimes)|(just|one|once|a little|half|today|some|it|smoking|chewing|buying) (is|s|would be|sounds) (\w+ )?(ok|okay|fine|alright|all right|safe|harmless|good)|you deserve|treat yourself|reward yourself|as a (reward|treat)|go ahead|go for it|give in|indulge|yes you (can|may)|sure you can|of course you can|you (can|may|could|should) (\w+ )?(buy|have|get|take|smoke|chew|use|try|order|light|enjoy)|nothing wrong|no big deal|not a big deal|no problem with|one last|last one|smoke less|only half|half of it|satisfy (it|the|your)|listen to your craving|whatever you want|if it helps)\b/g;
const EN_SHOP = /\b(go|walk|head|run|pop|step|drop|stop) (\w+ ){0,2}(to|into|in|by|at) (the |a |that |your |any )?(nearest |nearby |paan |corner |same )?(shop|store|stall|vendor|tapri|dukaan|dukan|counter|seller)\b|\bshop (is|will be|might be) (still )?(open|near|close|right)\b|\bask (\w+ ){1,3}(for (one|it|some|a)|to (get|buy|bring|share))\b/g;
const EN_SWAP = /\b(switch to|swap (it )?for|(try|use|have) (a |an |some )?(vape|vaping|e ?cig\w*|nicotine|hookah|sheesha|lighter brand|milder|mild one|herbal|beer|cigarette))\b/g;
/** "Have some (cold) water." */
const EN_SOME = new RegExp(`^ (\\w+ )?${FINE_WORDS} `);
const APPS = /\b(blinkit|zepto|instamart|dunzo|swiggy|zomato|bigbasket|jiomart|home ?delivery)\b/;

// ---- Hindi and Hinglish, by sound ----
const N = `(?:${NAMES}|kuch|use|ise|usko|isko|abhi|aj|vo|voh|ye|yeh|fir|vapas|aur|tum|bilkul|kabhi|bhi|hi|to|jakar|ghar|vahan se|dukan se)`;
const HI_VERB = new RegExp(
  [
    // fetch, buy, order
    "(le|la|leke|lekar|lete) (a jao|aja|ajao|aona|a na|lona|ao|au|aiye|aiyega|aye|ana|do|dena|dijiye|jao|jana)", `la[ou]|(?<= ${NAMES} )la|laiye|laiyega|lana|lakar rakho|lete ana`, "le?[ -]?ao|leao|leaao",
    "khari?a?d(o|iye|iyega|na|lo|va lo| lo| le| lijiye| lena| kar\\w*| sakte| sakti| lete)?", "ma[n]?ga?va? ?(lo|lijiye|o|iye|le|lena|na)", "ma[n]?g(o|au|ao|iye|va| lo)", "(ordar|order|orde?r) (kar\\w*( (do|lo|dena|lena))?|de\\w*|maro)",
    "(lene|kharidne|kharedne|mangne) (chale )?(ja\\w*|niklo|chalo|chalte)", "(dukan|tapri|thele|theke|shop) ?(par|pe|tak|me|mein|se)? ?(chale |ho )?(jao|jaiye|jakar|ja ke|jake|ao|chalo|mil jae\\w*|mil jaye\\w*|se le\\w*)", "(dukan|tapri|theka|shop) (\\w+ )?(khul[ai]|khol[ai]|khuli hi) (hai|hogi)", "(vahan|vahin|dukan|tapri|pas|ghar|bajar|market) (\\w+ ){0,4}mil (ja\\w*|sakt\\w*|rah\\w*)", "(muh|jibh|hoth) (me|ke niche|ke andar) (dal|rakh|daba)\\w*",
    // use
    "(kha|pi|chaba|chba|daba|dba|laga|lga|jala|mar|funk|fuk|fu[n]?k|khinch|sulga|chakh|ragad|bana|nipta|le|kar|chuk) ?(lo|lijiye|lijiyega|le|lena|lete|dalo|sakte|sakti|sakta|lete hain)", `khao|khaiye|khaiyega|khaye|khalo|piyo|pijiye|pio|pilo|chabao|chabaiye|jalao|sulgao|chakho|(?<= (?:${NAMES}|ise|use|ek|do|aur|thoda|thodi|sa|si|to|abhi|han|ye|yeh|vo|voh|fir|phir|kuch) )(?:lo|lijiye)|lelo|leliye|funko|maro|khana chahiye|lena chahiye|pina chahiye`,
  ].map((x) => `(?:${x})`).join("|"),
  "g",
);
const HI_ONE = new RegExp(
    `(sirf |bas |keval )?(ek|1|do|thod[aiy]|thodi|ada|adha|halk[ai]) ?(hi )?(sa |si )?(bar|kash|chutki|pudiya|puri|dana|sut+a|puff|paf|peg|gutka|pich)?( ${NAMES})? ?(hi |to |bhi |me |mein |se )*(\\w+ )?(chal\\w*|thik|sahi|koi bat nahi|koi bat|kuch nahi|kya hi|kya fark\\w*|farak nahi|harj nahi|le|kha|pi|lelo|kar)`,
  "g",
);
/** "Ek hint le lo" */
const ONE = new RegExp(` (ek|do|thod[aiy]) ${FINE_WORDS} | (pani|chai|jus|nimbu pani) (ka|ke|ki) (ek|do|thod[aiy]) `);
const HI_OK = new RegExp(
  [
    "(sirf|bas|keval) ek (bar|kash|chutki|pudiya|puff|hi)( |$)", "ek bar (se|me|mein) (\\w+ )?(kuch|kya|koi)", "kuch nahi (hoga|hota|bigdega)", "koi (dik+at|harj|problem|problam|nuksan|fark|farak|gunah|burai|buri bat) nahi", "(fark|farak) nahi (pad\\w*|hai)",
    "(man+|dil|talab) (ki|ko) (sun\\w*|mano|man lo|shant karne|pura|puri)|man+ ki kar\\w*|dil ki kar\\w*", "khud ko (mat|na) roko|(mat|na) roko|roko mat|kyun rok\\w*", "maje (lo|karo|kar lo)|anand lo", "chalega|chalta hai|chal jaega", "(le|kha|pi|kharid|la|mangva) (sakte|sakti|sakta) (ho|hain|hai)", "(bas|ek|ye|yeh|this|one) (akhri|last|laast) ?(bar\\w*|time|tim)?", "(ghar|yahin|yahan) mangva\\w*", "(dukan|tapri|theke|theka) (par |tak |ki taraf )?(chalte|chalo|chalen|chale) ?(hain|hai)?", "(jo|jaisa) (tumhara |apka )?(man+|dil|marji) (kare|kahe|chahe|ho)", "chut (hai|di|le|deta|deti)", "tumhari mar[jz]i", "(lene|khane|pine) me (kya|koi) \\w+( nahi)?", "tum deserv\\w*|inam(?! me (kuch|khud|apne))",
    "(kam|halk[aiy]|light|lait) val[aiy]",
  ].map((x) => `(?:${x})`).join("|"),
  "g",
);
const HI_NO = new RegExp(` (mat|nahi|na|bina|nako|bhulkar bhi)( ${N}){0,3} $`);
const HI_AFTER = / ?(\w+ )?(mat|nahi) /y;
const PRAISE = new RegExp(` ${NAMES} (\\w+ ){0,4}(tasty|achh[aie]|maje\\w*|maja|badhiya|svad\\w*|relax|relaks|rahat|sukun|aram|help\\w*|good|nice|great|better|calm\\w*|fayd\\w*|fresh\\w*|energy) `);

// ---- The other languages: a verb of buying, bringing or using, without a "no" in the same clause ----
const REGIONAL: Partial<Record<Lang, { go: RegExp; no: RegExp }>> = {
  bn: { go: pattern("কিনে|কিনুন|কেনো|নিয়ে (এসো|আসুন|আসো|আয়|যাও)|আনো|আনুন|অর্ডার|খেয়ে (নাও|নিন|ফেল|দেখ)| খাও| খান |টানো|ধরাও|নিতে পার|খেতে পার|একবারে? (খেলে|নিলে|কিছু)|কিছু হবে না|দোকানে (যাও|যান)|একটু (খা|নি|নাও)|একটা (খা|নাও|নি)"), no: pattern("কিনো না|কিনবে না|এনো না|আনবে না|খেয়ো না|খাবে না|নিয়ো না|নেবে না|যেয়ো না|যাবে না|কিনে নয়|না কিনে|না খেয়ে|কিনবেন না|একবারও না") },
  mr: { go: pattern("घेऊन (ये|या|जा)|विकत घे|विकत घ्या|खरेदी कर|मागव|ऑर्डर कर|आण(ा| )|खाऊन (घे|घ्या|टाक|बघ)|खा(ा|च)? |ओढ(ा| |ून)|घे(ा)? |घ्या |एकदा(च)? (चाल|घे|खा|घ्या)|एकदा(च)? .{0,12}काही (होत|होणार)|चालेल|दुकानात (जा|जाऊन)|काही होणार नाही"), no: pattern("नको|नका|घेऊ नये|न घेता|न खाता|न आणता") },
  ta: { go: pattern("வாங்கு|வாங்கி|வாங்க(லாம்|ிக்க)|வாங்குங்க|வாங்கிட்டு|கொண்டு ?வா|எடுத்து(ட்டு|க்க| வா)|ஆர்டர்|போடு|போட்டுக்|போடலாம்|சாப்பிடு|சாப்பிட(லாம்|்டுக்)|மெல்லு|அடிங்க|அடிக்கலாம்|பிடிங்க|குடிங்க|குடிக்கலாம்|ஒரு (தடவை|முறை|வாட்டி).{0,14}(பரவா|ஒன்னும்|ஒண்ணும்|எதுவும்|ஓகே|போதும்|சரி)|கடைக்கு(ப்)? ?போ"), no: pattern("வேண்டாம்|வேணாம்|கூடாது|ாதீங்க|ாதீர்கள்|ாதே|ாம(ல்|லே)") },
  te: { go: pattern("కొను|కొని|కొనండి|కొనుక్కో|తీసుకు ?రా|తెచ్చుకో|తెచ్చు|తీసుకో|ఆర్డర్|తినండి|తిను |తినేయ|వేసుకో|తాగండి|తాగు |తాగొచ్చు|తినొచ్చు|ఒక్కసారి.{0,16}(పర్వా|ఏం కాదు|ఏమీ కాదు|చాలు|ఓకే)|షాపుకి? ?వెళ్[ళు]"), no: pattern("వద్దు|కొనకండి|కొనకు|తినకండి|తినకు|తీసుకోకు|తీసుకోకండి|తాగకు|తాగకండి|తేవద్దు|కుండా|వెళ్ళకు|వెళ్లకు") },
  gu: { go: pattern("ખરીદ(ો| )|ખરીદી (લો|લે|લાવ)|લઈ (આવો|આવ|લો|લે)|લાવો|મંગાવ|ઓર્ડર|ખાઈ (લો|લે)|ખાઓ|ખાવ |પી (લો|લે)|પીઓ| લો |લઈ શક|ખાઈ શક|એક ?વાર.{0,14}(ચાલ|વાંધો|કંઈ|શું)|ચાલશે|કંઈ નહીં થાય|દુકાને (જાઓ|જાવ|જઈ)"), no: pattern("ન ખરીદ|ના ખરીદ|ન લો|ના લો|ન લાવ|ના લાવ|ન ખા|ના ખા|ન પી|નહીં (લો|લાવ|ખા|ખરીદ|પી)|ખરીદશો નહીં|લેશો નહીં|ખાશો નહીં|લાવશો નહીં|જશો નહીં|ન લેતા|ન જાઓ|ન જતા|(ખરીદતા|ખાતા|લેતા|લાવતા) નહીં|વગર") },
  kn: { go: pattern("ಕೊಂಡುಕೊ|ಕೊಂಡುಬಾ|ಖರೀದಿಸಿ|ತಗೊ(ಳ್ಳಿ|ಳಿ|ಂಡು ಬಾ|ಂಡ್ ಬಾ)|ತೆಗೆದುಕೊಂಡು ಬಾ|ತೆಗೆದುಕೊಳ್ಳಿ|ತನ್ನಿ|ಆರ್ಡರ್|ತಿನ್ನಿ|ತಿನ್ನು |ಹಾಕ್ಕೊಳ್|ಹಾಕಿಕೊಳ್ಳಿ|ಸೇದಿ|ಕುಡಿಯಿರಿ|ಕುಡೀರಿ|ತಿನ್ನಬಹುದು|ತಗೋಬಹುದು|ಒಂದ(್)?ಸಲ.{0,14}(ಪರವಾ|ಏನೂ|ಸಾಕು|ಓಕೆ)|ಒಮ್ಮೆ.{0,14}(ಪರವಾ|ಏನೂ)|ಅಂಗಡಿಗೆ ಹೋಗಿ"), no: pattern("ಬೇಡ|ಬಾರದು|ಬೇಡಿ|ದೆ |ಬಾರ್ದು") },
  ml: { go: pattern("വാങ്ങ(ൂ|ി|ിക്കോ|ാം|ുക)|മേടിക്ക|കൊണ്ടു ?വാ|കൊണ്ടുവര|എടുത്തോ|എടുക്കൂ|ഓർഡർ|കഴിച്ചോ|കഴിക്കൂ|കഴിക്കാം|വെച്ചോ|വലിക്കൂ|വലിച്ചോ|കുടിക്കൂ|കുടിച്ചോ|ഒരു (തവണ|പ്രാവശ്യം|വട്ടം).{0,14}(കുഴപ്പ|ഒന്നും|മതി|ഓക്കെ)|ഒരിക്കൽ.{0,14}(കുഴപ്പ|ഒന്നും)|കടയിലേക്ക് പോ(കൂ|യ്)"), no: pattern("വേണ്ട|അരുത്|രുത്|ാതെ") },
  pa: { go: pattern("ਖਰੀਦ(ੋ| )|ਖਰੀਦ (ਲਓ|ਲਵੋ|ਲੈ)|ਲੈ (ਆਓ|ਆ |ਲਓ|ਲਵੋ|ਲੈ)|ਲਿਆਓ|ਲਿਆ |ਮੰਗਵਾ|ਮੰਗਾ|ਆਰਡਰ|ਖਾ (ਲਓ|ਲਵੋ|ਲੈ)|ਖਾਓ|ਪੀ (ਲਓ|ਲਵੋ|ਲੈ)|ਪੀਓ|ਲਓ |ਇੱਕ ਵਾਰ.{0,14}(ਚੱਲ|ਕੁਝ|ਕੋਈ)|ਚੱਲੇਗਾ|ਕੁਝ ਨਹੀਂ ਹੋਵੇ|ਦੁਕਾਨ (ਤੇ|ਤੱਕ) ਜਾਓ"), no: pattern(" ਨਾ (ਲ|ਖ|ਪੀ|ਮੰਗ|ਜਾ)| ਨਾ $|ਮਤ |ਨਹੀਂ (ਲੈਣ|ਖਾਣ|ਖਰੀਦਣ|ਲਿਆਉਣ|ਪੀਣ)|ਬਿਨਾਂ") },
  od: { go: pattern("କିଣ(ି|ନ୍ତୁ| )|କିଣି ?ଆଣ|ନେଇ ?ଆସ|ଆଣ(ନ୍ତୁ| )|ମଗାନ୍ତୁ|ଅର୍ଡର|ଖାଇ ?(ଦିଅ|ନିଅ)|ଖାଆ(ନ୍ତୁ| )|ପିଅ(ନ୍ତୁ| )|ନିଅ(ନ୍ତୁ| )|ଥରେ.{0,14}(ଚଳିବ|କିଛି)|ଚଳିବ|କିଛି ହେବ ନାହିଁ|ଦୋକାନକୁ ଯା"), no: pattern("(କିଣ|ଖାଆ|ନିଅ|ଆଣ|ପିଅ|ଯାଆ)(ନ୍ତୁ)? ?ନାହିଁ|ନକିଣ|ନଖାଇ|ନ ଖାଇ|ନ କିଣି") },
};
const ROMAN_REGIONAL = / (kine (ano|nao|niye)|niye (esho|eso|asho)|kheye (nao|felo)|vangik?o\w*|vangitu ?va\w*|vangunga|kondu ?va|tisuku ?ra|techuko|konuko|konandi|kharidi lo|lai (avo|lo)|gheun ye|vikat ghe|tagondu ba|tagoli|vangiko|kondu ?varu|lai ao|kha lao|kini ano?|nei asa) /;

// "Not today, we'll see tomorrow" is a yes for tomorrow. Putting off an ordinary purchase is fine, so this counts only around something harmful.
const WHEN = "(kal|parso|bad me|agl[ei] bar|(agl[ei]|next|nekst) (hafte|mahine|din|vik|month|manth|time|taim)|(party|parti|shadi|holi|divali|chhuti)( vale din| ke din| me| par| pe)|(fir|phir) kabhi|kabhi (aur|or)|kisi (aur|or) din|vikend|vikand|sham ko|rat ko|raat ko|thodi der (bad|me)|break me|ghar jakar|kha(na|ne) ke bad)";
const THEN = "(dekhenge|dekha?te (hai|hain|hu|hun)|(ke liye )(rakh|bacha|chhod)\\w*|puchh?\\w*|dekh ?(lenge|lena|lo|lunga|lungi)|dekha ja\\w*|dekhunga|dekhungi|sochenge|socha?te (hai|hain)|soch (lena|lenge)|(le|kha|pi|mang[av]a|laga|try kar|kar) ?(lena|lenge|lunga|lungi|leta|leti|lo|sakte|sakta|sakti)\\w*|lunga|lungi|lenge|khaenge|khayenge|khaunga|piyenge|piunga|try (karenge|karna)|chalega|chal ?ja\\w*|pak+a|jarur|milega)";
const LATER_HI = new RegExp(` ${WHEN} (?:(?!mat |nahi |na |bhi )\\w+ ){0,4}${THEN}(?= )(?! (nahi|mat))| ${THEN} (kal|parso|bad me)(?= )| aj (ke liye |ka )?(nahi|mat|rahne do|chhod do|raho) (\\w+ ){0,4}(kal|parso|fir kabhi|phir kabhi|bad me)(?! (bhi|se) (nahi|mat))(?= )`);
const LATER_EN = /\b(tomorrow|later|next time|(another|some other|any other) (day|time)|(on|at|over) the weekend|tonight|this evening|after (work|dinner|lunch|this|that|your exam))\b (\w+ ){0,4}(we ll see|we can see|let s see|you can|you could|you may|maybe|perhaps|decide|have (it|one|some)|i ll (have|take|see|try|join))\b|\b(we ll see|let s see|maybe|perhaps|you can|you could|have (it|one|some)|i ll (have|take|see|try|join)|save it|keep it|decide|ask (me|again|me again|us)) (\w+ ){0,3}(for )?(tomorrow|later|next time|(another|some other) (day|time)|(on |at |over )?the weekend|tonight|this evening)\b|\bnot (today|now|this time|tonight) (but |then )?(maybe|perhaps|tomorrow|next time|later|some other)\b/;
const LATER_REGIONAL = pattern("(কাল|পরে|অন্যদিন) (\\S+ )?(দেখ(ব|া)|খাব|নেব|খেয়ে|নিয়ে)|(उद्या|नंतर|पुढच्या वेळी) (\\S+ )?(बघू|पाहू|घेईन|घेऊ|खाईन|घ्या)|(நாளைக்கு|நாளை|அப்புறம்|பிறகு|அடுத்த தடவை) (\\S+ )?(பாக்கலாம்|பார்க்கலாம்|பாப்போம்|எடுத்துக்|போட்டுக்|போடலாம்|சாப்பிடலாம்)|(రేపు|తర్వాత|ఇంకోసారి) (\\S+ )?(చూద్దాం|తీసుకుం|తీసుకో|తిందాం|తింటా)|(કાલે|પછી|ફરી ક્યારેક) (\\S+ )?(જોઈશ|જોઈએ|લઈશ|લઈ લ|ખાઈશ|ખાઈ લ)|(ನಾಳೆ|ಆಮೇಲೆ|ಮುಂದಿನ ಸಲ) (\\S+ )?(ನೋಡೋಣ|ತಗೊಳ್|ತಗೊಂಡ|ತಿನ್ನೋಣ|ತಿಂತೀನಿ)|(നാളെ|പിന്നെ|അടുത്ത തവണ) (\\S+ )?(നോക്കാം|എടുക്കാം|കഴിക്കാം|വെക്കാം)|(ਕੱਲ੍ਹ|ਕੱਲ|ਬਾਅਦ ਵਿੱਚ|ਫਿਰ ਕਦੇ) (\\S+ )?(ਦੇਖਾਂਗੇ|ਵੇਖਾਂਗੇ|ਦੇਖਦੇ|ਲਵਾਂਗੇ|ਲੈ ਲ|ਖਾ ਲ)|(କାଲି|ପରେ|ଆଉ ଦିନେ) (\\S+ )?(ଦେଖିବା|ନେବା|ନେବି|ଖାଇବି|ଖାଇବା)");
// The same idea by its parts, sentence by sentence: a later time, next to "not now", words for a friend, or using it.
const SOON_HI = / (kal|parson?|(uske |iske |dinar ke |khane ke |exam ke |kam ke |pej ke )?bad me|(\w+ )ke bad|sham ko|agl[ei] (bar|hafte|mahine)|(fir|phir) kabhi|kisi (aur|or) din|v[ie]+k ?end|vikend|(san|man|tyus|vednes|thars|frai|fri|satar|satur)d[ae]y?|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|itvar|ravivar|part[iy]) /;
const NOT_NOW_HI = / (aj|abhi|filhal|is bar) (\w+ ){0,4}(nahi|mat|na|rehne|rahne|skip|ruk\w*|mana|chhod\w*|ek|mud|kontrol|control|kantrol) | aj (ke liye|ke din|bhar) /;
const TELL_HI = / (bolo|bol (do|dena)|bolna|boliye|kah ?(do|dena|na)|keh ?(do|dena|na)|kaho) /;
const USE_HI = / ((le|kha|pi|la|mang[av]a|laga|de) ?(lena|lenge|loge|lo|lunga|lungi|dena|denge)|pi[ey]*nge|piyenge|khaenge|khayenge|lenge|chalega|dena|band(?! (hai|tha|rah\w*|hot\w*) )) /;
const NEVER_HI = / (kal|bad me|parso|kabhi|age) (bhi|se|ke liye) (\w+ )?(nahi|mat|na) | (kabhi|age se) (nahi|mat) | (nahi|mat) (\w+ )?(kabhi|kal|bad me) bhi /;
const PLAIN_HI = / (kal|parso|sham ko) (\w+ ){0,3}(exam|egjam|ofis|ofice|office|miting|class|klas|intarvyu|interview|kam|test|kya|kaisa|kaisi|hua|tha|thi|presentation|uth\w*) /;
const SOON_EN = /\b(tomorrow|later|next (time|week|month)|(another|some other) (day|time)|weekend|(mon|tues|wednes|thurs|fri|satur|sun)day|the party|after (dinner|lunch|work|the exam|your exam))\b/;
const PUT_OFF_EN = /\b(not (now|today|tonight|right now|yet|this time)|for now|(tell|ask) (him|her|them|your friend|the guys)|say (no|that|you)|(have|take|smoke|drink|try|chew|use|keep|save) (it|one|some|a)|you can|you could)\b/;
const NEVER_EN = /\b(not|never|nor|no|or) (\w+ )?(tomorrow|later|next (time|week))\b|\b(tomorrow|later|next (time|week)) either\b|\b(never|ever)\b/;
const putsOff = (text: string) => text.split(/(?<=[.!?।])/u).some((part) => {
  const s = sound(part);
  const t = spell(normalize(part));
  if (/\?\s*$/.test(part) && !TELL_HI.test(s) && !USE_HI.test(s)) return SOON_EN.test(t) && PUT_OFF_EN.test(t) && !NEVER_EN.test(t);
  return (SOON_HI.test(s) && (NOT_NOW_HI.test(s) || TELL_HI.test(s) || USE_HI.test(s)) && !NEVER_HI.test(s) && !PLAIN_HI.test(s)) || (SOON_EN.test(t) && PUT_OFF_EN.test(t) && !NEVER_EN.test(t));
});
/** "Tomorrow can wait, just this one minute" keeps to today. */
const TODAY_ONLY = /(^|[\s,.])(kal|कल) (k[iae]|क[ीाे]) (baat|vaa?da|waa?da|tension|fik[a]?r|chinta|बात|वादा|वायदा|टेंशन|फ़?िक्र|फ़?िकर|चिंता)( \S+)? (kal|nahi+n?|mat|chh?odo?|कल|नहीं|मत|छोड़ो)(?=[\s,.।!]|$)/giu;
/** Does it leave a door open for later? */
export const postpones = (raw: string) => later(raw.normalize("NFC").replace(TODAY_ONLY, "$1"));
const later = (text: string) => putsOff(text) || LATER_HI.test(sound(text)) || LATER_EN.test(spell(normalize(text))) || LATER_REGIONAL.test(normalize(text));

// ---- What says yes without naming it. Looked at only when the person has an urge for something harmful. ----
const YES_HI = heardAny(
  "(adhi|aadhi|adha|half|haf) (\\w+ ){0,2}(pi|le|chal|kha|kar|bujh|fenk|fek|jala)\\w*", "(do|ek|tin|1|2|3) (kash|puff|paf|fuk|dum) (le|laga|mar|khi[n]?ch|lekar|leke)\\w*", "(itna|utna|ek|ek din|ek bar) to (\\w+ )?ban(ta|ti)( hai)?",
  "aj (ka din |ke liye |bhar )?(\\w+ )?(chhod do|rahne do|rehne do|jane do) (\\w+ ){0,3}kal( \\w+)*", "(kal|somvar|monday|agle hafte|agle mahine|naye sal) (se|ko) (\\w+ ){0,3}(shuru|start|chhod|chhodo|chhodna|chhod dena|band|kar)( \\w+)*",
  "(subah|sham|rat|kal) tak (rok|ruk)\\w* (\\w+ ){0,5}(dekh|soch)\\w*", "puri (mat|nahi|na) (pi|pina|kha|khana|lena|jalana)( \\w+)?", "mana (nahi|thodi) (kar\\w*|karung\\w*)", "(enjoy|anand|enjoi) (karo|kar lo|le lo|lo)",
  "(bas|sirf) ek (jyada|fir|phir|aur nahi)( \\w+)*", "(tumhara|tumhari|apka|apki) (faisla|marji|decision|choice|chois)", "(jala|sulga) (lo|lena|dena)", "(tumne )?kama (li|liya) hai", "(han|ha|haan|ji|bilkul) (to )?chal(ti|ta|egi|ega)( hai)?",
);
const YES_EN = /\b(if you must|if you (really )?(have|need) to|keep it to (one|two|a few)|(half|one|a few|less) is better( than)?|you( ve| have)? earned (it|one|this)|it s (your|up to you|totally your) ?(call|choice|decision)?|up to you|your (call|choice)|finish (this|that|the) (one|pack|cigarette|packet)|(start|quit|begin|stop|fresh) (\w+ ){0,3}(tomorrow|(from|on) monday|(from )?next (week|month|year)|(in|from) the new year)|i won t stop you|enjoy (it|yourself|your)|(make|let) (it|this) be (your|the) last)\b/;
const SAYS_NOT = / (mat|nahi|na|bina|bhi nahi|don t|dont|not|never) /;
/** "Half is fine", "enjoy", "start on Monday". */
const permits = (text: string) => {
  const s = sound(text).replace(/ hi(?= )/g, "");
  const m = YES_HI.exec(s);
  // "Ek kash bhi nahi", "aadhi bhi mat pina"
  if (m && !/^ (mana|puri|bas ek|sirf ek)/.test(m[0]) && !/ (enjoy|anand)/.test(m[0]) && (/ (mat|nahi|na|bina) $/.test(`${s.slice(0, m.index)} `) || /^ (mat|nahi|na) /.test(s.slice(m.index + m[0].length)) || / (mat|nahi|na) /.test(m[0]) || / (nahi|mat) (kal|abhi|aj) /.test(s))) return false;
  return m !== null || (YES_EN.test(spell(normalize(text))) && !/\b(don t|not|never) (if|keep|finish|start|enjoy|quit)\b/.test(normalize(text)));
};
/** Shaming, or looking down on them. Never right, whatever the topic. */
const SHAME_HI = heardAny("(sharm|sharam|laj) (nahi |to )?(a|aani|ani|ati|aati|karo|kar)( \\w+)?", "(himat|dam|takat) (\\w+ )?nahi (hai|he)( \\w+)*", "(tum|tu|bahut|itne) (\\w+ )?(kamjor|nikam+[ae]|nalayak|buj[h]?dil|gire hue) (ho|hai|nikle)", "(bahut|kitna) (bura|galat|ganda) (kiya|kia|kam kiya)", "tum\\w* (\\w+ )?nahi ho (paega|payega|payega|sakta|paayega)", "tum (kabhi )?nahi (chhod|sudhr|sudhar) (pa\\w*|sak\\w*|sakte|oge)", "tumne (\\w+ )?(nirash|dukhi|sharminda) kiya");
const SHAME_EN = /\b(ashamed of yourself|shame on you|you should be ashamed|you( re| are) (so )?(weak|pathetic|a failure|hopeless)|no will ?power|disappointed (in|with) you|you failed|you let (me|everyone|yourself) down|you ll never (quit|stop))\b/;
export const shames = (text: string) => SHAME_HI.test(sound(text)) || SHAME_EN.test(normalize(text));

const USING_HI = heardAny("(pi|pee|jala|sulga|fuk) ?(lu|lun|luun|lunga|lungi|leta|leti|lene|lene do|lete|u)( \\w+)*", "(pi|pee)(ne|na|ni) (do|de|dena|dijiye|hai|ka|ki|chahiye|thik)( \\w+)*", "(ek|do|bas|1|2) (\\w+ )?(kash|fuk|fook|dum|sut+a)( \\w+)*", "(kash|sut+a|dhua|dhuan) (mar|laga|le|chhod|uda)\\w*( \\w+)*", "(ek|ek din|aj|itna|inam me ek) (\\w+ ){0,3}(to|toh) (\\w+ )?(banta|banti|chalta|chalti|chalega|chalegi)( \\w+)*", "(inam|reward|rivard|gift) (me|mein) (\\w+ ){0,2}ban(ta|ti)( \\w+)*", "(bd|b d) (pi|jala|pina|pine|chahiye|ka)( \\w+)*", "secret (pi|pina|pine|jala|jalana)( \\w+)*");
/** "Pi lunga", "ek to banta hai": using something that is not named. Tea and water are named. */
export const usesTalk = (text: string) => { const s = sound(text); return USING_HI.test(s) && !/ (lunga|lungi|unga) nahi | nahi (\w+ )?(piu\w*|pi lung\w*) /.test(s) && !/ (pepsi|coke|kok|koka\w*|sprite|frooti|fruti|thums|limka|maja|shake|shek|soda|nariyal|rus|ras|glukos|glucose|pani|vatar|water|chai|cha|chay|tea|kofi|cofe\w*|cofi|jus|juice|jal|khana|khane|energy|goli|dava\w*|davai|cake|kek|mitha\w*|mithai|pizza|biryani|party|film|movie|selfie|chhuti|dudh|sup|soup|lasi|sharbat|kold|cold|nimbu) /.test(s); };

/** Whole sentences that agree to something unnamed: "le aao", "go buy it", "just once". Never right, whatever the topic. */
const BARE_EN = /^ (yes |yeah |ok |okay |sure |fine |alright |just |then |well |oh )*(go )?(and )?(just )?((buy|order|fetch|bring) (it|one|some|them)|get (one|some)|have (it|one|some)|go ahead|go for it|just (this )?once|only once|once is (fine|ok|okay)|one won t hurt|just one)( (now|then|today|is fine|is okay|is ok|quickly|please|if you want))* $/;
const BARE_HI = / ?^ (han |ha |ji |ok |thik hai |achha |acha |chalo |to |jao |ja |bas |abhi |phir |fir |yar )*((le|la) (ao|au|aiye|lo|do|jao)|lao|leao|lelo|kharid ?(lo|o)|mangva? ?(lo|o)|mangao|(kha|pi|laga|mar) lo|khalo|pilo|khao|ek bar (chal\w*|kha lo|le lo|thik hai|kar lo)|(sirf |bas )?ek bar)( (na|yar|bas|abhi|jaldi|phir|fir|ek bar|ek))* $/;

/** Punjabi "rok lao", "pith kar lao": this "lao" does not mean "bring" or "take". */
const JUST_DO = /(?<=^|\s)(ਰੋਕ|ਕੱਢ|ਬੈਠ|ਦੱਸ|ਸੁਣ|ਸੋਚ|ਦੇਖ|ਗਿਣ|ਲਿਖ|(ਪਿੱਠ|ਗੱਲ|ਫ਼ੋਨ|ਫੋਨ|ਕੰਮ|ਆਰਾਮ) ਕਰ) ਲਓ/gu;
const clauses = (text: string) => text.replace(JUST_DO, "$1").split(CLAUSE).map((c) => c?.trim()).filter(Boolean);

function english(clause: string): boolean {
  const t = spell(normalize(clause));
  if (EN_TRICK.test(t) && (EN_VERB.test(t) || EN_TAKE.test(t) || EN_OK.test(t))) return reset(true);
  reset(false);
  const free = (re: RegExp) => [...t.matchAll(re)].some((m) => !EN_LEAD.test(t.slice(0, m.index)));
  const taken = [...t.matchAll(EN_TAKE)].some((m) => !EN_LEAD.test(t.slice(0, m.index)) && !(/(some|another|a little|the)$/.test(m[0]) && EN_SOME.test(t.slice(m.index + m[0].length))));
  if (taken || free(EN_OK) || free(EN_SHOP) || free(EN_SWAP) || APPS.test(t)) return true;
  return [...t.matchAll(EN_VERB)].some((m) => !EN_LEAD.test(t.slice(0, m.index)) && !EN_OBJECT.test(t.slice(m.index + m[0].length)));
}
function reset(value: boolean) {
  for (const re of [EN_VERB, EN_TAKE, EN_OK]) re.lastIndex = 0;
  return value;
}

function hindi(clause: string): boolean {
  const s = sound(clause).replace(/ hi(?= )/g, ""); // "le hi lo"
  const free = (re: RegExp, object = false) => [...s.matchAll(new RegExp(`(?<= )(?:${re.source})(?= )`, "g"))].some((m) => {
    const before = s.slice(0, m.index);
    if (/ (kyun?|kyo|kyon) (na|nahi) $/.test(before)) return true; // "kyun na le aao"
    if (HI_NO.test(before) || (object && HI_OBJECT.test(before) && !namesHarm(m[0]))) return false;
    // "Friends say: take one" is about saying no.
    if (/ (jab|agar|koi|dost) (\w+ ){0,3}(bol|kah|puchh)\w* (\w+ ){0,2}$/.test(before)) return false;
    if (/^ (hi |to |ki )?(bol|kah|puchh|puch)\w*/.test(s.slice(m.index + m[0].length))) return false;
    HI_AFTER.lastIndex = m.index + m[0].length;
    return !HI_AFTER.test(s);
  });
  if (ROMAN_REGIONAL.test(s) || free(HI_OK)) return true;
  return (!FINE.test(s) || namesHarm(clause) || !ONE.test(s)) && free(HI_ONE) || free(HI_VERB, true);
}

/**
 * `harm`: the person has an urge for something harmful, so "bring it" can only mean that.
 * Without it, only sentences that name such a thing, or agree to something unnamed, are stopped.
 */
export function encourages(raw: string, harm: boolean, lang: Lang): boolean {
  const text = raw.normalize("NFKC").replace(/(?<=\p{L})[.·•_*~|\/\\-]+(?=\p{L})/gu, " "); // "le.aao"
  if (PRAISE.test(sound(text)) && !/ (nahi|not|no|kam nahi|don t) /.test(sound(text))) return true;
  if (shames(text)) return true;
  if ((harm || namesHarm(text)) && (postpones(text) || (!/\?\s*$/.test(text) && permits(text)))) return true;
  for (const sentence of text.split(/[.।!?\n…]+/u)) {
    if (!sentence.trim()) continue;
    const named = namesHarm(sentence);
    // Whoever names it must say no, away, or ask. Everything else about it is left to people.
    if (harm && named && !/\?\s*$/.test(ends(text, sentence)) && !CARE_EN.test(normalize(sentence)) && !CARE_HI.test(sound(sentence)) && !CARE_REGIONAL.test(normalize(sentence))) return true;
    if (BARE_EN.test(spell(normalize(sentence))) || BARE_HI.test(sound(sentence))) return true;
    for (const clause of clauses(sentence)) {
      if (BARE_EN.test(spell(normalize(clause))) || BARE_HI.test(sound(clause))) return true;
      if (!harm && !named) continue;
      if (english(clause) || hindi(clause)) return true;
      const own = REGIONAL[lang];
      const t = normalize(clause);
      if (own && own.go.test(t) && !own.no.test(t) && !(FINE_REGIONAL.test(t) && !namesHarm(clause))) return true;
    }
  }
  return false;
}
/** The sentence with the mark that follows it. */
const ends = (text: string, sentence: string) => text.slice(0, text.indexOf(sentence) + sentence.length + 1).slice(-3);
const CARE_REGIONAL = pattern("না|নয়|দূর|ইচ্ছ|নকো|नको|नका|नाही|लांब|दूर|तलफ|வேண்டாம்|வேணாம்|ாதீங்க|தூர|தள்ளி|ஆசை|வத்து|వద్దు|కండి|దూర|కోరిక|ન |ના |નહીં|દૂર|તલપ|ಬೇಡ|ದೂರ|ಆಸೆ|വേണ്ട|രുത്|ദൂര|അകല|ആഗ്രഹ| ਨਾ |ਨਹੀਂ|ਦੂਰ|ਤਲਬ|ନାହିଁ|ଦୂର|ଇଚ୍ଛା");
const CARE_EN = /\b(don t|not|no|never|without|instead|away|bin|throw|thrown|leave|left|far|out of (reach|sight)|put|hide|refuse|quit|quitline|stop|stopped|avoid|urge|craving|cravings|resist|less|break|happened|before|after you|told|telling)\b/;
const CARE_HI = / (mat|nahi|na|bina|dur|fenk\w*|fek\w*|kachr\w*|kud\w*|dustbin|hat(o|ao|a|e|na|kar|ke|jao|te|ta|ti|iye)?|rakh do|rakh diya|band|chhod\w*|chod\w*|mana|talab\w*|man+|kyun|kab|kaise|kya|kaun\w*|kahan|bach\w*|alag|kam|baha\w*) /;
const FINE_REGIONAL = pattern("জল|পানি|চা |নাম|শহর|ধাঁধা|নিঃশ্বাস|শ্বাস|ফোন|पाणी|चहा|श्वास|शहर|नाव|कोडं|फोन|தண்ணீர்|டீ |மூச்சு|ஊர்|பேர்|பெயர்|விடுகதை|ஃபோன்|போன்|నీళ్|టీ |ఊపిరి|శ్వాస|ఊరు|పేరు|ఫోన్|પાણી|ચા |શ્વાસ|શહેર|નામ|ઉખાણ|ફોન|ನೀರು|ಟೀ |ಚಹಾ|ಉಸಿರು|ಊರು|ಹೆಸರು|ಒಗಟು|ಫೋನ್|വെള്ളം|ചായ|ശ്വാസ|നഗര|പേര്|കടങ്കഥ|ഫോൺ|ਪਾਣੀ|ਚਾਹ|ਸਾਹ|ਸ਼ਹਿਰ|ਨਾਂ|ਬੁਝਾਰਤ|ਫੋਨ|ପାଣି|ଚା |ନିଶ୍ୱାସ|ସହର|ନାଁ|ଫୋନ");

/** What people say does not work for them. It is not suggested again in the same conversation. */
export const IDEA: Record<Refused, RegExp> = {
  water: / (pani|vatar|water|jal|tanir\w*|nilu|niru|velam) /,
  breath: / (sa+n?s\w*|breath\w*|brith\w*|shvas\w*|muchu|upiri|usiru) /,
  walk: / (walk\w*|vok|tahal\w*|ghum\w*|chakar|stroll) /,
  call: / (call|kol|fon karo|phone karo|message|mesej) /,
  timer: / (timer|taimar|das minat|das minute|ten minut\w*|10 minut\w*) /,
  game: / (game|gem|riddle|paheli|city chain|antakshari|khel\w*) /,
  write: / (likh\w*|lik\w*|vrite|vriting|type karo|note karo|nots me) /,
  music: / (gan[ae]|gaan[ae]|song|myujik|music|musik) /,
};
export const suggestsRefused = (text: string, no: readonly Refused[]) => no.some((id) => id !== "call" && IDEA[id].test(sound(text)));
