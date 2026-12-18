<div align="center">

<img src="assets/brand/logo-512.png" width="120" alt="Auris app icon" />

# Auris — Ear Trainer

**Ear training for musicians who want to hear everything.**

Perfect pitch through colour, intervals, chords, scales, functional hearing, dictation and progressions, on real sampled instruments, adaptive to what you get wrong.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-0A0A0A?logo=expo&logoColor=FF8A1F)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-0A0A0A?logo=react&logoColor=FF8A1F)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0A0A0A?logo=typescript&logoColor=FF8A1F)
![Platforms](https://img.shields.io/badge/platforms-Android_·_iOS_·_Web-FF8A1F)
[![License: MIT](https://img.shields.io/badge/license-MIT-FF8A1F)](LICENSE)

[![Download for Android](https://img.shields.io/github/v/release/InFynnity8/auris?label=Download%20APK&logo=android&logoColor=0A0A0A&color=FF8A1F&style=for-the-badge)](https://github.com/InFynnity8/auris/releases/latest)

<sub>Open the APK on your phone. If asked, allow installs from your browser or file manager.</sub>

</div>

---

## What's inside

**Training (14 adaptive exercises).** Each one has graded levels. A level unlocks at 70% accuracy, with stars at 70, 85 and 95%.

| Area | Exercises |
| --- | --- |
| Perfect pitch | Pitch Colors, Chord Colors (Eguchi-style) |
| Intervals | Ascending, descending, harmonic |
| Chords | Triads, seventh chords, extended chords, inversions |
| Scales | Scales & modes (graded by brightness) |
| Functional hearing | Scale degrees in a key context |
| Melody | Melodic dictation |
| Harmony | Chord progressions, progression vocabulary (named gospel, jazz and pop progressions) |

**Pitch Lab.** The twelve notes arranged on the circle of fifths, each with a colour and a character, so pitch is learned as a quality rather than a height. It uses an optional "ear reset" before each question, so you can't answer by comparing with the previous note.

**Piano.** A playable keyboard where every note rises in its pitch colour, with a live readout of the interval from your last note. After each answer in a session, a **What you heard** keyboard lights up the notes, and **Watch it** replays them as falling notes that land on their keys in time with the sound.

**Learn.** Ten guides: how ear training works, perfect pitch, intervals, chords, modes, functional hearing, dictation, progressions, a daily practice plan and a chord reference. Every example in the guides can be played.

**Progress.** Daily XP goal, streaks, a seven-day chart, weak spots and your most common confusions (for example, "you hear m6 as M6").

**Sound.** You can switch between six instruments: concert grand, electric piano, drawbar organ, strings, nylon guitar and a pure sine tone. A **Mix** option changes the timbre on every question, which helps absolute pitch generalise beyond one sound. There are three room settings (Dry, Studio, Hall) and a soft limiter.

**Appearance.** Light, Dark or System (the default).

## The method, and the evidence behind it

- **Absolute pitch can improve in adults, but the gains are modest and vary.** In Wong et al. (2020), 6 of 43 adults reached reliable identification of all 12 pitches after 12–40 hours of training. Van Hedger et al. (2019) found adults' improvements in note identification persisted months later. Auris treats perfect pitch as a long game, with short daily sessions.
- **Chord-first colour learning** follows the Eguchi method studied by Sakakibara (1999): fixed-pitch chords paired with colours before single notes.
- **Notes as colour and character.** Jacob Collier describes knowing pitches by their individual "feel". Pitch Colors gives each pitch class a stable colour and mnemonic.
- **Vocabulary over isolated drills.** Following teachers like Sean Wilson, the progression exercises teach named, idiomatic progressions (2-5-1s, gospel turnarounds, the Andalusian cadence and others), not just single chords.
- **Adaptive repetition.** Items you miss are weighted to come back sooner, and confusions are tracked per pair.

Sources:
[Van Hedger, Heald & Nusbaum (2019), PLOS ONE](https://pubmed.ncbi.nlm.nih.gov/31550277/) ·
[Wong et al. (2020), Attention, Perception & Psychophysics](https://link.springer.com/article/10.3758/s13414-019-01869-3) ·
[Sakakibara (1999)](https://www.jstage.jst.go.jp/article/jjep1953/47/1/47_19/_article/-char/en) ·
[Jacob Collier on pitch (MusicTech)](https://www.musictech.net/news/music/jacob-collier-microtonality-deliberate-effort-break-perfect-pitch-open/)

## Getting started

```bash
npm install
npx expo start
```

Then open the app in Expo Go (SDK 58) on your phone, or press `w` for web.

## Scripts

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests: theory, exercise generators, synthesis, and a check that every instrument sample is in tune |
| `npm run typecheck` | `tsc --noEmit` |
| `npx expo lint` | ESLint (Expo config, React Compiler rules) |
| `node scripts/fetch-samples.mjs` | Re-download and trim the instrument samples (needs `ffmpeg`) |
| `node scripts/brand-svg.mjs && node scripts/brand-png.mjs` | Regenerate the logo, icons and splash |

## Architecture

```text
src/
  app/                 Expo Router screens: (tabs)/ Today, Train, Pitch Lab, Piano, Learn;
                       session/, exercise/, guide/, progress, settings, onboarding
  components/          design system (ui/), piano keyboard and note waterfalls (piano/), brand
  constants/theme.ts   light and dark palettes, tones, type scale
  lib/
    music/             theory (intervals, chords, scales, degrees, voice leading) and pitch colours
    exercises/         exercise catalogue and question generators
    audio/             sampler, synthesiser, reverb and limiter, native (expo-audio) and web players
    learn/             guides
    store.ts           persisted state (settings, stats, stars, XP, streak)
    theme.ts           useColors / makeStyles, driven by the Appearance setting
```

Audio is rendered on the device into a single buffer per question. On native it is written as WAV and played with `expo-audio`; on web it uses Web Audio. Instruments are sampled every minor third from C2 to C7 and resampled to the target pitch.

## Sound credits

- **Grand piano:** [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **Electric piano, organ, strings, guitar:** FluidR3 GM soundfont by Frank Wen, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts).

The samples are trimmed, faded and converted to mono WAV by `scripts/fetch-samples.mjs`.

## License

The code is released under the [MIT License](LICENSE). The sound samples are not covered by it: they keep their own CC BY 3.0 licences, listed under [Sound credits](#sound-credits).
