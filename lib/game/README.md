# IVORY game domain

The game domain is pure TypeScript: no React, persistence, audio service, network, or platform imports. Catalog entries are original IVORY compositions, not commercial recordings. The deterministic chart generator provides a repeatable four-lane piano challenge for each track and difficulty.

## Round and chart contract

`createChart(song, difficulty)` builds one chart containing a finite Normal sequence followed by five copies of that exact sequence for Challenge. Each copy is a complete replay of the song's generated chart, not a new segment. The chart's note budget is influenced by difficulty, the song's BPM, and its stable seed; individual tracks can therefore have different replay lengths and crown targets. `Song.duration` does not terminate or score a run.

Normal clear is recorded as soon as all Normal notes are judged. The same `GameState`, timer, score, and combo continue directly into Challenge without a confirmation screen, button, or restart. Each complete Challenge replay earns one crown and advances its speed. The fifth replay ends with `challenge_complete`; any miss ends immediately with `game_over` and preserves the Normal snapshot and crowns already earned.

`types.ts` defines `Song`, `Chart`, tap/hold/slide notes, `GameState`, judgment and outcome types. `engine.ts` exports deterministic `createChart`, `initialGameState`, `pressLane`, `releaseLane`, `advanceGame`, `hitNote` (tap compatibility), accuracy, rank, star, crown, and speed helpers. `seed.ts` owns deterministic seed and hash functions.

## Input and feedback

All event times are seconds on one monotonic, pausable session clock. The inclusive input window is ±0.19 seconds; PERFECT is within ±0.065 seconds and other accepted inputs are GOOD. Inputs must target the correct lane. A short tap scores on press. A hold starts on press and must stay held through its tail. A slide starts on its source lane and must reach each ordered lane/time checkpoint. Wrong-lane input, an empty tap, an expired note, an early hold release, or a missed slide checkpoint produces MISS and ends the run.

A PERFECT scores 100 and a GOOD 70, plus `2 × min(combo − 1, 100)` streak bonus. Accuracy is `(perfect + 0.75 × good) / (hits + misses) × 100`, rounded to two decimals. Rank thresholds are S ≥95, A ≥85, B ≥70, C ≥50, otherwise D. Normal stars are rated from the accuracy and full combo of the complete Normal snapshot; Challenge crowns count complete replay checkpoints, not elapsed time.

`hooks/use-game-session.ts` adapts inputs, pause/resume, piano notes, haptics, phase changes, and local result persistence. `components/ivory/game.tsx` renders the touch-only board, falling tiles and gesture feedback. Profile schema and mode-separated records are under `lib/storage/`.

## Determinism

Given the same song ID, seed, genre, and difficulty, the chart is byte-for-byte reproducible, including the five replay layouts. When changing chart generation after shipping, version the chart algorithm separately if saved replay compatibility is required.
