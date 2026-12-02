import { createSeededRandom, hashString } from "./seed";
import type {
  ActiveManeuver,
  Chart,
  Difficulty,
  GameState,
  Genre,
  Judgment,
  Note,
  Song,
} from "./types";

export const WINDOW_SECONDS = 0.19;
const PERFECT_WINDOW_SECONDS = 0.065;
const GOOD_WINDOW_SECONDS = 0.14;
const EPSILON = 1e-9;
const HOLD_TAIL_TOLERANCE_SECONDS = 0.03;
export const TILE_EXIT_SECONDS = 0.6;
export const TILE_TARGET_Y_RATIO = 0.78;
export const TILE_TRAVEL_VIEWPORTS = 1.55;
export const LEAD_IN_SECONDS = 2;
const MAX_CROWNS = 5;
const CHALLENGE_RAMP = 0.15;
const MAX_CHALLENGE_SPEED = 2;

/** Time from a note's impact timestamp until its rendered rectangle fully exits the board. */
export function getTileExitSeconds(boardHeight: number, tileHeight: number, speedMultiplier: number): number {
  if (![boardHeight, tileHeight, speedMultiplier].every(Number.isFinite) || boardHeight <= 0 || tileHeight < 0 || speedMultiplier <= 0) {
    return TILE_EXIT_SECONDS;
  }
  const fallSpeed = (boardHeight / TILE_TRAVEL_VIEWPORTS) * speedMultiplier;
  const remainingDistance = boardHeight * (1 - TILE_TARGET_Y_RATIO) + tileHeight / 2;
  return remainingDistance / fallSpeed;
}

interface MusicalProfile {
  scale: number[];
  progression: number[];
  motifs: number[][];
  lanes: number[];
}

const PROFILES: Record<Exclude<Genre, "All">, MusicalProfile> = {
  Classical: {
    scale: [0, 2, 3, 5, 7, 8, 11],
    progression: [0, 3, 4, 0],
    motifs: [[0, 2, 4, 3, 2, 1, 0, -1], [0, 1, 3, 5, 4, 2, 1, 0], [2, 4, 3, 1, 0, -1, 1, 0]],
    lanes: [0, 1, 2, 3, 2, 1, 0, 2],
  },
  Ambient: {
    scale: [0, 2, 4, 7, 9],
    progression: [0, 2, 3, 0],
    motifs: [[0, 2, 1, 3, 2, 4, 2, 0], [0, 1, 2, 1, 0, -1, 1, 2], [2, 3, 1, 0, 1, 2, 4, 2]],
    lanes: [0, 2, 1, 3, 2, 0, 3, 1],
  },
  Cinematic: {
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 5, 3, 4],
    motifs: [[0, 2, 3, 4, 5, 4, 2, 0], [0, 0, 2, 4, 6, 5, 3, 1], [4, 2, 0, 1, 3, 5, 4, 2]],
    lanes: [0, 1, 3, 2, 0, 2, 3, 1],
  },
  Electronic: {
    scale: [0, 2, 3, 5, 7, 9, 10],
    progression: [0, 2, 5, 3],
    motifs: [[0, 4, 2, 4, 0, 3, 1, 3], [0, 2, 0, 5, 3, 2, 4, 1], [2, 4, 1, 3, 0, 4, 2, 1]],
    lanes: [0, 3, 1, 2, 3, 0, 2, 1],
  },
};

function bounded(value: number, fallback: number, minimum: number, maximum: number) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, value)) : fallback;
}

function scalePitch(root: number, degree: number, scale: number[]): number {
  const octave = Math.floor(degree / scale.length);
  const index = ((degree % scale.length) + scale.length) % scale.length;
  return Math.max(48, Math.min(84, root + octave * 12 + scale[index]));
}

/** Speed rises at chart-specific crown checkpoints. */
export function getChallengeSpeed(challengeNotes: number, notesPerCrown: number): number {
  const target = Math.max(1, Math.floor(notesPerCrown));
  return Math.min(MAX_CHALLENGE_SPEED, Math.pow(1 + CHALLENGE_RAMP, 1 + Math.floor(Math.max(0, challengeNotes) / target)));
}

export function getCrowns(state: GameState): 0 | 1 | 2 | 3 | 4 | 5 {
  return Math.min(MAX_CROWNS, state.crowns) as 0 | 1 | 2 | 3 | 4 | 5;
}

/**
 * Deterministically creates a finite Normal stage followed by five Challenge
 * crowns. Song.duration is deliberately not read: a miss or five crowns ends play.
 */
export function createChart(song: Song, difficulty: Difficulty): Chart {
  const bpm = bounded(song.bpm, 96, 48, 160);
  const beat = 60 / bpm;
  const baseSpacing = difficulty === "Easy" ? beat : difficulty === "Hard" ? beat * 0.5 : beat * 0.72;
  const random = createSeededRandom(song.seed ^ hashString(song.id) ^ hashString(song.genre));
  const baseNormalCount = difficulty === "Easy" ? 32 : difficulty === "Hard" ? 72 : 48;
  const tempoFactor = bounded(bpm / 96, 0.75, 0.75, 1.3);
  const phraseCount = Math.max(3, Math.round(baseNormalCount * tempoFactor / 8) + Math.floor(random() * 3) - 1);
  const normalNoteCount = phraseCount * 8;
  const notesPerCrown = normalNoteCount;
  const challengeNoteCount = normalNoteCount * MAX_CROWNS;
  const profile = PROFILES[song.genre] ?? PROFILES.Classical;
  const root = 48 + [0, 2, 4, 5, 7, 9][Math.floor(random() * 6)];
  const motif = profile.motifs[Math.floor(random() * profile.motifs.length)];
  const laneOffset = Math.floor(random() * 4);
  const mirror = random() < 0.5;
  const normalNotes: Note[] = [];
  let cursor = LEAD_IN_SECONDS;
  let lastLane = -1;

  for (let index = 0; index < normalNoteCount; index += 1) {
    const ornament = random();
    const phrase = Math.floor(index / 16);
    const harmony = profile.progression[Math.floor(phrase / 2) % profile.progression.length];
    const contour = motif[index % motif.length];
    const degree = profile.scale.length + harmony + contour + (ornament > 0.55 ? 1 : 0);
    let lane = (profile.lanes[index % profile.lanes.length] + laneOffset) % 4;
    if (mirror && phrase % 2 === 1) lane = 3 - lane;
    if (lane === lastLane) lane = (lane + 1 + Math.floor(random() * 2)) % 4;

    const roll = random();
    const kind = index > 2 && index % 13 === 8 && roll < 0.72
      ? "slide"
      : index > 2 && index % 9 === 5 && roll < 0.8
        ? "hold"
        : "tap";
    const duration = kind === "slide" ? beat * 0.75 : kind === "hold" ? beat * 1.5 : 0;
    const time = Math.round(cursor * 1e6) / 1e6;
    const midi = scalePitch(root, degree, profile.scale);

    if (kind === "slide") {
      const direction = lane >= 2 ? -1 : 1;
      const firstLane = lane + direction;
      const lastSlideLane = firstLane + direction;
      normalNotes.push({
        id: index,
        lane,
        time,
        midi,
        kind: "slide",
        endTime: time + duration,
        path: [
          { lane: firstLane, time: time + duration / 2 },
          { lane: lastSlideLane, time: time + duration },
        ],
      });
      lastLane = lastSlideLane;
    } else if (kind === "hold") {
      normalNotes.push({ id: index, lane, time, midi, kind: "hold", endTime: time + duration });
      lastLane = lane;
    } else {
      normalNotes.push({ id: index, lane, time, midi, kind: "tap" });
      lastLane = lane;
    }
    const rest = kind === "slide" ? duration + baseSpacing * 0.2 : kind === "hold" ? duration + baseSpacing : baseSpacing;
    cursor += rest;
  }

  const normalTail = normalNotes.reduce((latest, note) => Math.max(latest, note.kind === "hold" || note.kind === "slide" ? note.endTime : note.time), LEAD_IN_SECONDS);
  const loopSpan = normalTail - LEAD_IN_SECONDS + baseSpacing;
  const notes: Note[] = [...normalNotes];
  let challengeStart = normalTail + baseSpacing;
  for (let crown = 0; crown < MAX_CROWNS; crown += 1) {
    const speed = getChallengeSpeed(crown * notesPerCrown, notesPerCrown);
    for (const original of normalNotes) {
      const shift = (value: number) => challengeStart + (value - LEAD_IN_SECONDS) / speed;
      const id = normalNoteCount + crown * normalNoteCount + original.id;
      if (original.kind === "slide") {
        notes.push({
          ...original,
          id,
          time: shift(original.time),
          endTime: shift(original.endTime),
          path: original.path.map((point) => ({ ...point, time: shift(point.time) })),
        });
      } else if (original.kind === "hold") {
        notes.push({ ...original, id, time: shift(original.time), endTime: shift(original.endTime) });
      } else {
        notes.push({ ...original, id, time: shift(original.time) });
      }
    }
    challengeStart += loopSpan / speed;
  }
  const tail = notes.reduce((latest, note) => Math.max(latest, note.kind === "hold" || note.kind === "slide" ? note.endTime : note.time), 0);
  return { notes, duration: tail + WINDOW_SECONDS + 0.05, normalNoteCount, challengeNoteCount, notesPerCrown };
}

export function initialGameState(): GameState {
  return {
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    perfect: 0,
    good: 0,
    misses: 0,
    challengeHits: 0,
    crowns: 0,
    challengeScore: 0,
    challengeMaxCombo: 0,
    challengePerfect: 0,
    challengeGood: 0,
    normalCleared: false,
    normalSnapshot: null,
    judged: new Set<number>(),
    active: [],
    heldLanes: [],
    lastJudgment: null,
    lastOffset: null,
    lastHoldProgress: null,
    lastLane: null,
    finished: false,
    outcome: null,
  };
}

function gradeOffset(offset: number): Exclude<Judgment, "MISS"> {
  return Math.abs(offset) <= PERFECT_WINDOW_SECONDS + EPSILON ? "PERFECT" : "GOOD";
}

function removeActive(active: ActiveManeuver[], id: number) {
  return active.filter((item) => item.id !== id);
}

function completeNote(
  state: GameState,
  chart: Chart,
  note: Note,
  grade: Exclude<Judgment, "MISS">,
  offset: number,
  scoreMultiplier = 1,
  holdProgress: number | null = null,
): GameState {
  const combo = state.combo + 1;
  const judged = new Set(state.judged);
  judged.add(note.id);
  const normalCount = chart.normalNoteCount ?? chart.notes.length;
  const isChallenge = note.id >= normalCount;
  const points = Math.round((grade === "PERFECT" ? 100 : 70) * scoreMultiplier) + Math.min(combo - 1, 100) * 2;
  const challengeHits = state.challengeHits + (isChallenge ? 1 : 0);
  const challengeFinished = chart.challengeNoteCount !== undefined && challengeHits >= chart.challengeNoteCount;
  const crownTarget = Math.max(1, chart.notesPerCrown ?? chart.normalNoteCount ?? chart.notes.length);
  const crowns = Math.min(MAX_CROWNS, Math.floor(challengeHits / crownTarget));
  const normalCleared = state.normalCleared || (!isChallenge && judged.size >= normalCount);
  const normalSnapshot = !state.normalSnapshot && normalCleared
    ? {
        score: state.score + points,
        combo,
        maxCombo: Math.max(state.maxCombo, combo),
        hits: state.hits + 1,
        perfect: state.perfect + (grade === "PERFECT" ? 1 : 0),
        good: state.good + (grade === "GOOD" ? 1 : 0),
        misses: state.misses,
      }
    : state.normalSnapshot;
  const allChartNotesDone = judged.size >= chart.notes.length;
  const finished = challengeFinished || allChartNotesDone;
  const challengeScore = state.challengeScore + (isChallenge ? points : 0);
  return {
    ...state,
    judged,
    active: removeActive(state.active, note.id),
    score: state.score + points,
    combo,
    maxCombo: Math.max(state.maxCombo, combo),
    hits: state.hits + 1,
    perfect: state.perfect + (grade === "PERFECT" ? 1 : 0),
    good: state.good + (grade === "GOOD" ? 1 : 0),
    challengeHits,
    crowns,
    challengeScore,
    challengeMaxCombo: isChallenge ? Math.max(state.challengeMaxCombo, combo) : state.challengeMaxCombo,
    challengePerfect: state.challengePerfect + (isChallenge && grade === "PERFECT" ? 1 : 0),
    challengeGood: state.challengeGood + (isChallenge && grade === "GOOD" ? 1 : 0),
    normalCleared,
    normalSnapshot,
    lastJudgment: grade,
    lastOffset: offset,
    lastHoldProgress: note.kind === "hold" ? holdProgress : null,
    lastLane: note.lane,
    finished,
    outcome: finished ? (challengeFinished ? "challenge_complete" : "clear") : null,
  };
}

function gameOver(state: GameState, lane: number, offset: number | null = null): GameState {
  if (state.finished) return state;
  return {
    ...state,
    misses: state.misses + 1,
    combo: 0,
    lastJudgment: "MISS",
    lastOffset: offset,
    lastHoldProgress: null,
    lastLane: lane,
    finished: true,
    outcome: "game_over",
  };
}

function lookupNote(chart: Chart, id: number) {
  return chart.notes.find((note) => note.id === id);
}

/** Advance hold tails and expire unplayed input. The first missed event ends the run. */
export function advanceGame(state: GameState, chart: Chart, time: number, tileExitSeconds = TILE_EXIT_SECONDS): GameState {
  if (state.finished || !Number.isFinite(time) || time < 0) return state;
  let next = state;
  for (const active of state.active) {
    const note = lookupNote(chart, active.id);
    if (!note) continue;
    if (active.kind === "hold" && note.kind === "hold" && next.heldLanes.includes(active.lane) && time >= note.endTime - HOLD_TAIL_TOLERANCE_SECONDS) {
      const tailOffset = time - note.endTime;
      const grade: Exclude<Judgment, "MISS"> = active.grade === "GOOD" || gradeOffset(tailOffset) === "GOOD" ? "GOOD" : "PERFECT";
      next = completeNote(next, chart, note, grade, tailOffset, 1, 1);
      if (next.finished) return next;
    } else if (active.kind === "slide" && note.kind === "slide") {
      const point = note.path[active.nextStep];
      if (point && time - point.time > WINDOW_SECONDS + EPSILON) return gameOver(next, point.lane, time - point.time);
    }
  }
  for (const note of chart.notes) {
    if (next.judged.has(note.id) || next.active.some((item) => item.id === note.id)) continue;
    if (time - note.time > tileExitSeconds + EPSILON) return gameOver(next, note.lane, time - note.time);
  }
  return next;
}

/** Start a tile input; direct tile touches use the tile hitbox, while slide checkpoints remain timed. */
export function pressLane(
  state: GameState,
  chart: Chart,
  lane: number,
  time: number,
  touchedNoteId?: number,
  strictTileTouch = false,
  tileExitSeconds = TILE_EXIT_SECONDS,
  pointerId?: number,
): { state: GameState; note?: Note } {
  if (state.finished || !Number.isFinite(time) || time < 0 || !Number.isInteger(lane) || lane < 0 || lane > 3) return { state };
  let current = advanceGame(state, chart, time, tileExitSeconds);
  if (current.finished) return { state: current };
  const activeSlide = current.active.find((active) => active.kind === "slide" && active.pointerId === pointerId);
  if (!activeSlide && current.heldLanes.includes(lane)) return { state: current };
  if (!activeSlide) {
    const heldLanes = current.heldLanes.includes(lane) ? current.heldLanes : [...current.heldLanes, lane];
    current = { ...current, heldLanes };
  }

  if (activeSlide) {
    const note = lookupNote(chart, activeSlide.id);
    if (!note || note.kind !== "slide") return { state: gameOver(current, lane) };
    const point = note.path[activeSlide.nextStep];
    if (!point || point.lane !== lane || Math.abs(point.time - time) > WINDOW_SECONDS + EPSILON) {
      return { state: gameOver(current, lane, time - (point?.time ?? time)) };
    }
    const offset = time - point.time;
    const grade: Exclude<Judgment, "MISS"> = activeSlide.grade === "GOOD" || gradeOffset(offset) === "GOOD" ? "GOOD" : "PERFECT";
    if (activeSlide.nextStep + 1 === note.path.length) {
      return { state: completeNote({ ...current, active: removeActive(current.active, note.id) }, chart, note, grade, offset), note };
    }
    const active = current.active.map((item) => item.id === note.id ? { ...item, nextStep: item.nextStep + 1, grade } : item);
    return { state: { ...current, active, lastJudgment: grade, lastOffset: offset, lastHoldProgress: null, lastLane: lane }, note };
  }

  if (strictTileTouch && touchedNoteId === undefined) return { state: gameOver(current, lane) };
  if (touchedNoteId !== undefined) {
    const touched = lookupNote(chart, touchedNoteId);
    if (!touched || touched.lane !== lane || current.judged.has(touched.id) || current.active.some((item) => item.id === touched.id)) {
      return { state: gameOver(current, lane) };
    }
    const offset = time - touched.time;
    const grade = gradeOffset(offset);
    if (!touched.kind || touched.kind === "tap") {
      return { state: completeNote(current, chart, touched, grade, offset), note: touched };
    }
    if (touched.kind === "slide") current = { ...current, heldLanes: current.heldLanes.filter((heldLane) => heldLane !== lane) };
    const active: ActiveManeuver = { id: touched.id, kind: touched.kind, pointerId, lane, startOffset: offset, grade, nextStep: 0 };
    return {
      state: {
        ...current,
        active: [...current.active, active],
        lastJudgment: touched.kind === "hold" ? null : grade,
        lastOffset: touched.kind === "hold" ? null : offset,
        lastHoldProgress: null,
        lastLane: lane,
      },
      note: touched,
    };
  }

  let closest: Note | undefined;
  let distance = Infinity;
  for (const candidate of chart.notes) {
    const offset = Math.abs(candidate.time - time);
    if (candidate.lane !== lane || current.judged.has(candidate.id) || current.active.some((item) => item.id === candidate.id) || offset > WINDOW_SECONDS + EPSILON) continue;
    if (offset < distance) { closest = candidate; distance = offset; }
  }
  if (!closest) return { state: gameOver(current, lane) };
  const offset = time - closest.time;
  const grade = gradeOffset(offset);
  if (!closest.kind || closest.kind === "tap") return { state: completeNote(current, chart, closest, grade, offset), note: closest };
  if (closest.kind === "slide") current = { ...current, heldLanes: current.heldLanes.filter((heldLane) => heldLane !== lane) };
  const active: ActiveManeuver = { id: closest.id, kind: closest.kind, pointerId, lane, startOffset: offset, grade, nextStep: 0 };
  return {
    state: {
      ...current,
      active: [...current.active, active],
      lastJudgment: closest.kind === "hold" ? null : grade,
      lastOffset: closest.kind === "hold" ? null : offset,
      lastHoldProgress: null,
      lastLane: lane,
    },
    note: closest,
  };
}

/** Release a lane; a hold must reach its tail and a slide must reach its endpoint. */
export function releaseLane(state: GameState, chart: Chart, lane: number, time: number, tileExitSeconds = TILE_EXIT_SECONDS, pointerId?: number): GameState {
  if (state.finished || !Number.isFinite(time) || time < 0 || !Number.isInteger(lane) || lane < 0 || lane > 3) return state;
  const activeSlide = state.active.find((item) => item.kind === "slide" && item.pointerId === pointerId);
  if (!state.heldLanes.includes(lane) && !activeSlide) return state;
  let current = advanceGame(state, chart, time, tileExitSeconds);
  if (current.finished) return { ...current, heldLanes: current.heldLanes.filter((item) => item !== lane) };
  const heldLanes = current.heldLanes.filter((item) => item !== lane);
  current = { ...current, heldLanes };
  const active = current.active.find((item) => item.lane === lane && item.kind === "hold");
  if (active) {
    const note = lookupNote(chart, active.id);
    if (!note || note.kind !== "hold") return gameOver(current, lane, time);
    const duration = Math.max(EPSILON, note.endTime - note.time);
    const holdProgress = Math.max(0, Math.min(1, (time - note.time) / duration));
    const scoreMultiplier = 0.25 + holdProgress * 0.75;
    const grade: Exclude<Judgment, "MISS"> = holdProgress >= 0.98 && active.grade === "PERFECT" ? "PERFECT" : "GOOD";
    return completeNote(current, chart, note, grade, time - note.endTime, scoreMultiplier, holdProgress);
  }
  const slide = current.active.find((item) => item.kind === "slide" && item.pointerId === pointerId);
  if (slide) return gameOver(current, lane);
  return current;
}

/** Compatibility helper for ordinary short taps and tap-only chart tests. */
export function hitNote(state: GameState, chart: Chart, lane: number, time: number): { state: GameState; note?: Note } {
  const result = pressLane(state, chart, lane, time);
  if (result.note?.kind === "hold" || result.note?.kind === "slide") return result;
  return { ...result, state: releaseLane(result.state, chart, lane, time) };
}

function accuracyFrom(hits: number, perfect: number, good: number, misses: number): number {
  const attempts = hits + misses;
  if (attempts === 0) return 0;
  return Math.round(Math.max(0, Math.min(100, (perfect + good * 0.75) / attempts * 100)) * 100) / 100;
}

export function getAccuracy(state: GameState): number {
  return accuracyFrom(state.hits, state.perfect, state.good, state.misses);
}

export function getNormalAccuracy(state: GameState): number {
  const snapshot = state.normalSnapshot;
  return snapshot ? accuracyFrom(snapshot.hits, snapshot.perfect, snapshot.good, snapshot.misses) : getAccuracy(state);
}

export function getChallengeAccuracy(state: GameState): number {
  const misses = state.normalCleared && state.outcome === "game_over" ? state.misses : 0;
  return accuracyFrom(state.challengeHits, state.challengePerfect, state.challengeGood, misses);
}

export function getRank(state: GameState): "S" | "A" | "B" | "C" | "D" {
  const accuracy = getAccuracy(state);
  if (accuracy >= 95) return "S";
  if (accuracy >= 85) return "A";
  if (accuracy >= 70) return "B";
  if (accuracy >= 50) return "C";
  return "D";
}

export function getStars(state: GameState): 0 | 1 | 2 | 3 {
  if (!state.normalCleared) return 0;
  const snapshot = state.normalSnapshot;
  if (!snapshot || snapshot.hits === 0) return 0;
  const weightedHits = snapshot.perfect + snapshot.good * 0.75;
  const twoStarTarget = Math.ceil(snapshot.hits * 0.9);
  const threeStarTarget = Math.ceil(snapshot.hits * 0.98);
  const fullCombo = snapshot.maxCombo === snapshot.hits;
  if (weightedHits >= threeStarTarget && fullCombo) return 3;
  if (weightedHits >= twoStarTarget) return 2;
  return 1;
}
