# Step 2: What exists today

Checked on 28 December 2026 from product pages, store listings and search results. We did not install or test these products. "Not stated" means the page does not say.

| Product | What it offers | Does well | Falls short for our user |
|---|---|---|---|
| [Hadley, Braille for Everyday Use](https://hadleyhelps.org/frequently-asked-questions) | Mailed tactile workbooks with audio by phone or online | Free; made for adults; real tactile material; says it serves people worldwide | English; support runs on US hours; printed workbooks must be posted |
| [Annie, Thinkerbell Labs](https://www.thinkerbelllabs.com/faq) | Self-learning device with voice-guided lessons | Real tactile learning; Indian languages including Grade 1 Bharati braille; works offline | Aimed at children under 14 and schools; reported price is tens of thousands of rupees ([Outlook Business](https://www.outlookbusiness.com/enterprise/big-idea/hello-annie-5059)) |
| [Braille Tutor](https://apps.apple.com/us/app/braille-tutor/id878463116) | iPad lessons with on-screen braille keys, sounds and speech | Good lesson order; for blind and sighted learners | iPad only; English contracted braille; last version 2018; reviewers report mis-taps |
| [Braille Academy](https://apps.apple.com/us/app/braille-academy-play-learn/id1561530189) | 13 chapters of levels and challenges | Motivating steps; works offline | Its developer says it is not specially designed for people with severe visual impairment; reviewers miss writing practice |
| [Learn Braille](https://www.github.com/braille-systems/learn-braille) | Open-source Android trainer | Open source; meant to be extended to other systems | Mainly Russian braille |
| [Braille Learner](https://apps.apple.com/app/braille-learner/id6761680634) | Vibration canvas, scanner, 170+ characters | Tries touch feedback; free | Needs iOS 26.2; a reviewer says vibration on flat glass is not like reading braille |
| [TalkBack braille keyboard](https://support.google.com/accessibility/android/answer/9728765?hl=en-GB) | Six-finger typing anywhere on Android | Free, built in, real everyday use | A typing tool, not a course; the help page does not name the braille languages |
| [mBRAILLE](https://adab.um.edu.my/index.php/MJCS/article/download/20840/10622/44456) | Research app for English and Bangla | Touch input with audio for an Indian-region language | Research paper; public availability not stated |

## The gap

We found no free, adult, self-paced course for Hindi or Tamil braille that runs on an ordinary phone. Annie comes closest on language, but it is a device for children and schools. We did not search the Google Play Store app by app, so please open an issue if you know one we missed.

## Braille sources

- [Bharti Braille 2.1](https://cdnbbsr.s3waas.gov.in/s36ee69d3769e832ec77c9584e0b7ba112/uploads/2025/12/202512301311976402.pdf), NIEPVD, January 2026: every cell and joining rule in the app.
- [Liblouis](https://github.com/liblouis/liblouis) `devanagari.cti` and `ta-ta-g1.ctb`: second source, compared automatically in the tests. Liblouis's separate `tamil.cti` gives different, partly 7 and 8-dot values for எ ஒ ற ள ழ; we follow the standard.
