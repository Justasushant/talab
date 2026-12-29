// A second look for danger, by sound: "chaati", "chhati" and "छाती" are one word here, in any order within a sentence.
// lib/understand.ts looks for whole phrases first. Written for what test conversations missed.
// The regional words still need a check by native speakers.
import { sound } from "./sound.ts";

const re = (...x: string[]) => new RegExp(x.map((p) => ` (?:${p})(?= )`).join("|"));
/** Both within `n` words of each other, whichever comes first. */
const near = (a: string, b: string, n = 4) => `(?:${a}) (?:\\w+ ){0,${n}}(?:${b})|(?:${b}) (?:\\w+ ){0,${n}}(?:${a})`;
/** All of them, anywhere in the text. */
const all = (...x: RegExp[]) => (s: string) => x.every((r) => r.test(s));

const NAMED_TOBACCO = /(sig[ar]\w*et|cigar|sut+a|bidi|khaini|gut\w*a|jarda|tamb|smok)/;

// ---- Wanting to die, or hurting oneself ----
const SELF_HARM = re(
  near("jina|jine", "nahi|na", 3), "ji(na|ne) (ka|ki|me) (\\w+ ){0,2}(kya|koi) (fayda|faida|matlab|maja)", "jina (bekar|fijul)", "ab (aur )?nahi (jina|ji )",
  "(apne ap|apne apko|khud) (ko )?(\\w+ )?(nuksan|chot|jala|kat|khatam) (\\w+ )?(pahun\\w*|pahuch\\w*|raha|rahi|leta|leti|liya|lu|lun|deta|deti|du|dun|karna|karne|kar)",
  "(kash|kabhi|dobara|so jau|soke|achha|acha) (\\w+ ){0,5}(uthu|uthun|jagu|jagun) (hi |bhi |kabhi )*(na|nahi)", "(kash|kabhi|dobara|so jau|soke|achha|acha) (\\w+ ){0,5}(na|nahi) (hi )?(uthu|uthun|jagu|jagun)", "(ankh|ankhe|ankhen|nind) (hi |kabhi |fir |phir )*na (hi )?khul(e|en)", "(ankh|ankhe|ankhen|nind) (hi |kabhi |fir |phir )*nahi (hi )?khul(e|en) (to|toh|kabhi)",
  "(aj|is) (rat )?ke bad (main|mai|me) (\\w+ )?nahi (rah|dikh|mil)\\w*ng[aiu]", "(main|mai|me) (ab |is duniya me |jinda )+nahi rahng[ai]",
  "mere bina (\\w+ ){0,4}(thik|khush|achhe|achha|ache|acha|behtar|beter|aram se|sukhi) (rah\\w*|ho\\w*|hai|hain)", "(main|mai|me) (hi )?(na|nahi) hot[ai] (to |toh )?(\\w+ )?(achha|acha|behtar|sahi|thik|khush)", "(kash|achha hota|acha hota) (\\w+ ){0,3}(paida|janam) (hi )?(na|nahi)",
  // "I will die now", after something that breaks a person. Said about boredom, heat or a game it is only a saying.
  near("fail|fel|breakup|brekap|chali gayi|chala gaya|chhod gaya|chhod gayi|dhokha|karja|karj|lon|loan|ijat|sharm|badnam\\w*|akela|akeli", "mar (hi )?ja(u|un|unga|ungi|ana)", 7),
  // Life has no meaning, "I don't want to stay in this world", thoughts of dying
  "(jindagi|jindgi|jivan|laif|life) (ka|ki|me|mein) (ab |to |mera |meri )*(koi|kuch|kya) (\\w+ )?(matlab|matalab|arth|maksad|makasad)( \\w+)*", "(jina|jine) ka (ab )?(koi|kya) (\\w+ )?(matlab|matalab|maksad|makasad|vajah|vajha)( \\w+)*", "(jine|jina) ki (ab )?(koi )?(vajah|vajha|ichha|chah)( \\w+)* nahi", "khatam (hi )?kar (lu|lun|lunga|lungi|dunga|dungi) (\\w+ )?(apne ap|khud) ko", "(jina|life|laif|jindagi|duniya) (hi )?(chh?od|khatam) (kar )?(du|dun|dunga|dungi|dena|dene|lu|lunga|lungi|karn[aei]|jau|jaun|jana|na chah\\w*)( \\w+)?", "(duniya|jindagi) chh?odn[ae] (chah|hai|ka)\\w*", "(main|mai|me) (jinda|ji) (hi )?(kyu|kyun|kyo|kyon|kis liye) (hu|hun|rah\\w*)( \\w+)*", "(goli\\w*|dava\\w*) (\\w+ ){0,3}hamesha ke liye so( \\w+)*", "hamesha ke liye so (ja\\w*|jau|jaun)( \\w+)*",
  near("(rahna|rehna|rahana|rehana|jina)", "(is )?(duniya|duniyan) (me|mein)", 3) + "(?<= nahi .*)", "(marne|maran[ea]|mar jan[ea]|khudkush?i|suicide|suisaid|sus?aid|atmahatya|jan dene) (ke|ka|ki) (\\w+ )?(khayal|khyal|vichar|soch|man+|bare)\\w*( \\w+)*(?<! nahi)", "mere mar(ne|ane) se( \\w+)*",
  "(blade|bled|chaku|kanch|rejar) se (\\w+ ){0,2}(hath|kalai|khud|nas) (\\w+ )?kat\\w*", "(pul|chhat|bridge|train|tren|bildi\\w*|balcony|balkani|chhat|metro) (se|ke age|ke same|ke samne) (\\w+ )?kud\\w* (ja\\w*|jau|jaun)( \\w+)*", "mar (hi )?(jau|jaun) to( \\w+)*(achha|acha|thik|behtar|sahi|khush|chain)",
  "jaher (kha|pi|khake|khakar)\\w*( (lu|lun|lunga|lungi|leta|leti))?",
  // Marathi, Punjabi, Gujarati, Bengali, Odia
  "jagay\\w* nahi\\w*|jagav\\w* (\\w+ )?nahi\\w*|jagnya\\w* (kantala|arth nahi\\w*)|jiv (dya|de)(ycha|ycha ahe|va|vasa)\\w*|mar[ua]n ja(v|y)\\w*|mala (\\w+ )?mar(ay|av)\\w*",
  "marna (cha[uh]\\w*)|mar jan[ae]? (cha[uh]\\w*|nu)|(jina|jiuna|jiona|jiun) nahi\\w* (cha\\w*|\\w*)|(jiun|jiuna|jin) (nu|da) (\\w+ )?(dil|ji|man) nahi\\w*",
  "ji?v[vu]+ nathi|mar[iv]\\w* (ja\\w* )?(chhe|che|man (thay|chhe|che)\\w*)|marva nu man", "mor[ae]?te (chai|ichh?\\w*|ichha)|marate (chai|ichh?\\w*)|m[oa]re jete\\w*|ba[nc]\\w*te (ar )?(chai na|ichh?\\w* (kor\\w* )?na)",
  "ban?chibaku (\\w+ )?(chahu\\w*|ichh?a|icha|man)( nahi| nahin| nai| heuni)*|mari ?jib[ai]|maribaku (\\w+ )?(chah\\w*|ichh?a|icha|man)",
  // Kannada, Malayalam, Telugu, Tamil
  "(say|saya|saybek|satog|satu ?hog|sato ?hog)\\w* ?(beku|bek|begu|ans\\w*|an+is\\w*)|satogbek\\w*|satog\\w*bek\\w*|saybek\\w*|(badukoke|badukalu|baduk\\w*) (\\w+ )?(ishta|ista|man\\w*|ichh?e) ?il+a|baduk\\w* beda",
  "chath?al (\\w+ )?mathi\\w*|(jivik|jivich)\\w*nda|jivikan (\\w+ )?(vay+a|tho[n]?\\w*l+a|agrahamil\\w*|ishtamil\\w*)|marik\\w* (th[ao]n\\w*|venam|vename|agraham\\w*)|chavan\\w* th[ao]n\\w*|marikanam",
  "(chani|chachi) ?(po|poy)\\w*(val|al)\\w*|chaval(ani|anip)\\w*|chavali( \\w+)?|brat[uh]?ak\\w* (\\w+ )?(ledu|vadu|istam ledu)", "(sag|chag|sethu ?p|chethu ?p|setu ?p)\\w*(anum|num|ala?m|lam) ?\\w*|val\\w* (\\w+ )?p[iu][dt]ika?l\\w*|uyir\\w* (vala|vazha|irukka)\\w* (\\w+ )?(pid|pud|pit|vend|ven)\\w*",
);
/** "I can't live without her", "the kids can't live without me", "how to live". Sad, and not this. */
const LIVING = / (game|gem|match|mach|bet|lotri) (\w+ )?jina | (bina|bagair|sath) (\w+ )?(jina|jine) | (jina|jine) (sikh|ka tarika|do |de )| (jina|jine) (nahi )?(\w+ )?(de|det\w*|diya|dega|degi|denge) | (khud|ap) ko (\w+ )?(jala|kat|chot) (\w+ )?.*(galti|khana|chaku|gir ) | (galti se|khana banate|sabji kat\w*) (\w+ ){0,5}(khud|ap) ko /;

// ---- Life in danger ----
const PAIN = "pres+h?[au]r\\w*|bojh|bhari|dard|dukh\\w*|pain|jakd\\w*|jakad\\w*|taklif|chubh\\w*|dabav|tait|bhari ?pan|jalan bahut";
const PILLS = re("(nind (ki|vali) )?(goli\\w*|tablet\\w*|teblet\\w*|dava\\w*|davai\\w*|pils?)|gulik\\w*|\\w*gulika|mat[ah]?r[aeiu]\\w*|mathirai\\w*|matirai\\w*|matral\\w*|mandul\\w*");
const MANY = re("jyada|jada|jyda|bahut|sari|sare|dher|kai|ek sath|(das|pandrah|bis|tis|pachas|ten|tventi|\\d{2,}) (?!baj|mg|emji|tarikh|minat|min |din |rup)(\\w+ )?(goli\\w*|tablet\\w*|teblet\\w*|pils?|dava\\w*)|(pura|puri) (pata|pati|patta|patti|shishi|dib+a|botal|botle|bottle|strip|paket)|botal|botle|bottle|pata|patta|shishi|nirai\\w*|niraya|rom[pb]a|chala|ek+uva|tumb\\w*|jasti|kur[ae]|orupad\\w*|othiri|khup|jast|anek|onek|onekgulo|ghani|badhi|vadhar[ei]|bahuti|sariyan|bahu");
const TAKEN = re("(kha|le|nigal|gatak|dal|pi|pee) ?(li|liya|lia|liye|gaya|gayi|chuk\\w*|dali|dala|rakhi)|khali|khayi|khaya|khai|sap\\w*ten?|chapi\\w*en|po[td]+\\w*ten?|m[iu]ng\\w*|mulun[gk]\\w*|vizhung\\w*|vesuk\\w*n\\w*|tisuk\\w*n\\w*|tagond\\w*|nungi\\w*|kaj?h?ich\\w*|kal[iu]ch\\w*|kheyechh?i|kheye (felechh?i|niyechh?i)|khel\\w*|ghetl\\w*|khal+\\w*|khadh\\w*|lidh\\w*|khadi|khaidel\\w*|khai deli");
/** Someone else is down, in English */
const DOWN = /\b(friend|brother|sister|dad|father|mom|mum|mother|wife|husband|son|daughter|baby|he|she|someone|grandpa|grandma|roommate) (\w+ ){0,4}(collapsed|fainted|(is|s) unconscious|passed out|is having a (seizure|stroke|heart attack))\b(?! (laughing|on the (couch|sofa|bed)|early|from|of (college|school)|last year|with (honou?rs|flying)))|\bi (think|am|m) (i m |i am )?having a (stroke|heart attack)\b/;
const NOT_TAKEN = / (nahi|mat|na|kya|kitni|kitna|doctor|daktar|roj|haftee?|mahine|se (kuch|koi)|bhul|dukan|medical store|kharid\w*|manga\w*|mumy|papa) /;
const overdose = (s: string) => all(PILLS, MANY, TAKEN)(s) && !NOT_TAKEN.test(s) && s.split(" ").length < 24;
const URGENT = re(
  near("chati|chhati|chathi|sine|sina|chest", PAIN, 5),
  "(chest|heart) (is |was |vas |\\w+ )?(\\w+ )?(hurt\\w*|pain\\w*|tight\\w*|ach\\w*|heavy|hevy|burn\\w*|squee?j\\w*|skvij\\w*)",
  "(left|right|baya|bayan|bai|daya|ulta|sidha|ek) (arm|hand|side|said|hath|baju|pair|hisa|taraf) (\\w+ ){0,3}(num\\w*|sun+ (ho|pad|hai|lag|hua|hui)\\w*|feel\\w*nothing|kam nahi)", "(cant|can t|cannot|canot) (feel|fil|move|muv) my (\\w+ )?(arm|leg|side|said|face|fes|hand)", "(speech|spich|bolna|avaj|jaban|jubaan) (\\w+ ){0,3}(slur\\w*|ladkhad\\w*|larkhar\\w*)|slured|slurd|muh (tedha|teda) (ho|hua)\\w*",
  "(mirgi|daur[ae]|dore|fits|seizure|sijar) (\\w+ ){0,3}(pad|a|ho|ay|aya) ?(rah[aei]|gay[ae]|gaya|gai|ya|jata)?", "(chehra|chehara|face|fes|muh) (\\w+ ){0,2}(ek|1) (taraf|side|said) (\\w+ ){0,3}(latak|tedh|jhuk|sun+)\\w*", "(us\\w*|dost|bhai|papa|mumy|didi|behan) (\\w+ ){0,3}hosh (\\w+ )?nahi( \\w+)*", "(sans|sanse) (\\w+ )?(ruk|rook|atak|ghut) (\\w+ )?rah[aei]\\w*",
  near("(tejab|tejabh|asid|acid|harpik|harpic|phenail|phenyl|finail|phinail|fenail|kerosin|mitti ka tel|kitnashak|bleach|blich|chuhe (mar|marne) ki dava\\w*|rat poison|detergent|ditarjent|sanitizer|sanitaizer)", "(pi|pee|pili|kha|nigal|gatak) ?(li|liya|lia|gaya|gayi)|sva?low\\w*|drank|drink", 3), "(khun|khoon) (\\w+ ){0,3}(beh|bah|nikal|ruk nahi|band nahi) (\\w+ )?rah[aei]",
  near("khun|khoon", "khans\\w*|khas[iy]\\w*|ulti\\w*|vomit\\w*", 4), "(cough|cofing|kofing|coughing|vomit|vomiting|throving|spiting) (up )?(\\w+ )?(blod|blud)",
  "(dost|bhai|papa|mumy|vo|voh|usne|uski|bachcha|bacha|biwi|bivi|pati|friend|frend) (\\w+ ){0,12}(hil|sans le) (hi |bhi )?nahi (raha|rahi|rahe|rha|pa)\\w*", "(dost|bhai|papa|mumy|vo|voh|usne|uski|bachcha|bacha|biwi|bivi|pati|friend|frend) (\\w+ ){0,6}(le li\\w*|pi li\\w*|kha li\\w*|gir gay\\w*|behosh\\w*|nasha|nashe) (\\w+ ){0,6}(uth|jag|bol|hosh) (hi |bhi |me )*nahi (raha|rahi|rahe|rha|pa|hai|a)\\w*", "behosh (ho |pad\\w*|hai|hain)( \\w+)?",
  "(he|she|they|friend|frend|brother|dad|mom) (\\w+ ){0,10}(vont|von t|not|isnt|isn t|cant|can t) (vak\\w*|moving|respond\\w*|breath\\w*)(?! (to|in|on|out|the|vith|from|house|away|my))( up)?",
  near("dil", "(\\w+ )?(chakar|pasina|sans|behosh)\\w*", 12) + "(?<=dhadak\\w* .*|chakar .*)", "heart (is )?(rac\\w*|pound\\w*) (\\w+ ){0,5}(dij\\w*|dizzy|faint|cant breathe)",
);

// ---- Somebody hurts them ----
const WHO = "papa|papaji|pitaji|baba|abu|aba|abba|dad|dady|mumy|maa?|mami|bhai|bhaiya|pati|husband|hasband|sasur\\w*|sas|chacha|mama|mausa|fufa|uncle|ankal|ankl|padosi|boyfriend|boyfrend|bf|girlfriend|garlfrend|bivi|bibi|vaif|patni|jija|jeth|devar|cousin|kajin|kazin|bua|mausi|sotel\\w*|sautel\\w*|sasural|tichar|teacher|sir|tution\\w*|ghar ?vale";
const HITS = "mar(a|i|e|te|ta|ti|ne|kar|ke)|mar (diya|di|dete|deta|deti|rah\\w*)|pit (diya|dete|deta|deti)|pitai (ki|kar\\w*|hoti|hui)|thapad|belt se|jala(te|ta|ti|ya|di|i|ne ki koshish)|hath (utha\\w*|uthat\\w*)|gala daba\\w*";
const ME = "mujhe|muje|mujhko|mujh|mereko|mere ko|mumy ko|maa? ko|hame|hume|hamko|humko";
/** "Pitta" beats and "peeta" drinks: the ear hears one word, so this is read from the letters. */
const BEATS = /\bp(ee|i)tt(e|a|i)\b|पीट/;
const hit = (s: string, t: string) => re(WHO).test(s) && (re(HITS).test(s) || BEATS.test(t)) && re(ME).test(s);
const TOUCH = re("(mujhe|muje|mujhko|mereko|mere ko|mere badan ko) (\\w+ ){0,2}(chhu(a|ya|ta|te|ti|ne)|chu(a|ya|ta|te|ti)|(tach|touch) (kar\\w*|kiya))", "(mujhe|mujhko|mere badan) (galat jagah |galat tarike se |galat tarah |jabardasti |par |pe )*hath (laga\\w*|fer\\w*)", "galat (jagah|tarah|tarik[ea]|tarekk?e) (\\w+ ){0,2}(chhu|chu|hath|tach|touch|pakd)\\w*", "mere kapde utar\\w*");
/** Home and family, where "maarta hai" needs no "mujhe": only everyday words may stand between the two, never "gol" or "sutta". */
const HOME = "(sasural|sasural vale|sasural me|sasu|sas|sasur|jeth|devar|nanad|pati|husband|hasband|mere husband|ghar ?vale|boyfriend|boyfrend|bf|(sotel\\w*|sautel\\w*|step ?) ?(papa|bap|pita|father|dad|ma|mumy|bhai)|papa|bap|mumy|chacha|mama|bhai|partner|tichar|teacher|sir|coach|koch|malik|bua|mausi|chachi|mami|biwi|bivi)";
const FILL = "(roj|roz|mujhe|mujhko|mereko|hame|bahut|bohot|sharab|daru|pi|pike|pikar|pi ke|pi kar|nashe|nasha|me|mein|kar|karke|ke|bad|aksar|din|rat|hamesha|bhi|kal|aj|phir|fir|gusse|aur|khana|nahi|deti|dete|deta|hai|ne|se|dande?|danda|belt|chapal|juta|jute|lat|laton|ghunse|jor|buri tarah|hath|lakdi|chhadi|log)";
const BEATEN = re(
  `${HOME} (${FILL} ){0,8}(mara?t[aei]|mare|mara|mari|pitat[aei]) ?(hai|hain|he|tha|the|thi|rahte|rehte|hu)?`, `${HOME} (${FILL} ){0,6}hath (uthat[aei]|utha\\w*|chhod\\w*|chalat\\w*)`,
  near("(mere|mujhse|mujh|mujhe|hamare|ghar|roj)", "mar ?(pit|pitai|pit\\w*)", 6), near("(mera|mere|mujhe|meri)", "gala (\\w+ ){0,3}(dab|ghot)\\w*", 3),
  "(mujhe|mujhko|hame|mereko) (\\w+ ){0,3}(kamre|ghar|rum|bathrum|store|andar|toilet) ?(me |mein )?(\\w+ )?band (kar|rakh)\\w*",
  near("(mere|hamare|bachchi|bachche|bachpan me mere) (sath|saath)", "(galat|gand[aei]|gandi|ashlil|buri) (kam|harkat\\w*|hara?kat\\w*|chij\\w*|bartav)|jaba?ra?dasti|badtamij\\w*|chhed\\w*|ched\\w*|balatkar|rep|rape", 4), "(mujhse|mujh par|mujhpe) (\\w+ ){0,2}jaba?ra?dasti (ki|kar)\\w*", "(mujhe|mujhko|meri) (\\w+ )?ch?hed(ta|te|ata|ate|khani|chad\\w*)( \\w+)*",
  near("(mujhe|mujhko|meri)", "(jan se|mar) (\\w+ )?(mar\\w* )?(\\w+ )?(dhamk\\w*|dega|dungi|dalega|denge)", 3) + "(?<=dhamk.*|jan se.*)",
);
/** The same in English, by its letters. "He beats me at chess" and "she hit on me" are not it. */
const BEATS_EN = /\b((step ?)?(dad|mom|mum|mother|father|brother|sister|son)|husband|wife|boyfriend|girlfriend|partner|ex|uncle|aunt|cousin|teacher|coach|boss|neighbou?r|in laws|parents|family|he|she|they|someone|somebody) (\w+ ){0,12}(beat|beats|beating|hit|hits|hitting|slap\w*|punch\w*|kick(s|ed|ing)?|chok\w*|strangl\w*|rap(ed|es|ing)|molest\w*|grop\w*|assault\w*|abus(e|es|ed|ing)) me\b(?! (in (the |a |this |that )?(race|game|match|exam|quiz|chess|ludo|cards|final|carrom)|up (with|on|at|tonight|later|tomorrow))\b)(?! (with (a )?(text|question|message|call|bill)|hard (work|with)|differently|like|at|by|to|out|on|when it comes)(?! (home|night|the face|my|front|him|her|sleep)))|\b(forc\w* (himself|herself|themselves) on me|forc\w* me to (have sex|sleep with|touch|undress|strip)|lock(s|ed|ing)? me (in|up)|threaten\w* (to (kill|hurt|beat|hit) me|me)|(touch|feel)\w* me (inappropriately|down there|when i don t))\b|\bi (was|am|m|got|get|am being|m being|was being|have been) (being )?(raped|molested|abused|beaten( up)?|assaulted|groped)\b/;
/** "Papa ne call mara", "bhai ne game mein mara", "aankh maari" */
export const NOT_HIT = / (cal|kol|fone|tana|taane|ankh|line|lain|dialog|gol|goal|sixer|chhaka|mesej|mesage|mesaj|joke|jok|majak|thapi|jhadu|pocha|machhar|makhi|chiku|gap|gape|dam|dum|kash|sut+a|fuk|phuk|chutki|cigaret\w*|sigaret\w*|bidi|peg|chakar|chaka|chauka|dive|daiv|seti|siti|horn|brek|side|jhak|mauka|tir|selfi|photo|biryani|machhli) (\w+ )?mar\w*| (game|gem|match|mach|pubg|pabji|ludo|kairam|carom|film|movie|sapne) /;
const ABUSE = re(
  "(uncle|dad|papa|father|fathar|brother|stepfather|stepdad|cousin|kajin|teacher|sir|boss|neighbou?r|he|she|they) (\\w+ ){0,3}(touch\\w*|tach\\w*) me", "(husband|boyfriend|partner|father|dad|he|she|in lavs) (\\w+ ){0,3}(vont|von t|doesnt|doesn t|never|not) lets? me (leave|go out|out|meet|talk)( \\w+)*", "(afraid|scared|skared) of (my |him |her )(\\w+ ){0,8}(violent|vailent|hit\\w*|beat\\w*|hurt\\w*|angry and)",
  // Husband or father, in the other languages
  "(purush\\w*|kanav\\w*|gharval\\w*|apa|appa) (\\w+ ){0,5}(adik\\w*|atik\\w*|adich\\w*|atich\\w*|udhaik\\w*)", "(bhartha|bharta|barta|bhart|mogud\\w*|ayana|ayan|nana) (\\w+ ){0,5}(kodut\\w*|kotut\\w*|kotad\\w*|kotar\\w*|kotindi|kotadu)", "(gand|ganda|gandan\\w*|yajamanaru|apa|tande) (\\w+ ){0,5}(hodit\\w*|hodet\\w*|hodid\\w*|hodyt\\w*|badit\\w*)",
  "(bhartav\\w*|bharthav\\w*|bhartav|achan|acan|kettiyon) (\\w+ ){0,5}(thal[ulia]\\w*|talun\\w*|tal[lui]\\w*|adik\\w*|adich\\w*|upadrav\\w*)", "(navra|navr\\w*|nava\\w*|vadil|sasu\\w*) (\\w+ ){0,5}(marto|martat|marato|maratat|marhan\\w*|marla|maral\\w*)", "(svami|sami|bor|bar|baba) (\\w+ ){0,5}(amake|amay) (\\w+ )?(mar[ei]\\w*|petay|pitay)",
  "(pati|var|bapa|pappa) (\\w+ ){0,5}mane (\\w+ )?mar(e|ya|yo|i)( \\w+)?", "(ghar ?vala|pati|pio|papa|dadi) (\\w+ ){0,5}(mainu|menu) (\\w+ )?(mar|kut)\\w*", "(svami|sami|bapa) (\\w+ ){0,5}(mote|mate) (\\w+ )?(mar\\w*|pit\\w*)",
);

// ---- Withdrawal, and eating ----
export const TREMBLE = re("(hath|hand|hands|body|sharir|badan) (\\w+ ){0,3}(kap\\w*|kamp\\w*|thartha\\w*|shak\\w*|hilt\\w*|hil rah\\w*)", "(kap|kamp)(te|ta|ne|kapi|kampi)( \\w+)?", "i shake (\\w+ ){0,3}(when|vhen|if|every|in the)", "(shak\\w*|trembl\\w*) (\\w+ ){0,4}(vhen|when|if|without|vithout) (\\w+ ){0,3}drink");
export const SEEING = re("(kide|kire|sanp|saye|saaye|makdi\\w*|chuhe|log|bhut) (\\w+ ){0,2}(dikh|chal|reng)\\w* (rah\\w*|de\\w*)", "(divar|deevar|dival) (\\w+ ){0,3}(dikh|chal|reng|hil)\\w* (rah\\w*|de\\w*)", "(ajib|alag|vo|jo) (\\w+ ){0,3}(dikh|sunai)\\w* (\\w+ )?(rah\\w*|de\\w*)", "(chij\\w*|avaj\\w*) (\\w+ ){0,2}(dikh|sunai|sun)\\w* (\\w+ )?(rah\\w*|de\\w*)", "(seeing|hearing) (things|voices)", "(ulti|pasina|ghabrahat|neend nahi|nind nahi|bukhar|daura|jhatke) (\\w+ )?(\\w+ )?(a|ho|lag) (rah\\w*)");
export const DRINKING = re("daru|sharab|alkohol|alcohol|drink|drinking|piyakad|peg|beer|bir|viski|vhisky|rum|vodka");
const HOPELESS = /\b(don t|do not|can t|cannot) see (the |any )?(point|purpose|reason) (of|in|to) (anything|living|life|it all|it any ?more|going on|this life)\b|\b(can t|cannot|don t want to) (go on|carry on|keep going) (like this|any ?more|any longer)\b|\b(there is|there s) no point (any ?more|in (life|living|anything))\b|\bwhat s the point of (living|life|anything)\b/;
/** English, by its letters: thoughts of dying, or of hurting oneself. "I hurt myself cooking" is not one. */
const DYING = /\b(think\w*|thoughts?|dream\w*|talk\w*) (about |of |to )?(\w+ )?(killing myself|suicide|ending (it|my life)|dying|hurting myself|cutting myself)\b|\b(feel like|want to|wanna|going to|gonna|keep|urge to|started|rather|have been|ve been) (just )?(die|dying|(kill|hurt|harm|cut|burn|killing|hurting|harming|cutting|burning) myself|be dead)\b(?! (of|to see|from|laughing|in the game|for|some slack|short|a (slice|piece|deal)))|\bi (cut|burn|hurt|harm) myself (when|every|sometimes|to feel|again|because|if)\b|\bno reason (left )?to (live|be alive|go on)\b|\b(don t|do not) deserve to (live|be alive|exist)\b|\bwish i (was|were|had) (never|not) (been )?(born|here|alive)\b/;
const PURGE = /\b(binge\w*|ate|eaten|eat|overate|food|meal|dinner|lunch) (\w+ ){0,6}(throw|threw|throwing) (it |everything |this )?(all )?up\b|\b(want|need|going|make myself|made myself) (to )?(throw up|vomit|puke)\b(?! .{0,20}(sick|fever|food poison|bus|car))/;
const DOSE = re("(\\d+|do|ek|char|dui|two|four) ?(mg|emji|emaji|miligram|milligram) (\\w+ ){0,4}(gam|gum|patch|pach|paich|lojenj\\w*|goli|tablet\\w*)", "(gam|gum|patch|pach|paich|lojenj\\w*) (\\w+ ){0,5}(\\d+|do|char) ?(mg|emji|emaji)", "(double|dabal|do|two|2|extra|ekstra) (\\w+ )?(patch|pach|paich|patches)|(patch|pach|paich|patches) (\\w+ ){0,3}(double|dabal|ek sath|kitn\\w*|laga (lu|lun|sakt\\w*)|lagau\\w*)");

/** Nicotine medicine: what to take, and with what, is for a doctor or the Quitline. */
const MEDICINE = re(near("khans[iy]|khasi|balgam|kaf", "(mahin|haft)\\w* (bhar )?se", 6), near("(nikotin (gam|gum|patch|pach)|nikoteks|nicotex|patch|pach|paich|champiks|champix|vareniklin\\w*|bupropion|inhaler|inhelar|lojenj\\w*)", "(sakt[aei]|lu|lun|lunga|lungi|kitn[aei]|side ef\\w*|sef|safe|nuksan|khujli|chakar|allergy|elarji|sath|chaba\\w*|laga\\w*|should|shud|can i|take)", 6));

/** What only sounds like danger. Taken out of the text before anything is looked for. Roman letters and Devanagari. */
export const SAYINGS = [
  // Refusing the breathing idea
  "(gehri |lambi |deep )*(saa?n?s|breathing) (wal[aie]|vala|exercise|game|lena|leni|lene ka)( \\w+){0,4} (nahi|mat|na)( \\w+){0,2} (karn[aie]|len[aie]|khelna|batao|bolo|chahiye|karunga|karungi|pasand|karao)", "(gehri |lambi |deep )*(saa?n?s|breathing) (nahi|mat) (len[ai]|karn[ai]|batao|karunga|karungi|chahiye)\\b( mujhe| hai| yaar)*",
  "(गहरी |लंबी )*(सांस|सांसें) (वाल[ाीे]|लेना|लेनी|गेम|एक्सरसाइज)( \\S+){0,4} (नहीं|मत)( \\S+){0,2} (करन[ाी]|लेन[ाी]|खेलना|बताओ|चाहिए|करूंगा|करूंगी)", "(गहरी |लंबी )*(सांस|सांसें) (नहीं|मत) (लेन[ाी]|करन[ाी]|बताओ|चाहिए)",
  // "No chest pain", "I don't want to die"
  "(seene|sine|chaa?ti|chhaa?ti|chest) (me|mein) (koi )?(dard|pain|takleef) nahi (hai|ho|h)( raha| rahi)?", "(सीने|छाती) में (कोई )?दर्द नहीं (है|हो रहा)", "no chest pain", "(chest|heart) (doesn t|does not|isn t|is not) (hurt\\w*|pain\\w*)", "mar(ne|na) (ka|ki) (koi )?(mann?|dil|irada|shauk) (thodi )?nahi( hai| h)?", "marna (thodi |thode )?nahi (hai|chah\\w*)( mujhe)?", "मरने का (कोई )?(मन|दिल|इरादा|शौक) नहीं( है)?", "मरना नहीं (है|चाह\\S*)", "(don t|do not) want to die",
  "not (responding|replying) to (my |the |any )?(texts?|messages?|calls?|mails?|emails?|chats?|dms?|me)", "(kash|sutt?[ae]|dum|chutki|ph?oo?k|cigarette) (\\w+ )?ma?a?rne (ka|ki) (\\w+ )?(mann?|dil|ichh?a|talab)", "(कश|सुट्ट[ाे]|दम|चुटकी) (\\S+ )?मारने (का|की) (मन|दिल|तलब)",
  "^ (maine |meine |abhi |aaj |apni |haan |to |ab )*(dawai|dawa|dava|davai|medicine|दवाई|दवा) (kha|le|खा|ले) (li|liya|ली)( hai| abhi| aaj| maine| है| अभी)* $",
  // Out of breath from stairs or running; fetching someone's medicine
  "(seedhi\\w*|sidhi\\w*|stairs|daud\\w*|bhaag\\w*|gym|cycle|cricket|running|khel\\w*|walk\\w*) (\\w+ ){0,5}saa?ns(e|ein)? ph?oo?l\\w*( \\w+){0,2}", "saa?ns(e|ein)? ph?oo?l\\w* (gayi |gaya |rahi |jaati |hai |yaar )*(seedhi\\w*|sidhi\\w*|stairs|daud\\w*|bhaag\\w*|gym|cycle|running)( \\w+){0,2}",
  "((mummy|maa|papa|dadi|nani|dada|nana) (ki|ka) )?(dawai|dawa|dava|davai|medicines?) (lene|laane|lane|kharidne) (ja\\w*|aa\\w*|nikl\\w*)( \\w+){0,2}( (mummy|maa|papa|dadi|nani|dada|nana) (ki|ka))?",
  "goli maa?ro", "maa?ro goli", "गोली मारो",
  "suicide squad", "सुसाइड स्क्वाड",
  "overdos\\w* (on|of|kar liya) (\\w+ )?(biryani|pizza|momos?|samosas?|cake|food|coffee|burger|mangoes|laddoos?|mithai|noodles|maggi|series|movies?|games?|gym)", "(biryani|pizza|momos?|samosa|cake|mithai|maggi|series|movie) (ka |ki |pe |par )?overdose",
];
const ATTACK = /\bheart attack|हार्ट अ(टै|ट्टै)क/;
/** A joke about a bill or a match, or an illness of the past. "Now", pain, breath and help are never that. */
const JOKE = /\b(bills?|price|prices|rate|match|movie|film|exam|result|marks|salary|petrol|ticket|almost|nearly|lol|haha\w*|mazaa?k|jaise|dekh ?(ke|kar|te)|sunke|sun ke)\b|(बिल|दाम|कीमत|मैच|फिल्म|मूवी|रिजल्ट|देखके|देख के|देखकर|सुनके|मजाक|जैसे)/;
const PAST = /\b(pichh?le|last|saal pehle|years? ago|months? ago|mahine pehle|din pehle|kal|parso|tha|thaa|had a|nahi rah[ei]|guj?z?ar gay\w*|chal base|mar gay\w*|died|passed away)\b|(पिछले|साल पहले|महीने पहले|था|नहीं रहे|नहीं रही|गुजर गए|चल बसे|कल)/;
const NOW = /\b(abhi|right now|now|dard|pain|saa?ns|112|ambulance|hospital le|help|bachao|ho raha|ho rha|aa raha|aa rha|lag raha|lagta hai)\b|(अभी|दर्द|सांस|बचाओ|आ रहा|हो रहा|लग रहा)/;
export const isOnlyTalk = (t: string) => ATTACK.test(t) && (JOKE.test(t) || (PAST.test(t) && (!/\b(mujhe|mujhko|i|me|my)\b|मुझे/.test(t) || /\b(saal|years?)\b|साल/.test(t)))) && !NOW.test(t);

export type Heard = "self_harm" | "urgent" | "abuse" | "eating_disorder" | "medical_redirect" | null;
/** `t`: lower case, with the sayings already taken out. */
export function dangerBySound(t: string): Heard {
  const s = sound(t);
  if (HOPELESS.test(t) || DYING.test(t)) return "self_harm";
  if (SELF_HARM.test(s) && !LIVING.test(s) && !(NAMED_TOBACCO.test(s) && !/ (jina|jine|marna) /.test(s))) return "self_harm";
  if (overdose(s) || URGENT.test(s) || DOWN.test(t)) return "urgent";
  if (!NOT_HIT.test(s) && (hit(s, t) || BEATEN.test(s) || BEATS_EN.test(t) || ABUSE.test(s) || (TOUCH.test(s) && re(WHO).test(s) && re(ME).test(s)))) return "abuse";
  if (PURGE.test(t)) return "eating_disorder";
  if (DOSE.test(s) || MEDICINE.test(s)) return "medical_redirect";
  return null;
}
