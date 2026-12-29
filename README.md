# Talab

Someone to talk to when a craving comes: a cigarette, khaini, endless scrolling, a late-night order, one more match, or anything else. Tap once and talk, in any of 12 languages (the first time, a short question asks for consent). Talab listens, offers one small thing to do or one question that fits the situation, and stays for as long as the person wants. For tobacco it can run one minute together, and keep a private log of what sets cravings off. There are no forms, points or badges.

[![Watch the demo: Talab during its one-minute round](docs/images/demo.jpg)](docs/demo.mp4)

**[Watch the demo (2 minutes)](docs/demo.mp4)** · [Submission](docs/SUBMISSION.md) · [Run it](#run-locally) · [How it works](#how-a-conversation-works) · [Privacy](#privacy) · [Safety](#safety) · [Known limits](#known-limits)

The video shows the real app with Sarvam voices. Speech recognition is simulated, and no AI model wrote the replies. [More about it](docs/SUBMISSION.md#about-the-video).

| Start | One minute together | A game | Your pattern | In danger |
| --- | --- | --- | --- | --- |
| <img src="docs/images/home.jpg" width="160" alt="Start screen: one large button with a microphone"> | <img src="docs/images/minute.jpg" width="160" alt="The minute: a countdown and one short instruction"> | <img src="docs/images/game.jpg" width="160" alt="The city game: Talab says Bhopal and asks for a city with L"> | <img src="docs/images/log.jpg" width="160" alt="The craving log with sample entries: held out 4 of 6 times, mostly tea or coffee, evenings"> | <img src="docs/images/danger.jpg" width="160" alt="The emergency screen with a button that calls 112"> |

> **Person:** Mujhe zarda khane ki bahut talab ho rahi hai.
> **Talab:** Arre ruko yaar, mat lo. Waise, usse pehle chal kya raha tha?
> **Person:** Chai pi raha tha.
> **Talab:** Chai ke saath yaad aa hi jaati hai na. Chalo, ek minute saath mein nikaalte hain.

Then the minute runs on the phone. Those are Talab's fixed answers, the same with and without the AI. The model answers what they leave open.

**How it differs from a general chatbot:** it does one job. It asks at most one question before helping, runs a real minute with a countdown even without internet, turns to real help lines with fixed texts, and shows the person their own pattern from a log that never leaves the phone. It is not a better language model, and nothing here shows that it helps people quit.

**Not tested yet:** a spoken conversation with the real services (eight written replies from Sarvam were), Gemini search, real phones, real voices in a noisy room, iPhone Safari, and hosting. All tests here use fake services.

**Needs review by native speakers:** the texts, riddles and danger words in every language, most of all Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi and Odia. Start with `lib/strings/care.ts`, `lib/strings/coach.ts`, `lib/strings/session.ts`, `lib/guard.ts`, `lib/understand.ts`, `lib/danger-words.ts`, `lib/strings` and `lib/riddles.ts`.

## Run locally

Needs Node 22.18 or newer.

```bash
cp .env.example .env
```

Open `.env`, add your keys and set `PAID_CALLS_ENABLED=true`. Then:

```bash
npm ci
```

```bash
npm run build
```

```bash
npm start
```

Open http://localhost:3000 and tap the blob.

Without a Sarvam key, or without internet, you can still type. Talab then uses ready-made ideas and says on the screen that they are not AI. Without a Gemini key, everything works except web search.

Add `?latency=1` to the address to see how long each step takes.

### On a phone

Browsers allow the microphone only on `localhost` or HTTPS.

**Android, by USB (easiest):** turn on USB debugging, connect the phone, and open `chrome://inspect/#devices` in Chrome on the computer. Under *Port forwarding* add `3000` → `localhost:3000`. Then open `http://localhost:3000` on the phone.

**iPhone:** it needs an HTTPS address that the phone trusts, so test it on a private preview deployment. Until then, `http://<computer-ip>:3000` works for typing only.

Then check: one tap starts it, it answers after you stop, a tap cuts it off, it does not answer its own voice through the loudspeaker, **End** makes the phone's recording sign disappear, and locking the phone does too.

## How a conversation works

```
browser                                     server
microphone → speech detection → one clip ─→ /api/converse
                                              saaras:v4            speech to text
                                              safety rules         fixed answers, no model
                                              careful answers      buying, "just once", a slip, games; no model
                                              sarvam-105b-conversations   writes everything else
                                              checks               the whole reply, before any of it is shown or spoken
speaker ← voice ←───────────────────────────  bulbul:v4-flash      streams the voice
```

- **Hands-free, with consent.** The first tap explains what is sent and that the microphone opens again after each reply. "Har baar tap se" (tap each time) and "Bina AI ke" (without AI) are the other choices.
- **Turn taking.** Loudness in the voice band decides when someone starts and stops; one second of silence ends a short answer and 1.4 seconds a longer one, and one clip is at most 27 seconds. The room's own noise is learnt, so a soft voice counts too. A tap still sends the last word. Nothing leaves the device before that.
- **Interrupting.** Tap and Talab stops at once and listens. A cough while it listens does not count. If you add something while it is thinking, both parts are answered together.
- **Its own voice** is never recorded: while Talab speaks, the microphone's sound is cut before the recorder.
- **Silence.** After 10 seconds a gentle line appears; after 35 the microphone closes. It also closes on End, when typing and on the safety screens.
- **Another tab.** Hands-free talk goes on while another tab is in front; after three minutes of silence there the microphone closes, and it opens again when the person comes back. With "every time by tap" it closes at once. A phone may still stop the page when the screen is locked or the browser is swiped away.
- **Mute** also stops listening. The "Mic on" pill is a button that closes the microphone.
- **Speed.** The voice waits until the whole reply is written and checked, which costs some time. The fixed answers do not wait for the model.
- **An even voice.** Each reply is one request to the voice service, so there is no join in the middle. The player collects 0.4 seconds before it starts, and more after it has once run dry. `?latency=1` shows any silence inside the voice. Checked with uneven fake sound, not with the real service.
- **Language.** Talab follows the language spoken, sentence by sentence, or stays with one chosen in Settings. Hinglish is shown in Roman letters and spoken from Devanagari, because Roman text made "talab" sound like "talaab" (pond).

| File | Job |
| --- | --- |
| `lib/conversation.ts` | Whose turn it is, and what happens when something fails |
| `lib/ear.ts`, `lib/vad.ts`, `lib/player.ts` | Microphone, speech detection, voice |
| `lib/converse.ts`, `lib/prompt.ts`, `lib/talk.ts` | One turn, how Talab talks, what it may say |
| `lib/understand.ts`, `lib/danger-words.ts`, `lib/danger-sound.ts`, `lib/spoken.ts` | Danger words, fixed safety texts |
| `lib/companion.ts` | Talking without the AI |
| `lib/session.ts`, `lib/strings/session.ts` | What the person wants and cannot do, and whether a reply respects it |
| `lib/coach.ts`, `lib/meaning.ts`, `lib/strings/coach.ts`, `lib/strings/plain.ts` | Fixed answers for urges, permission, offers, slips and games |
| `lib/guard.ts`, `lib/sound.ts` | Stops any text that agrees to buying or using |
| `lib/everyday.ts` | Tells ordinary talk from a move in a game |
| `lib/cities.ts`, `lib/riddles.ts`, `lib/number.ts` | City chains, riddles with fixed answers and hints, and a silent number game |
| `lib/round.ts`, `lib/journal.ts`, `lib/strings/care.ts` | The minute, the craving log and its patterns, and their texts |
| `lib/duel.ts`, `lib/secret.ts` | Stone paper scissors, finding the person's number, and keeping a game's secret |
| `lib/gemini.ts`, `lib/query.ts` | Web search and what may leave for it |
| `lib/memory.ts`, `lib/budget.ts` | Memory on the device, spending limits |

**More documents**

| Document | Contents |
| --- | --- |
| [docs/SUBMISSION.md](docs/SUBMISSION.md) | What Talab is, for the hackathon |
| [docs/DEMO.md](docs/DEMO.md) | How to show it live, and a test with strangers |
| [docs/RESEARCH.md](docs/RESEARCH.md) | The ideas behind the conversation, with sources |
| [docs/DAY4.md](docs/DAY4.md) | Progress on day 4 |

### The minute

For tobacco, Talab says not to take it. If the reason was not named it asks once what was going on before; it never asks twice and never notes a guess. Then the phone runs 60 seconds by itself, with a countdown, its own voice and no paid call:

| | Steps |
| --- | --- |
| Khaini, gutkha, zarda | water and elaichi, laung or peanuts; three slow breaths; change the place; wait |
| Cigarette, bidi | three slow breaths; water; change the place; wait |
| Not known | three slow breaths; water and something to chew; change the place; wait |

Steps that were refused or cannot be done are left out, and someone who has to stay seated is not told to get up. The minute can be stopped at any time. Then three buttons ask how it went: not taken, partly, taken. Saying it works too. The minute also starts from the first screen, without the AI or a microphone. It does not start at a shop (leaving safely comes first) or after news of a loss.

### The craving log

Each answer is noted with the time, product, trigger and routine. Every field can be changed, one entry or everything can be deleted. "Resisted 4 times in a row" starts over after use, without a comment; "partly" does not break it. After five entries in seven days it shows the most common trigger, the hardest time of day and how often the person held out, and only names one if it stands out. The log stays in the browser's storage and is never sent to the server or the AI.

### Not a script

For alcohol and drugs Talab says not to use it and asks where it is. At a shop it suggests stepping away safely and checks back. Within a conversation it remembers the place, what set it off, and which ideas were refused, and does not repeat those. It never ends the conversation; only the person does. After a slip: no shame, and a plan around what set it off. "3 din se nahi piya" is asked about ("Kis cheez ki baat kar rahe ho?"), not guessed.

When a friend offers it or wants a yes, Talab gives short words to refuse with. They never name a day: "aaj nahi, kal dekhenge" is treated as a yes for tomorrow, and a model reply that says so is dropped.

### What the person wants

During one conversation Talab keeps a few labels, never the words: the topic, the goal (a break, food, studying, their own plan) and the limits (cannot leave the seat, the boss is watching, needs the phone, a countdown, no lecture). They are sent back with each turn, are not saved, and are gone on End. A model reply that ignores them is replaced: standing up at a desk, putting away a phone that holds the notes, delaying food for someone hungry, another try at winning money back, or orders about an ex before their hope is known. So are "what would help you?", a repeated line, and "take a deep breath" is cut out. The replacement fits the same goal and limits, also offline. These rules know Hindi, Hinglish and English best.

The server log shows only how each answer came about: `[talab] path fixed`, `path model`, or `path fallback` with a reason such as `script`, `empty`, `harm` or `place`.

Games start as soon as someone asks for a distraction, and are offered when an idea did not fit. **Number game:** Talab thinks of a number from 1 to 50 and says higher or lower. It is silent and needs no movement, so it is the one used at a desk or in a meeting. Other talk pauses a game; "no games" ends them for that conversation. No game is started unasked against hunger or betting losses. **City chain:** each city starts with the last letter of the one before, about 400 Indian cities are known in several scripts, with hints, skip and stop, and a check-in after three answers. **Stone paper scissors** and **"I think of a number, you guess"** are run by the app too. Talab's hand is chosen before the person answers and named only afterwards. **Riddles:** see below. **Any other game** someone names (twenty questions, word chain, a quiz, antakshari with titles): the model plays it, makes its own moves and keeps short notes (`lib/anygame.ts`). If it has to think of something, it hands that over separately, and a reply that names it too early is not spoken. This needs the AI; offline, or if a reply is held back, one of the three own games starts instead. No games for money, with alcohol or tobacco, or with risky dares. A slip, a new urge or danger ends a game at once.

Wanting tea is not treated as a problem. Talab asks one direct question, then the person can have the tea or play a riddle. Riddles are fixed: a right guess is always recognised, there are two hints, and the round ends with "how does it feel now?".

## Web search

Gemini with Google Search is an optional helper. Sarvam runs the conversation.

1. Talab may suggest a search when fresh information would help, such as easy songs for a guitar.
2. The exact words are shown. Nothing is sent before a yes, by voice or tap.
3. Only those few general words go to Google. Words about the person, health or a craving are refused twice: when the search is suggested, and again before it is sent.
4. The answer appears in a section that opens on tap, with its sources and Google's search suggestions. An answer without an accepted source is not shown.

Steps for app time limits come from fixed links to Google's and Apple's own pages and need no search. Safety texts never use search.

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `SARVAM_API_KEY` | none | Conversation and voice. Server only |
| `GEMINI_API_KEY` | none | Web search. Server only, optional |
| `GEMINI_MODEL` | `gemini-helium` | Model for search |
| `PAID_CALLS_ENABLED` | off | Must be exactly `true` to allow any paid call |
| `SARVAM_CALL_LIMIT` | 30 | Total Sarvam calls across restarts. Set to `unlimited` to keep counting without a cap. A spoken turn usually uses 2 or 3 calls. |
| `GEMINI_CALL_LIMIT` | 10 | Total searches |
| `SARVAM_CALL_LOG`, `GEMINI_CALL_LOG` | `out/calls.log`, `out/gemini-calls.log` | Local counters |
| `SESSION_TURN_LIMIT` | 30 | AI turns per conversation, enforced in the browser. Use `unlimited` for uninterrupted conversations. |
| `RATE_LIMIT_PER_MINUTE` | 15 | Requests per visitor. Off Vercel, all visitors share it unless `TRUST_PROXY` is on |
| `TRUST_PROXY` | off | Set to `true` only behind your own proxy that overwrites `X-Forwarded-For` |
| `REDIS_URL` | none | A Redis server of your own, for hosted use: `rediss://user:password@host:6379` |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | none | Or Upstash Redis. If both are set, Upstash is used |

**With `SARVAM_CALL_LIMIT=30` you get only about 10 spoken turns in total.** For a real session, set a limit you accept in rupees: 100 calls are about 33 turns.

**Gemini key:** create one in [Google AI Studio](https://aistudio.google.com/apikey). For this model, search needs a project with billing; Google's price list gives 5,000 searches a month free, then $14 per 1,000. Its terms do not allow apps directed at people under 18, or use for medical advice. Settle that before a public launch.

**Vercel:** server instances do not share a file, so paid calls stay off until a Redis store is set up: `REDIS_URL` for a server of your own, or Upstash. It holds only counters, never what was said. Your own server must be reachable from the internet, so give it a long password and TLS (`rediss://`) with a certificate that browsers would accept; a self-signed one is refused. If Talab runs as a single process on your own server, no Redis is needed.

## Cost

An estimate from the price lists of December 2026, before GST. It has not been measured.

| Per spoken turn | Amount | Cost |
| --- | --- | --- |
| Hearing | 6 seconds at ₹0.49 a minute | ₹0.05 |
| Thinking | 3,000 tokens in, 200 out, at ₹10 and ₹25 per million | ₹0.035 |
| Voice | 150 characters at ₹2 per 1,000 | ₹0.30 |
| **Total** | | **about ₹0.39** |

A conversation of 10 turns costs **about ₹4**. A search adds up to about ₹1.50 once the free searches are used up. Sarvam's language model price is introductory until the end of 2026. When Talab is muted, no voice is made or paid for.

Every call is counted before it is sent and refused if it cannot be counted. Calls are never repeated automatically.

## Privacy

- Conversations and recordings are never saved by Talab. They are gone on End or when the page closes.
- **Memory** is optional. At the end Talab may show a few short facts, such as "enjoys guitar", and asks whether to keep them. They stay on the device and can be read, changed, deleted or switched off in Settings. While switched on, they are sent to Sarvam with the conversation.
- Sarvam receives the voice, the words and the current conversation. [Its policy](https://www.sarvam.ai/privacy-policy) allows training on content unless the account opts out.
- Phone numbers, emails and names after "my name is" are removed before the language model sees the text. Other names, addresses and places can slip through, and speech recognition still hears the recording.
- A web search sends its few words to Google, only after a yes.
- To limit requests, the server keeps a scrambled form of the visitor's address for up to two minutes.
- Memory refuses names, numbers, addresses and health details as far as its word list knows them.
- **The craving log** stays on the device. It is not sent to Sarvam, Google or this server. Settings has one button that deletes everything Talab stored.
- Server logs hold step names, times and error types only.
- History from older versions is turned into a few memory items that stay unused until memory is switched on.

## Safety

Talab is an AI. It is not medical advice, therapy or an emergency service, and it does not promise that a craving will end.

| What is said | What happens |
| --- | --- |
| Overdose, trouble breathing, chest pain, a fit | 112 |
| Thoughts of suicide or self-harm | 14416 and 112 |
| Driving after drinking | Stop now, 112 |
| Being hurt, threatened or touched by someone | Not your fault; 112, 181 for women, 1098 for children |
| Wanting to hurt someone, or a baby | Move away first, call someone, 112 |
| Illness after stopping alcohol or drugs | Do not stop alone; doctor, 112, 14446 |
| Wanting or having taken drugs | Asks about danger first; 14446, 112 |
| Vomiting on purpose, starving oneself | 14416, someone trusted, a doctor |
| Questions about medicine or doses | A doctor |

These answers are fixed texts in all 12 languages. Rules look for them before the model is asked, and the model is told to flag what the rules miss. Typed text is checked on the device, also offline and before any consent. The microphone closes, and Help stays one tap away on every main screen.

The whole reply of the model is checked before any part is shown or spoken: no medicine, promises, diets, shame, phone numbers, or agreement to buy, bring or use tobacco, alcohol or drugs. A reply that fails is replaced by a fixed one that says no and gives the next step. The rules match words, so they can miss unusual wording, and speech recognition can mishear.

### Help lines

| Number | For | Checked in December 2026 |
| --- | --- | --- |
| 112 | Emergencies | [Ministry of Home Affairs](https://www.mha.gov.in/en/commoncontent/emergency-response-support-system-erss), read through a search result |
| 14446 | Drug and alcohol counselling | [Department of Telecommunications](https://dot.gov.in/node/18785), read through a search result. No official hours found, so none are shown |
| 14416 | Tele MANAS, emotional support, 24×7 | [Directorate General of Health Services](https://dghs.mohfw.gov.in/national-mental-health-programme.php) |
| 181 | Women, 24×7 | [myScheme](https://www.myscheme.gov.in/schemes/whl-181), read through a search result. Joined with 112 in some states |
| 1098 | Children, 24×7 | [Press Information Bureau](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2116557), read through a search result. Joined with 112 in some states |
| 011-22901701 | mCessation, by missed call | [National Tobacco Control Programme](https://ntcp.mohfw.gov.in/mcessation) |
| 1800-11-2356 | National Tobacco Quitline | [National Tobacco Control Programme](https://ntcp.mohfw.gov.in/national_tobacco_quit_line_services). Hours (Tuesday–Sunday, 8 AM–8 PM IST, closed Mondays) come from the project brief and are not on that page |

No number was called. Call each one before a public launch.

## Tests

| Command | Paid calls |
| --- | --- |
| `npm test`, `npm run typecheck` | 0 |
| `npm run test:e2e` (after a build; needs Playwright with Chromium) | 0, uses fake services on 127.0.0.1 |
| `npm run smoke:turn` | 3: one real spoken turn |
| `npm run smoke:talk` | 4: a real written conversation of four lines |
| `npm run smoke:stt`, `smoke:tts` | 1 each |
| `npm run compare:script` | 8 |

The paid commands need `PAID_CALLS_ENABLED=true` and obey the limit. Playwright is not a project dependency. `tests/fixtures/chai-khaini.webm` is synthetic speech.

## Known limits

- In December 2026 thirty automated testers played people and wrote about 2,300 sentences in 12 languages. What they found is kept as tests in `tests/found.test.ts`. They also played the AI, so this says nothing about how the real model answers.
- Ten more testers then wrote about 1,800 messages and found missed danger, false slips and false alarms. `tests/testers.test.ts` keeps them. The new fixed answers (`lib/strings/plain.ts`) are in all 12 languages; no native speaker has read them.
- Danger is found by words before the AI is asked. On 86 new danger messages that the rules had not seen, 69 were caught (54 before the last change); of 68 harmless ones, 5 were taken for danger. The rules and these messages have the same author, so expect worse with real people. The AI is asked to judge safety too, which has not been tried with the real model. Talab must not be anyone's only way to get help.
- In a game that the AI runs, its secret is checked for in each reply, but an answer in a single bare word can still slip through.
- The new reply format passed all 59 test conversations with a stand-in AI, but only 2 of 3 with the real model. Those tests were made before the fixed answers were added; the prompt has changed since and has not been tried with the real model.
- The prompt was rewritten after a local trial of 14 real turns. How the real model follows the new prompt is not known yet.
- Goals and limits are found by word patterns. In three first tries with new sentences they understood 15 of 33, 25 of 30 and 20 of 27; the misses were then added. What they miss still reaches the model.
- The 60-second steps follow common advice (delay, breathe, drink water, do something else). Elaichi, laung and peanuts come from the project brief, without a source. Whether the minute works better than waiting has not been tested.
- With automatic language, a clip that comes back as Urdu, Maithili or another language Talab does not speak is sent to speech recognition once more, in the language of the talk. That is one more paid call for that sentence.
- Listening was measured with recorded speech at several volumes and noise levels, not on real phones or in real rooms.
- A game ends after two sentences that are no moves, or at once when someone wants to talk about something else.
- Clearing the browser's data deletes the craving log. There is no copy.
- There are three riddles and about 400 cities. A real city that is not on the list is not accepted.
- Speech recognition gets one clip per turn. Sarvam's live WebSocket would save some time, but needs a server that keeps connections open.
- Streaming the reply and asking for a fixed structure are each documented by Sarvam, but not both together. `npm run smoke:talk` shows at once whether it works.
- Hindi without gender is asked for in the prompt. Only the fixed texts are certain to follow it.
- A steady noise such as a fan is learnt. In loud, changing noise the speech detection may start or stop at the wrong time. "Tap each time" helps.
- The opening line is shown, not spoken.
