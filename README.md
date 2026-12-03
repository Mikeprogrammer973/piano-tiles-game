# piano-tiles-game — IVORY

IVORY is an offline-first piano rhythm game built with React Native, Expo SDK 58 and TypeScript. Its English-language interface brings four-lane tile gameplay, original compositions, local progress, and a full-screen play arena to iOS and Android.

## Play

Choose a track in Discover or Library, choose Easy / Normal / Hard, then tap the visible tile in its lane. PERFECT and COOL timing build score and combo; a missed tile ends the run. Hold and slide notes, Normal-to-Challenge progression, stars and crowns are part of the local skill loop. Progress and settings stay on the device; the game does not require an online database or account.

Charts are written like a Magic Tiles song rather than a metronome: quarter and eighth rhythms, dotted syncopation, rests, long tiles on sustained notes, **double tiles** (two lanes at once, from Normal upward) and a long closing note. A bass-and-arpeggio piano backing track plays on the same bar grid while your taps play the melody, so the piece sounds complete between touches.

The included library contains 16 original compositions, not commercial recordings. Infinity Studio creates deterministic, genre-specific melodies and charts from local seeds. Commercial recordings require appropriate licensing before distribution.

## Local development

Use Node 22 and the package manager pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev:metro
```

Expo Web runs on port 8081. The app can also be opened in Expo Go with a compatible SDK. The managed preview additionally starts an API on port 3000, but gameplay and progress do not use it.

```sh
pnpm check
pnpm lint
pnpm test
pnpm exec expo export --platform all --no-bytecode --output-dir dist-app
```

## CI and Android test APK

GitHub Actions runs typecheck, lint, tests and a multi-platform Expo export on pushes and pull requests targeting `main`. On pushes to `main` (and manual runs), the workflow prebuilds Android and creates a debug APK. Download the `android-test-apk` artifact from that workflow run. It is a test build, not a Play Store release.

## Architecture

- `lib/game/`: deterministic song catalog, rhythm-aware chart generation (melody tiles plus backing track), scoring and judgment logic.
- `hooks/use-game-session.ts`: game clock, input, audio/haptics integration and round lifecycle.
- `components/ivory/`: Discover, Library, Infinity Studio, Progress, Settings and gameplay UI.
- `lib/audio/`: Web Audio and bundled native piano-like samples.
- `lib/storage/`: versioned local profile, settings, favorites and results.
- `tests/`: deterministic engine, catalog, persistence and audio coverage.

Album art, app icon, fonts and audio assets are bundled. The native interface is shared across platforms; actual touch latency, device audio and haptics still require physical-device verification.
