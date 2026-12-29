// The city game by voice: each city starts with the last sound of the one before. The app keeps the score of names, so
// nothing is invented. Talab only names cities that end in a clear consonant: then letter and sound agree in every script.
import { LANGS, type Lang } from "./lang.ts";
import { isEveryday } from "./everyday.ts";
import { sound } from "./sound.ts";
import { coachText, type Spoken } from "./spoken.ts";
import type { Game } from "./types.ts";

export type CityGame = Extract<Game, { id: "city" }>;
type Script = Exclude<Lang, "en" | "hinglish">;
const SCRIPTS: Script[] = ["hi", "bn", "mr", "te", "ta", "gu", "kn", "ml", "pa", "od"];

// English | hi | bn | mr | te | ta | gu | kn | ml | pa | od
const TALAB = `
Nagpur|नागपुर|নাগপুর|नागपूर|నాగ్‌పూర్|நாக்பூர்|નાગપુર|ನಾಗಪುರ್|നാഗ്പൂർ|ਨਾਗਪੁਰ|ନାଗପୁର
Nainital|नैनीताल|নৈনিতাল|नैनीताल|నైనిటాల్|நைனிடால்|નૈનીતાલ|ನೈನಿತಾಲ್|നൈനിറ്റാൾ|ਨੈਨੀਤਾਲ|ନୈନିତାଲ
Nizamabad|निज़ामाबाद|নিজামাবাদ|निजामाबाद|నిజామాబాద్|நிஜாமாபாத்|નિઝામાબાદ|ನಿಜಾಮಾಬಾದ್|നിസാമാബാദ്|ਨਿਜ਼ਾਮਾਬਾਦ|ନିଜାମାବାଦ
Rajkot|राजकोट|রাজকোট|राजकोट|రాజ్‌కోట్|ராஜ்கோட்|રાજકોટ|ರಾಜ್‌ಕೋಟ್|രാജ്കോട്ട്|ਰਾਜਕੋਟ|ରାଜକୋଟ
Ratlam|रतलाम|রতলাম|रतलाम|రత్లాం|ரத்லாம்|રતલામ|ರತ್ಲಾಮ್|രത്‌ലാം|ਰਤਲਾਮ|ରତଲାମ
Raipur|रायपुर|রায়পুর|रायपूर|రాయ్‌పూర్|ராய்ப்பூர்|રાયપુર|ರಾಯ್ಪುರ್|റായ്പൂർ|ਰਾਏਪੁਰ|ରାୟପୁର
Tezpur|तेज़पुर|তেজপুর|तेजपूर|తేజ్‌పూర్|தேஜ்பூர்|તેજપુર|ತೇಜ್‌ಪುರ್|തേസ്പൂർ|ਤੇਜ਼ਪੁਰ|ତେଜପୁର
Thrissur|त्रिशूर|ত্রিশূর|त्रिशूर|త్రిస్సూర్|திருச்சூர்|ત્રિશૂર|ತ್ರಿಶೂರ್|തൃശ്ശൂർ|ਤ੍ਰਿਸ਼ੂਰ|ତ୍ରିଶୂର
Dhanbad|धनबाद|ধানবাদ|धनबाद|ధన్‌బాద్|தன்பாத்|ધનબાદ|ಧನ್‌ಬಾದ್|ധൻബാദ്|ਧਨਬਾਦ|ଧନବାଦ
Durgapur|दुर्गापुर|দুর্গাপুর|दुर्गापूर|దుర్గాపూర్|துர்காபூர்|દુર્ગાપુર|ದುರ್ಗಾಪುರ್|ദുർഗാപൂർ|ਦੁਰਗਾਪੁਰ|ଦୁର୍ଗାପୁର
Latur|लातूर|লাতুর|लातूर|లాతూర్|லாத்தூர்|લાતુર|ಲಾತೂರ್|ലാത്തൂർ|ਲਾਤੂਰ|ଲାତୁର
Moradabad|मुरादाबाद|মোরাদাবাদ|मुरादाबाद|మొరాదాబాద్|மொராதாபாத்|મુરાદાબાદ|ಮೊರಾದಾಬಾದ್|മൊറാദാബാദ്|ਮੁਰਾਦਾਬਾਦ|ମୋରାଦାବାଦ
Hyderabad|हैदराबाद|হায়দরাবাদ|हैदराबाद|హైదరాబాద్|ஹைதராபாத்|હૈદરાબાદ|ಹೈದರಾಬಾದ್|ഹൈദരാബാദ്|ਹੈਦਰਾਬਾਦ|ହାଇଦ୍ରାବାଦ
Hisar|हिसार|হিসার|हिसार|హిసార్|ஹிசார்|હિસાર|ಹಿಸಾರ್|ഹിസാർ|ਹਿਸਾਰ|ହିସାର
Kottayam|कोट्टायम|কোট্টায়াম|कोट्टायम|కొట్టాయం|கோட்டயம்|કોટ્ટાયમ|ಕೊಟ್ಟಾಯಂ|കോട്ടയം|ਕੋਟਾਯਮ|କୋଟ୍ଟାୟମ
Karnal|करनाल|কারনাল|करनाल|కర్నాల్|கர்னால்|કરનાલ|ಕರ್ನಾಲ್|കർണാൽ|ਕਰਨਾਲ|କର୍ଣ୍ଣାଲ
Kanpur|कानपुर|কানপুর|कानपूर|కాన్పూర్|கான்பூர்|કાનપુર|ಕಾನ್ಪುರ್|കാൺപൂർ|ਕਾਨਪੁਰ|କାନପୁର
Gangtok|गंगटोक|গ্যাংটক|गंगटोक|గాంగ్‌టాక్|கேங்டாக்|ગંગટોક|ಗ್ಯಾಂಗ್ಟಾಕ್|ഗാങ്ടോക്|ਗੰਗਟੋਕ|ଗାଙ୍ଗଟକ
Guntur|गुंटूर|গুন্টুর|गुंटूर|గుంటూర్|குண்டூர்|ગુંટુર|ಗುಂಟೂರ್|ഗുണ്ടൂർ|ਗੁੰਟੂਰ|ଗୁଣ୍ଟୁର
Surat|सूरत|সুরাট|सुरत|సూరత్|சூரத்|સુરત|ಸೂರತ್|സൂറത്ത്|ਸੂਰਤ|ସୁରଟ
Salem|सेलम|সালেম|सेलम|సేలం|சேலம்|સેલમ|ಸೇಲಂ|സേലം|ਸੇਲਮ|ସାଲେମ
Solapur|सोलापुर|সোলাপুর|सोलापूर|షోలాపూర్|சோலாப்பூர்|સોલાપુર|ಸೋಲಾಪುರ್|സോലാപൂർ|ਸੋਲਾਪੁਰ|ସୋଲାପୁର
Jodhpur|जोधपुर|যোধপুর|जोधपूर|జోధ్‌పూర్|ஜோத்பூர்|જોધપુર|ಜೋಧ್‌ಪುರ್|ജോധ്പൂർ|ਜੋਧਪੁਰ|ଯୋଧପୁର
Jaipur|जयपुर|জয়পুর|जयपूर|జైపూర్|ஜெய்ப்பூர்|જયપુર|ಜೈಪುರ್|ജയ്പൂർ|ਜੈਪੁਰ|ଜୟପୁର
Bhopal|भोपाल|ভোপাল|भोपाळ|భోపాల్|போபால்|ભોપાલ|ಭೋಪಾಲ್|ഭോപ്പാൽ|ਭੋਪਾਲ|ଭୋପାଳ
Bikaner|बीकानेर|বিকানের|बिकानेर|బికనేర్|பிகானேர்|બિકાનેર|ಬಿಕಾನೇರ್|ബിക്കാനീർ|ਬੀਕਾਨੇਰ|ବିକାନେର
Panipat|पानीपत|পানিপথ|पानिपत|పానిపట్|பானிபட்|પાણીપત|ಪಾಣಿಪತ್|പാനിപ്പത്ത്|ਪਾਣੀਪਤ|ପାନିପତ
Porbandar|पोरबंदर|পোরবন্দর|पोरबंदर|పోర్‌బందర్|போர்பந்தர்|પોરબંદર|ಪೋರಬಂದರ್|പോർബന്തർ|ਪੋਰਬੰਦਰ|ପୋରବନ୍ଦର
Ahmedabad|अहमदाबाद|আহমেদাবাদ|अहमदाबाद|అహ్మదాబాద్|அகமதாபாத்|અમદાવાદ|ಅಹಮದಾಬಾದ್|അഹമ്മദാബാദ്|ਅਹਿਮਦਾਬਾਦ|ଅହମ୍ମଦାବାଦ
Asansol|आसनसोल|আসানসোল|आसनसोल|అసన్‌సోల్|அசன்சோல்|આસનસોલ|ಅಸನ್ಸೋಲ್|അസൻസോൾ|ਆਸਨਸੋਲ|ଆସାନସୋଲ
Amritsar|अमृतसर|অমৃতসর|अमृतसर|అమృత్‌సర్|அமிர்தசரஸ்|અમૃતસર|ಅಮೃತಸರ್|അമൃത്സർ|ਅੰਮ੍ਰਿਤਸਰ|ଅମୃତସର
Imphal|इम्फाल|ইম্ফল|इंफाळ|ఇంఫాల్|இம்பால்|ઇમ્ફાલ|ಇಂಫಾಲ್|ഇംഫാൽ|ਇੰਫਾਲ|ଇମ୍ଫାଲ
Udaipur|उदयपुर|উদয়পুর|उदयपूर|ఉదయ్‌పూర్|உதய்ப்பூர்|ઉદયપુર|ಉದಯಪುರ್|ഉദയ്പൂർ|ਉਦੈਪੁਰ|ଉଦୟପୁର
Valsad|वलसाड|বলসাড|वलसाड|వల్సాడ్|வல்சாட்|વલસાડ|ವಲ್ಸಾಡ್|വൽസാഡ്|ਵਲਸਾਡ|ଭଲସାଡ
Chidambaram|चिदंबरम|চিদাম্বরম|चिदंबरम|చిదంబరం|சிதம்பரம்|ચિદંબરમ|ಚಿದಂಬರಂ|ചിദംബരം|ਚਿਦੰਬਰਮ|ଚିଦାମ୍ବରମ
`.trim().split("\n").map((line) => line.split("|")).map(([en, ...rest]) => ({ id: en.toLowerCase(), en, own: Object.fromEntries(SCRIPTS.map((s, i) => [s, rest[i]])) as Record<Script, string> }));
const FIND = new Map(TALAB.map((c) => [c.id, c]));

// More cities that people may name. Only to recognise them.
const MORE = `agartala agra ajmer akola aligarh alappuzha alleppey almora alwar ambala ambikapur amravati amroha anand anantapur araria arrah aizawl aurangabad ayodhya azamgarh
badlapur badrinath bagalkot bagdogra bahadurgarh baharampur bahraich balasore balia ballia balrampur banaras banda bangalore bengaluru bankura banswara barabanki baramati baran barasat bardhaman bareilly baripada barmer barnala baroda barrackpore bathinda begusarai belagavi belgaum bellary berhampur bettiah betul bhadrak bhagalpur bharatpur bharuch bhavnagar bhilai bhilwara bhind bhiwandi bhiwani bhubaneswar bhuj bidar bihar sharif bijapur bijnor bilaspur bokaro bombay budaun bulandshahr bundi burhanpur buxar
calcutta calicut chandigarh chandrapur chapra chennai chhapra chhatarpur chhindwara chikmagalur chitradurga chittoor chittorgarh churu coimbatore cooch behar coonoor cuddalore cuttack
dahod daman darbhanga darjeeling datia dausa davanagere dehradun delhi new delhi dewas deoghar deoria dhamtari dharamshala dharmapuri dharwad dhar dholpur dhule dibrugarh digboi dimapur dindigul diu dombivli dumka dungarpur durg dwarka
eluru ernakulam erode etah etawah faizabad faridabad faridkot fatehpur firozabad firozpur
gandhidham gandhinagar gangapur ganganagar gaya ghaziabad ghazipur giridih goa godhra gokarna gonda gondia gopalganj gorakhpur gulbarga guna gurdaspur gurgaon gurugram guwahati gwalior
hajipur haldia haldwani halol hampi hanumangarh hapur haridwar hardoi hassan hathras haveri hazaribagh hoshangabad hoshiarpur hosur howrah hubli
idukki indore itanagar itarsi
jabalpur jagdalpur jaisalmer jalandhar jalgaon jalna jalpaiguri jammu jamnagar jamshedpur jamui jaunpur jhalawar jhansi jharsuguda jhunjhunu jind jorhat junagadh
kadapa kaithal kakinada kalaburagi kalimpong kalka kalyan kannauj kanchipuram kangra kannur kanyakumari kapurthala karaikudi karimnagar karur karwar kasaragod kashipur kathua katihar katni katra kavaratti kendrapara khajuraho khammam khandwa khanna kharagpur khargone kishangarh kishanganj kochi cochin kodaikanal kohima kolar kolhapur kolkata kollam koraput korba kota kozhikode kullu kumbakonam kurnool kurukshetra
ladakh lakhimpur lalitpur leh lonavala lucknow ludhiana lunglei
machilipatnam madgaon madhubani madikeri madras madurai mahabaleshwar mahbubnagar malappuram malda malegaon manali mandi mandla mandsaur mandya mangalore mangaluru manipal mapusa margao mathura mau meerut mehsana midnapore mirzapur moga mohali morbi morena motihari mount abu mumbai munger munnar murshidabad mussoorie muzaffarnagar muzaffarpur mysore mysuru
nabha nadiad nagaon nagercoil nahan nalanda nalgonda namakkal nanded nandurbar nandyal narnaul nashik nasik navi mumbai navsari neemuch nellore noida
ongole ooty orai osmanabad
palakkad palampur palanpur pali palwal panaji panchkula pandharpur panna parbhani pathankot patiala patna phagwara pilani pilibhit pithoragarh pollachi pondicherry port blair prayagraj proddatur puducherry pune puri purnia pushkar
raebareli raichur raiganj raigarh rajahmundry rajgir rajnandgaon rameswaram ramgarh rampur ranchi ranikhet ratnagiri raxaul renukoot rewa rewari rishikesh rohtak roorkee rourkela rudrapur rajsamand
sagar saharanpur saharsa samastipur sambalpur sambhal sangli sangrur sasaram satara satna secunderabad sehore  seoni serampore shahjahanpur shillong shimla shimoga shirdi shivpuri siddipet sikar silchar siliguri silvassa singrauli sirsa sitamarhi sitapur siwan solan sonipat srinagar srikakulam sultanpur surendranagar suri
tanda tarn taran tezu thane thanjavur theni thiruvananthapuram thoothukudi tinsukia tiruchirappalli tirunelveli tirupati tirupur tiruvannamalai tonk trichy trivandrum tumkur tura tuticorin
udhampur udupi ujjain ulhasnagar una unnao uttarkashi
vadodara vapi varanasi varkala vasai vellore veraval vidisha vijayawada vijayapura viluppuram virar visakhapatnam vizag vizianagaram vrindavan
warangal wardha wayanad yamunanagar yavatmal
london paris rome tokyo dubai new york kathmandu dhaka lahore karachi colombo singapore bangkok berlin madrid moscow sydney melbourne toronto cairo amsterdam istanbul nairobi doha muscat riyadh manila oslo lisbon`;

/** Names spelled by sound, without the endings and doublings that differ between scripts. */
const key = (name: string) => sound(name).trim().replace(/ /g, "").replace(/ph/g, "f").replace(/([kgjtdpbsc])h/g, "$1").replace(/c(?!h)/g, "k").replace(/v/g, "b").replace(/y/g, "i").replace(/[aeiou]+$/, "") || sound(name).trim();
const bones = (k: string) => k.slice(0, 1).replace(/[aeiou]/, "A") + k.slice(1).replace(/[aeiou]/g, "").replace(/n(?=[bcdfgkpt])/g, "");
const near = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
};

const NAMES: string[] = [];
{
  // Two-word names were written with a space above, so they are joined by hand.
  const joined = MORE.replace(/\b(bihar sharif|cooch behar|new delhi|mount abu|navi mumbai|port blair|tarn taran|new york)\b/g, (m) => m.replace(" ", "")).split(/\s+/);
  for (const n of new Set([...TALAB.map((c) => c.id), ...joined])) NAMES.push(n);
}
const KNOWN = NAMES.map((id) => ({ id, key: key(id) }));
for (const c of TALAB) for (const name of Object.values(c.own)) KNOWN.push({ id: c.id, key: key(name) });
/** What people really say, where it differs from the official spelling. */
const ALSO: Record<string, string> = { dilli: "delhi", newdelhi: "delhi", lakhnau: "lucknow", lakhanau: "lucknow", merath: "meerut", nasik: "nashik", bambai: "mumbai", bombay: "mumbai", kalkatta: "kolkata", calcutta: "kolkata", kashi: "varanasi", banaras: "varanasi", benares: "varanasi", illahabad: "prayagraj", ilahabad: "prayagraj", allahabad: "prayagraj", bangalore: "bengaluru", banglore: "bengaluru", gudgaon: "gurugram", gurgaon: "gurugram", mysuru: "mysore", madras: "chennai" };
for (const [name, id] of Object.entries(ALSO)) KNOWN.push({ id, key: key(name) });
const EXACT = new Map(KNOWN.map((c) => [c.key, c.id]));

function lookUp(word: string): string | null {
  const k = key(word);
  if (k.length < 2) return null;
  const exact = EXACT.get(k);
  if (exact) return exact;
  if (bones(k).length < 2 || k.length < 4) return null;
  const close = KNOWN.filter((c) => bones(c.key) === bones(k)).map((c) => ({ id: c.id, far: near(c.key, k) })).sort((a, b) => a.far - b.far)[0];
  return close && close.far <= Math.max(1, Math.floor(k.length / 3)) ? close.id : null;
}

/** Around the answer in the game: "hmm, l se Lucknow", "mera Leh bolta hoon", "ab Lonavala lo". */
const ROUND_IT = new Set("ab hm hmm hmmm um umm uh phir fir yaar yar bhai bolta bolti bolunga bolungi bola hu hun hoon chalo city siti from my turn answer jawab javab guess ok okay oke achha acha accha thik theek hai to toh mera meri le lo lelo se ka naam nam letter vala vali wala l r t m d k n".split(" ").flatMap((w) => sound(w).trim().split(" ")));
/** The city that was played: only when hardly anything else was said. "Delhi mein bahut garmi hai" is about the weather. */
export function playedCity(text: string): string | null {
  const id = findCity(text);
  if (!id) return null;
  const words = sound(text).trim().split(" ").filter(Boolean);
  const rest = words.filter((w) => !ROUND_IT.has(w));
  // Nothing but the name, of one or two words, or an exact name with a single word beside it
  if (rest.length <= 1) return isEveryday(rest.join(" ")) ? null : id;
  if (rest.length > 3) return null;
  const pair = rest.some((_, i) => rest[i + 1] !== undefined && EXACT.has(key(rest[i] + rest[i + 1])));
  const others = rest.length - (pair ? 2 : 1);
  return others === 0 || (others === 1 && !isEveryday(text, "") && rest.some((w) => EXACT.has(key(w)))) ? id : null;
}
/** One word that could be a city not on the list: it begins with the letter that was asked for. */
export function mayBeCity(game: CityGame, text: string, lang: Lang): boolean {
  const rest = sound(text).trim().split(" ").filter((w) => w && !ROUND_IT.has(w));
  return rest.length > 0 && rest.length <= 2 && !isEveryday(rest.join(" ")) && rest[0].length > 2 && !LITTLE.has(rest[0]) && same(first(key(rest[0]) || rest[0]), wanted(game), lang);
}

/** The city named in a short answer, in any script. */
export function findCity(text: string): string | null {
  const words = sound(text).trim().split(" ").filter(Boolean);
  if (!words.length || words.length > 8) return null;
  for (let i = 0; i < words.length; i++) {
    const two = words[i + 1] && !LITTLE.has(words[i]) && !LITTLE.has(words[i + 1]) ? EXACT.get(key(words[i] + words[i + 1])) : null;
    const one = LITTLE.has(words[i]) ? null : lookUp(words[i]);
    if (two ?? one) return two ?? one;
  }
  return null;
}
const LITTLE = new Set("a ab aur bas bhi bata batao bol bolo chal chalo diya do hai han haan he hi hota hint is it its ja jana ka kar karo ke khana ki ko koi kya lo ma main mann man mat me mein mera mere meri mujhe my na nahi naam nam nahin no pani par pata pe phir por raha rahe rahi rakh sab sahar shahar se si soch sochne to toh the tha thi tum vo voh ya yaar yad ye yeh yes".split(" "));

/** The sounds a city may be continued with: its last consonant, and its last letter ("Agra": r or a). */
const LETTER = (c: string) => ({ w: "v", z: "j", c: "k", q: "k", f: "p" })[c] ?? c;
const first = (id: string) => (/^ch/.test(id) ? "c" : LETTER(id[0]));
const lasts = (id: string): string[] => {
  if (/ch[aeiouy]*$/.test(id)) return ["c", LETTER(id.at(-1)!)];
  const consonant = /([a-z])h?[aeiouy]*$/.exec(id.replace(/h$/, ""))?.[1] ?? "";
  return [...new Set([LETTER(consonant), LETTER(id.at(-1)!)])];
};
/** In Tamil script t and d are one letter. */
const same = (a: string, b: string, lang: Lang) => a === b || (lang === "ta" && "td".includes(a) && "td".includes(b));

const LETTERS: Record<Script, string> = { hi: "र त म द ल क न", bn: "র ত ম দ ল ক ন", mr: "र त म द ल क न", te: "ర త మ ద ల క న", ta: "ர த ம த ல க ந", gu: "ર ત મ દ લ ક ન", kn: "ರ ತ ಮ ದ ಲ ಕ ನ", ml: "ര ത മ ദ ല ക ന", pa: "ਰ ਤ ਮ ਦ ਲ ਕ ਨ", od: "ର ତ ମ ଦ ଲ କ ନ" };
const letter = (l: string, lang: Lang): string => (lang === "en" || lang === "hinglish" ? l.toUpperCase() : LETTERS[lang].split(" ")["rtmdlkn".indexOf(l)]);
const nameOf = (id: string, lang: Lang): string => {
  const c = FIND.get(id)!;
  return lang === "en" || lang === "hinglish" ? c.en : c.own[lang];
};

const fill = (lang: Lang, say: Parameters<typeof coachText>[1], values: { u?: string; c?: string; l?: string; h?: string }): Spoken => {
  const base = coachText(lang, say);
  const put = (text: string, as: Lang) =>
    text.replace("{u}", values.u ? nameOf(values.u, as) : "").replace("{c}", values.c ? nameOf(values.c, as) : "").replace("{l}", values.l ? letter(values.l, as) : "").replace("{h}", values.h ? begin(nameOf(values.h, as), as) : "");
  return { caption: put(base.caption, lang), speech: put(base.speech, lang === "hinglish" ? "hi" : lang) };
};
const begin = (name: string, lang: Lang) => [...new Intl.Segmenter(LANGS[lang].locale).segment(name)].slice(0, lang === "en" || lang === "hinglish" ? 3 : 2).map((x) => x.segment).join("");

/** How many of the person's cities until Talab asks how the urge is. */
export const CHECK_AFTER = 3;
const KEEP = 60;
const fresh = (id: string) => ({ id: "city" as const, hints: 0, turns: 0, used: [id], check: false });

/** Talab's own cities always end in a consonant, so what comes next is never in doubt. */
export const wanted = (game: CityGame) => lasts(game.used.at(-1)!)[0];
const choose = (used: readonly string[], letters?: string[]) => TALAB.find((c) => !used.includes(c.id) && (!letters || letters.includes(first(c.id))))?.id;

const STARTS = ["nagpur", "bhopal", "jaipur", "surat", "hyderabad", "kottayam", "panipat"];
export type CityMove = { say: Spoken; game: CityGame };
export function startCity(lang: Lang, day = new Date().getDate()): CityMove {
  const id = STARTS[day % STARTS.length];
  return { say: fill(lang, "cityStart", { c: id, l: lasts(id)[0] }), game: fresh(id) };
}
export function skipCity(game: CityGame, lang: Lang): CityMove {
  const id = choose(game.used) ?? STARTS[0];
  return { say: fill(lang, "citySkip", { c: id, l: lasts(id)[0] }), game: { ...game, hints: 0, check: false, used: [...game.used, id].slice(-KEEP) } };
}
export function hintCity(game: CityGame, lang: Lang): CityMove {
  const id = choose(game.used, [wanted(game)]);
  if (game.hints >= 2 || !id) return skipCity(game, lang);
  return { say: fill(lang, "cityHint", { h: id }), game: { ...game, hints: game.hints + 1 } };
}
/** Talab's next city, after the person's. */
export function nextCity(game: CityGame, lang: Lang): CityMove {
  const id = choose(game.used, lasts(game.used.at(-1)!));
  if (!id) return skipCity(game, lang);
  // Now and then Talab picks up the person's own city, so that it is a talk and not a quiz.
  const theirs = game.turns % CHECK_AFTER === 2 ? TALAB.find((c) => c.id === game.used.at(-1))?.id : undefined;
  return { say: fill(lang, theirs ? "cityReact" : "cityNext", { u: theirs, c: id, l: lasts(id)[0] }), game: { ...game, hints: 0, check: false, used: [...game.used, id].slice(-KEEP) } };
}
/** An answer to Talab's city. Null: no city was named. */
export function answerCity(game: CityGame, text: string, lang: Lang): CityMove | null {
  const id = playedCity(text);
  if (!id) return null;
  const l = wanted(game);
  if (!same(first(id), l, lang)) return { say: fill(lang, "cityLetter", { l }), game };
  if (game.used.includes(id)) return { say: fill(lang, "cityUsed", { l }), game };
  const next: CityGame = { ...game, hints: 0, turns: game.turns + 1, used: [...game.used, id].slice(-KEEP) };
  if (next.turns % CHECK_AFTER) return nextCity(next, lang);
  return { say: coachText(lang, "cityCheck"), game: { ...next, check: true } };
}
export const unknownCity = (game: CityGame, lang: Lang): CityMove => ({ say: fill(lang, "cityUnknown", { l: wanted(game) }), game });
export const isCityId = (id: string) => NAMES.includes(id);
