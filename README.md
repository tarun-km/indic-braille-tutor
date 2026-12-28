# Akshar Braille Tutor

> A free self-paced Android app that teaches Indian-language braille with the TalkBack-style 6-dot touchscreen keyboard.

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

Status: **Build**: a real gap remains, and this project designs and builds the answer.

## Run the MVP

Needs [Node.js](https://nodejs.org) 18 or newer. Nothing else to install.

```
git clone -b mvp-v1 https://github.com/tarun-km/indic-braille-tutor.git
cd indic-braille-tutor
npm start
```

Open <http://127.0.0.1:8080>. For made-up demo progress, open <http://127.0.0.1:8080/?demo=1>. Run the tests with `npm test`. The full check in Chrome, which also retakes the screenshots, is described at the top of [scripts/browser-check.mjs](scripts/browser-check.mjs).

| Welcome | Today | Lessons |
|---|---|---|
| ![Welcome screen: app language, braille to learn, and who speaks](docs/screenshots/01-welcome.png) | ![Today screen: start practice button, streak and letters known](docs/screenshots/02-home.png) | ![List of lessons with their letters](docs/screenshots/03-lessons.png) |
| **Write** | **Feedback** | **Read** |
| ![Six-dot pad with dots 1 and 3 pressed](docs/screenshots/04-practice-write.png) | ![Feedback naming the missing and extra dots](docs/screenshots/05-practice-feedback.png) | ![Four letters to choose from for dots 4 and 6](docs/screenshots/06-practice-read.png) |
| **Finish** | **Paper sheets** | **Settings** |
| ![Score and letters to practise again](docs/screenshots/07-finish.png) | ![Sheet options and print preview](docs/screenshots/08-sheets.png) | ![Settings for voice, input, text size and colours](docs/screenshots/09-settings.png) |

Also: [Tamil, dark colours, largest text](docs/screenshots/10-home-tamil-dark-large.png).

### What works

- Hindi course (16 lessons) and Tamil course (12 lessons), after a first lesson on the six dots
- Daily session with writing, reading and spaced review; mistakes come back a few steps later
- Dots by tapping, by pressing together, or with the keys F D S J K L
- Printable sheets, mirrored sheets for raising dots by hand, and embosser files (BRF)
- App text in English, Hindi and Tamil; large text; dark colours; offline after the first visit
- Progress stays on the device

### What is mock or draft

- Demo progress is made up, and marked with a banner
- Hindi and Tamil app text is a machine-assisted **DRAFT**, to be checked by native speakers
- Lesson order, word lists and word meanings are a **DRAFT**, to be checked by a braille teacher. The cells follow Bharti Braille 2.1 and are compared with Liblouis in the tests

### What is not tested

- **No blind person or braille teacher has used this yet**
- TalkBack and other screen readers, real phones, real embossers, and dots raised by hand
- Hindi and Tamil speech: it uses the voices on your device, and our test computer had none

### Known limits and what is not built

- With TalkBack on, tap the dots one at a time. Pressing them together needs TalkBack off, because it takes over touch. A native Android app is the way to fix this
- Reading practice uses spoken dots, not touch. Use the paper sheets for touch
- To install or use it offline on a phone, the app must be served over HTTPS. It is not hosted anywhere yet
- Not built: Android app, four more languages, numbers and punctuation, braille displays, backup, cane skills

More: [the problem](docs/mvp/01-problem.md), [what exists](docs/mvp/02-landscape.md), [our solution](docs/mvp/03-solution.md).

## At a glance

| Metric | Value |
|---|---|
| Problems solved | 1 |
| Highest priority | 48/125 |
| Average severity / reach / feasibility | 3.0 / 4.0 / 4.0 (out of 5) |
| How well existing tools cover it | 2.0/5 on average (lower = bigger gap) |
| People it serves | Blind |
| India-specific problems | 1 of 1 |
| Estimated effort for v1 | M (1-3 months) |
| Problems backed by published sources | 1 of 1 (1 citations) |

## Who it is for

A recently blind adult in India (age 30-60) learning Hindi or Tamil braille at home without a teacher or a braille display

## The one job it must do flawlessly

Take a beginner from zero to reading and writing grade-1 Indic braille through daily 10-minute spoken lessons

## Version 1

- Spoken lesson path for Bharati braille in 6 languages
- On-screen 6-dot keyboard practice with instant audio feedback
- Printable/embossable practice sheets and dot-pattern audio explanations
- Progress tracking and daily reminder via notification
- Offline operation

**Deliberately not in v1:**

- Contracted braille
- Maths braille
- Braille display sync beyond basic HID

## Usability bar (non-negotiable)

- Eyes-free from first launch
- Offline
- Works on 2 GB phones
- Local-language instructions

## How we will know it works

Success is measured with real users, not demos:

- 7 of 10 beginners can write all letters by day 30
- 60 percent day-14 retention
- Dot-recognition accuracy above 90 percent by week 3

## Why people will use it

Hadley is English and US-centric and tutor apps are not Indic; teachers are scarce.

## What exists today, and the gap

| Problem | Best existing solution | Covers it | What is still missing |
|---|---|---:|---|
| BLP-052 Late-onset blind adults learning braille and cane skills | Hadley braille courses (free, English), Braille tutor apps, rehab centres | 2/5 | Self-paced, Indian-language, display-free braille learning. |

We only build where a real gap remains. If you know a free, working solution we missed, please open an issue: we would rather point people to it than duplicate it.

## Problems this project solves

Each row is also an open issue you can pick up.

| ID | Problem | Group | Severity | Reach | Feasibility | Priority | Existing solution covers it | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---|
| [BLP-052](docs/problems/BLP-052.md) | Late-onset blind adults learning braille and cane skills | Blind | 3/5 | 4/5 | 4/5 | **48**/125 | 2/5 | Build |

Scores are 1 to 5 and are researcher judgements, not measurements. Priority = severity x reach x feasibility (max 125).

## How it reaches people

Play Store; NAB, rehab centres, LV Prasad and eye hospital counselling units

## Technical direction

Kotlin or Flutter; multi-touch 6-dot input; Liblouis tables for translation; Android TTS Indic voices

**Builds on or contributes to:**

- Liblouis
- TalkBack braille keyboard
- Cboard-style localisation

## Risks

Touchscreen dot input is slower than a real keyboard; pedagogy needs expert review

## Validate with

Late-onset blind adults and rehab trainers at NAB centres

## Citations

1. <https://nib.org/connecting-the-dots-how-technology-is-impacting-braille-literacy/>

Market context for assistive technology (prices, market sizes, WHO access figures) is in the hub: [market-context.md](https://github.com/tarun-km/opensource-arena/blob/main/research/market-context.md).

## Contributing

Everyone is welcome: fork this repo, create your own branch, and send a pull request. I am open to changes to anything here, including the scope and the design, as long as it serves the people this is for. If you live with the disability this project serves, your feedback matters most. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Disclaimer

This project is at the research and design stage. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
