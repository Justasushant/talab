# Talab: hackathon submission

Sarvam Year-End Hackathon, December 2026

**One line:** a voice companion that stays with you through a craving, in the language you speak.

[Watch the demo (2 minutes)](demo.mp4) · [How it works](../README.md#how-a-conversation-works) · [Run it](../README.md#run-locally)

## The problem

A craving for khaini, gutkha or a cigarette is strongest for a few minutes, and it comes at a tea stall or a desk, not at a clinic. Most quitting apps open with forms, streaks and badges. A general chatbot answers with a list. In that moment people need someone who says "ruko yaar" and stays.

## What Talab does

1. **One tap, then talk.** It listens, answers aloud and listens again.
2. **It says no, kindly, and asks one thing:** what was going on just before.
3. **One minute together.** Water, slow breaths, a change of place, with a countdown. This part runs on the phone and needs no internet.
4. **It asks how it went,** and notes it in a log that stays on the phone. After a few entries it shows the most common trigger and the hardest time of day.
5. **Games when the mind needs something else:** city chain, riddles, guess the number, stone paper scissors, or a game the person names.
6. **In danger, help comes first.** Danger words are checked before any AI is asked, and 112, 14416 or 14446 is one tap away.

It works for other cravings too: scrolling, late-night orders, one more match.

## How it uses Sarvam

| Model | Job | Why it matters here |
| --- | --- | --- |
| `saaras:v4` | Speech to text, code-mixed, with names such as "zarda" and "khaini" as key terms | People mix Hindi and English in one sentence |
| `sarvam-105b-conversations` | Writes the replies that the fixed answers leave open | Short, friendly talk in 12 language options |
| `bulbul:v4-flash` | Streams the voice | The person may not be looking at the screen |

Moments that must not go wrong do not depend on the model: buying, "just once", a slip, danger and the minute itself have fixed answers. Everything the model writes is checked before it is shown or spoken.

Gemini with Google Search is optional. It gets a few general words, and only after a yes.

## What is different

- It does one job, and asks one question at most before it helps.
- The minute, the log and typed talk work without internet.
- It never agrees to buying or using, not even "tomorrow".
- Conversations and recordings are not saved by Talab.

## What was checked, and what was not

| Checked | Not checked yet |
| --- | --- |
| 147 unit tests and 47 full conversations in a real browser, with fake AI services | A spoken conversation with the real services |
| Eight written replies from the real Sarvam model (an earlier prompt) | Real phones and noisy rooms |
| Danger words: 69 of 86 new messages caught, 5 of 68 harmless ones flagged | Texts in 12 languages, by native speakers |
| | Whether it helps anyone quit |

Talab is not medical advice, therapy or an emergency service. All limits are listed in the [README](../README.md#known-limits).

## Cost

About ₹0.39 for a spoken turn and ₹4 for ten, estimated from price lists of December 2026 before GST. It has not been measured.

## Built with

Next.js 16, React 19, TypeScript, Zod and plain CSS. No database and no accounts.

## About the video

It shows the real app, recorded in a browser.

- **Voices:** Sarvam `bulbul:v4-flash`, made for this recording with 16 paid calls. Talab has the voice it uses in the app, `shubh_enhi_ads`; the person is `kavya_hi_conversational`. In the app, the phone's own voice reads the minute, the question after it and the answer to a tap.
- **Music:** composed for this video, so no licence is needed. The app itself plays no background music.
- **Speech recognition is simulated:** the sentences go into the app's microphone, but their text was given, not recognised.
- **No AI model wrote a reply.** Every reply is one of Talab's own fixed answers.
- The minute is sped up 8×, and the log holds sample entries.
