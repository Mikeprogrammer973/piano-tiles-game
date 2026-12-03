export type Difficulty = "Easy" | "Normal" | "Hard";
export type PlayMode = "normal" | "challenge";
export type Judgment = "PERFECT" | "GOOD" | "MISS";
export type RoundOutcome = "clear" | "game_over" | "challenge_complete";
export type Genre =
  | "All"
  | "Classical"
  | "Ambient"
  | "Cinematic"
  | "Electronic";

export interface NoteBase {
  id: number;
  lane: number;
  time: number;
  midi: number;
}

/** A single short press, scheduled in seconds from the start of the round. */
export interface TapNote extends NoteBase {
  kind?: "tap";
}

/** Keep the lane pressed from time through endTime. */
export interface HoldNote extends NoteBase {
  kind: "hold";
  endTime: number;
}

export interface SlidePoint {
  lane: number;
  time: number;
}

/** Start at lane/time, then glide through each ordered lane/time point. */
export interface SlideNote extends NoteBase {
  kind: "slide";
  endTime: number;
  path: SlidePoint[];
}

export type Note = TapNote | HoldNote | SlideNote;

/** Original compositions only; no recordings or external services are required. */
export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: Exclude<Genre, "All">;
  bpm: number;
  duration: number;
  difficulty: Difficulty;
  color: string;
  artwork: "nocturne" | "aurora" | "solstice";
  description: string;
  seed: number;
  procedural?: boolean;
}

/**
 * Backing-track piano event played automatically on the round clock (bass and
 * arpeggio). The player's taps trigger the melody; this keeps the song sounding
 * like a full piece between taps, as in Magic Tiles.
 */
export interface AccompanimentNote {
  time: number;
  midi: number;
  /** Relative loudness, 0–1, multiplied by the player's volume setting. */
  volume: number;
}

export interface Chart {
  notes: Note[];
  /** Sorted by time; absent in hand-built test charts. */
  accompaniment?: AccompanimentNote[];
  /** Last note tail plus its late judgment window; never taken from Song.duration. */
  duration: number;
  mode?: PlayMode;
  normalNoteCount?: number;
  challengeNoteCount?: number;
  notesPerCrown?: number;
}

export interface ScoreSnapshot {
  score: number;
  combo: number;
  maxCombo: number;
  hits: number;
  perfect: number;
  good: number;
  misses: number;
}

export interface ActiveManeuver {
  id: number;
  kind: "hold" | "slide";
  /** Touch identifier that owns a slide gesture; undefined for engine-only input. */
  pointerId?: number;
  lane: number;
  startOffset: number;
  grade: Exclude<Judgment, "MISS">;
  nextStep: number;
}

export interface GameState {
  score: number;
  combo: number;
  maxCombo: number;
  hits: number;
  perfect: number;
  good: number;
  misses: number;
  challengeHits: number;
  crowns: number;
  challengeScore: number;
  challengeMaxCombo: number;
  challengePerfect: number;
  challengeGood: number;
  normalCleared: boolean;
  normalSnapshot: ScoreSnapshot | null;
  judged: Set<number>;
  active: ActiveManeuver[];
  heldLanes: number[];
  lastJudgment: Judgment | null;
  lastOffset: number | null;
  lastHoldProgress: number | null;
  lastLane: number | null;
  finished: boolean;
  outcome: RoundOutcome | null;
}
