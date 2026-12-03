# IVORY game domain

The game domain is pure TypeScript: no React, persistence, audio service, network, or platform imports. Catalog entries are original IVORY compositions, not commercial recordings. The deterministic chart generator provides a repeatable four-lane piano challenge for each track and difficulty.

## Round and chart contract

`createChart(song, difficulty)` builds one chart containing a finite Normal sequence followed by five copies of that exact sequence for Challenge. Each copy is a complete replay of the song's generated chart, not a new segment. The chart's note budget is influenced by difficulty, the song's BPM, and its stable seed; individual tracks can therefore have different replay lengths and crown targets. `Song.duration` does not terminate or score a run.

Normal clear is recorded as soon as all Normal notes are judged. The same `GameState`, timer, score, and combo continue directly into Challenge without a confirmation screen, button, or restart. Each complete Challenge replay earns one crown and advances its speed. The fifth replay ends with `challenge_complete`; any miss ends immediately with `game_over` and preserves the Normal snapshot and crowns already earned.

## Chart writing

`createChart` lays the Normal stage on a bar grid of four rhythm units. A unit is a fraction of the song's beat set by difficulty (Easy 1, Normal 0.72, Hard 0.5 beat, never shorter than 0.26 s). Each half-bar draws a rhythm cell: plain quarters and halves, syncopated eighth cells, dotted three-tile cells that work at any tempo, or a rest. Eighth cells are used only when the half-unit gap is at least 0.2 s, so fast songs stay tappable. Difficulty also sets the odds of long tiles (hold / slide) and double tiles. The final Normal note is always a hold on the tonic.

A **double tile** is two tap notes sharing one `time` in different lanes. They have distinct ids and are judged independently, so each needs its own finger and a miss on either ends the run. They never appear on Easy, never back-to-back, and never share a lane with the preceding onset.

Lane choice avoids every lane used by the previous onset, so a finger is never asked to re-tap a lane it has just left. Note ids equal their index in `chart.notes`, and a hold or slide always ends before the next onset.

`chart.accompaniment` is a time-sorted list of `{ time, midi, volume }` events: a genre-specific bass/arpeggio pattern (Alberti figure for Classical, sparse for Ambient, and so on) whose chords follow the same progression as the melody. The session plays it from the game clock; Challenge replays carry time-shifted copies so the backing speeds up with the tiles. Events more than 0.25 s late (after a stall or resume) are skipped rather than played in a burst.

`types.ts` defines `Song`, `Chart`, tap/hold/slide notes, `GameState`, judgment and outcome types. `engine.ts` exports deterministic `createChart`, `initialGameState`, `pressLane`, `releaseLane`, `advanceGame`, `hitNote` (tap compatibility), accuracy, rank, star, crown, and speed helpers. `seed.ts` owns deterministic seed and hash functions.

## Input and feedback

All event times are seconds on one monotonic, pausable session clock. The inclusive input window is ±0.19 seconds; PERFECT is within ±0.065 seconds and other accepted inputs are GOOD. Inputs must target the correct lane. A short tap scores on press. A hold starts on press and must stay held through its tail. A slide starts on its source lane and must reach each ordered lane/time checkpoint. Wrong-lane input, an empty tap, an expired note, an early hold release, or a missed slide checkpoint produces MISS and ends the run.

A PERFECT scores 100 and a GOOD 70, plus `2 × min(combo − 1, 100)` streak bonus. Accuracy is `(perfect + 0.75 × good) / (hits + misses) × 100`, rounded to two decimals. Rank thresholds are S ≥95, A ≥85, B ≥70, C ≥50, otherwise D. Normal stars are rated from the accuracy and full combo of the complete Normal snapshot; Challenge crowns count complete replay checkpoints, not elapsed time.

`hooks/use-game-session.ts` adapts inputs, pause/resume, piano notes, haptics, phase changes, and local result persistence. `components/ivory/game.tsx` renders the touch-only board, falling tiles and gesture feedback. Profile schema and mode-separated records are under `lib/storage/`.

## Determinism

Given the same song ID, seed, genre, and difficulty, the chart is byte-for-byte reproducible, including the five replay layouts. When changing chart generation after shipping, version the chart algorithm separately if saved replay compatibility is required.
