# Pol Khol

**Label dikhao, sach dekho!** Point your phone at the nutrition label on any packet. It reads the numbers, puts the packet on trial in a kitchen courtroom, and makes it work off its own calories.

**Try it: https://pol-khol.vercel.app** (best on a phone)

![Pol Khol screens](docs/screens.jpg)

Nutrition labels are on every packet, but few people read them. "32.5 g added sugar per 100 g" means little. "5 spoons of sugar, 78% of your day's limit", confessed by a crying biscuit, is harder to forget.

Built for the Sarvam Year-End Hackathon, track: **Hit the Gym**.

## What it does

- **Scan:** the camera beeps by itself once the label is sharp and steady. The headline is that packet's worst item, whether sugar (in spoons), salt or fat, for the amount you ate.
- **Photo toon:** photograph the front of any packet, even ice cream, and it becomes the character: cut out, given a face, and sent to court. This happens on the phone, so the photo is never uploaded.
- **Trial:** Vakil Karela argues against the packet, Vakil Gulab Jamun defends it, your own stomach is the witness and Judge Cooker decides.
- **Your turn:** question the packet by voice or text, then announce its punishment.
- **Workout saza:** how long to walk, run, lift or dance it off, using your weight if you give it. The packet does a five-minute round with you.
- **Packet vs packet:** two packets argue over sugar, salt and saturated fat, per 100 g or per full packet.
- **WANTED poster and bail card** to share.
- **Seven languages:** Hinglish, English, Bengali, Marathi, Tamil, Telugu and Kannada.

No packet nearby? Three sample packets on the home screen work straight away.

## How Sarvam is used

| Product | Job |
|---|---|
| **Token Factory** | GLM 5.3 Flash reads the label from the photo, with DeepSeek V4.1 Flash as backup. GLM 5.3 writes the comedy. Gemma 4 respells Hinglish in Devanagari so it is pronounced properly |
| **Document AI** | Reads the same photo separately, as a second opinion on every number |
| **Sarvam 105B** | Writes extra drafts of trial scripts and replies |
| **Prism** | Picks the funniest draft and works out what a question is about |
| **Mayura** | Translates new jokes and facts into five Indian languages |
| **Bulbul v4 Flash** | Gives every character a voice. Sugar makes a packet talk faster, salt makes it louder |
| **Saaras v4** | Understands spoken questions and punishments |

## Jokes from AI, facts from code

- The AI never does maths and never writes a number. Writers put blanks like `{CHEENI}` in a script, and code fills them from the label.
- Two separate readers must agree. If they don't, the number turns red and the trial stays locked until you check it against the packet.
- Drafts that invent a number, make a health promise, name a brand or mock a person's body are thrown away.
- A translation that changes a number is thrown away too.
- The lawyer's factual answers are written in code. Questions about an illness always get "ask your doctor", never a joke.
- If you say you are under 18, or your details come out underweight, the app gives you a fun round instead of calories to burn.
- Weight and height stay on the phone.

Limits are for an adult on 2,000 kcal a day, based on WHO and ICMR-NIN guidance. Workout times use the 2024 Adult Compendium of Physical Activities. Everything here is an estimate, not medical advice.

## Run it

You need Node 20 or newer and a [Sarvam API key](https://dashboard.sarvam.ai). There is nothing to install.

```bash
echo "SARVAM_API_KEY=your_key" > ~/.sarvam.env
npm run dev
```

Open http://localhost:3210. Run the checks with `npm test`.

To deploy on Vercel, import the repo and add `SARVAM_API_KEY` as an environment variable. The key is used only on the server.

## Where things are

- `api/` – serverless functions: scan, verify, trial, duel, ask, hear, speak, translate
- `lib/` – prompts, the draft contest, Hindi spelling, translation
- `public/label.js`, `court.js`, `versus.js`, `saza.js` – label maths, court rules, matches, workouts
- `public/` – the app, in plain HTML, CSS and JavaScript
- `tools/` – makes the ready-made voices and language files

The characters, courtroom and gym are original 3D art rendered in Blender. The sample packets are made up. Built with Claude Code.
