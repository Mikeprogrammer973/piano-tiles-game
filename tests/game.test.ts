import { describe, expect, it } from "vitest";
import { generateSong, SONGS } from "../lib/game/catalog";
import {
  advanceGame,
  createChart,
  getAccuracy,
  getChallengeSpeed,
  getCrowns,
  getTileExitSeconds,
  getRank,
  getStars,
  hitNote,
  initialGameState,
  pressLane,
  releaseLane,
  WINDOW_SECONDS,
  getLiveStars,
} from "../lib/game/engine";
import type { Chart, GameState, Note } from "../lib/game/types";

const song = SONGS[0];
const simpleChart = (notes: Note[], normalNoteCount = notes.length, challengeNoteCount: number | undefined = undefined, notesPerCrown = 1): Chart => ({
  notes,
  duration: 20,
  normalNoteCount,
  challengeNoteCount,
  notesPerCrown,
});

function tap(state: GameState, chart: Chart, note: Note): GameState {
  return hitNote(state, chart, note.lane, note.time).state;
}

describe("music-derived replay chart", () => {
  it("builds a deterministic Normal chart and five complete copies for Challenge", () => {
    const chart = createChart(song, "Normal");
    const repeated = createChart(song, "Normal");
    expect(chart.notes).toEqual(repeated.notes);
    expect(chart.challengeNoteCount).toBe(chart.normalNoteCount! * 5);
    expect(chart.notes).toHaveLength(chart.normalNoteCount! * 6);
    const normal = chart.notes.slice(0, chart.normalNoteCount!);
    for (let crown = 0; crown < 5; crown += 1) {
      const replay = chart.notes.slice(chart.normalNoteCount! * (crown + 1), chart.normalNoteCount! * (crown + 2));
      expect(replay.map((note) => [note.lane, note.midi, note.kind])).toEqual(normal.map((note) => [note.lane, note.midi, note.kind]));
    }
    expect(chart.notesPerCrown).toBe(chart.normalNoteCount);
    for (const note of chart.notes) {
      if (note.kind !== "hold") continue;
      const next = chart.notes[note.id + 1];
      if (next) expect(next.time).toBeGreaterThanOrEqual(note.endTime);
    }
  });

  it("uses each complete song replay as a faster, song-specific crown checkpoint", () => {
    const chart = createChart(song, "Normal");
    const target = chart.notesPerCrown!;
    expect(getChallengeSpeed(0, target)).toBeGreaterThan(1);
    expect(getChallengeSpeed(target, target)).toBeGreaterThan(getChallengeSpeed(0, target));
    expect(getChallengeSpeed(target * 5, target)).toBeLessThanOrEqual(2);
    const alternateSong = { ...song, id: `${song.id}-different`, seed: song.seed + 79 };
    const alternateChart = createChart(alternateSong, "Normal");
    expect(alternateChart.normalNoteCount).not.toBe(chart.normalNoteCount);
    expect(alternateChart.notesPerCrown).toBe(alternateChart.normalNoteCount);
  });
});

const DIFFICULTIES = ["Easy", "Normal", "Hard"] as const;
const everySong = [...SONGS, ...[11, 22, 33, 44].map((seed) => generateSong(seed * 7919))];

describe("Magic Tiles style chart", () => {
  it("keeps every song and difficulty playable: sequential ids, valid lanes, no re-tap of a lane too soon", () => {
    for (const candidate of everySong) {
      for (const difficulty of DIFFICULTIES) {
        const chart = createChart(candidate, difficulty);
        const normal = chart.notes.slice(0, chart.normalNoteCount!);
        const label = `${candidate.id}/${difficulty}`;
        chart.notes.forEach((note, index) => {
          expect(`${label}#${index}:${note.id}`).toBe(`${label}#${index}:${index}`);
          expect(note.lane).toBeGreaterThanOrEqual(0);
          expect(note.lane).toBeLessThanOrEqual(3);
          expect(note.midi).toBeGreaterThanOrEqual(48);
          expect(note.midi).toBeLessThanOrEqual(84);
        });
        const onsets = [...new Set(normal.map((note) => note.time))];
        for (let index = 1; index < onsets.length; index += 1) {
          expect(onsets[index] - onsets[index - 1]).toBeGreaterThanOrEqual(0.19);
        }
        for (let index = 1; index < normal.length; index += 1) {
          for (let earlier = index - 1; earlier >= 0 && normal[index].time - normal[earlier].time < 0.3; earlier -= 1) {
            if (normal[index].time === normal[earlier].time) continue;
            expect(`${label}: ${earlier}->${index} lane ${normal[earlier].lane}`).not.toBe(`${label}: ${earlier}->${index} lane ${normal[index].lane}`);
          }
        }
      }
    }
  });

  it("varies the rhythm instead of spacing every tile evenly", () => {
    for (const candidate of SONGS) {
      for (const difficulty of DIFFICULTIES) {
        const chart = createChart(candidate, difficulty);
        const onsets = [...new Set(chart.notes.slice(0, chart.normalNoteCount!).map((note) => note.time))];
        const gaps = new Set<number>();
        for (let index = 1; index < onsets.length; index += 1) gaps.add(Math.round((onsets[index] - onsets[index - 1]) * 1000));
        expect(gaps.size).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("adds double tiles from Normal upward, never on Easy, always as two taps in different lanes", () => {
    let normalDoubles = 0;
    let hardDoubles = 0;
    for (const candidate of SONGS) {
      for (const difficulty of DIFFICULTIES) {
        const chart = createChart(candidate, difficulty);
        const groups = new Map<number, Note[]>();
        for (const note of chart.notes.slice(0, chart.normalNoteCount!)) groups.set(note.time, [...(groups.get(note.time) ?? []), note]);
        for (const group of groups.values()) {
          expect(group.length).toBeLessThanOrEqual(2);
          if (group.length < 2) continue;
          expect(difficulty).not.toBe("Easy");
          expect(group[0].lane).not.toBe(group[1].lane);
          expect(group.every((note) => !note.kind || note.kind === "tap")).toBe(true);
          if (difficulty === "Normal") normalDoubles += 1;
          else hardDoubles += 1;
        }
      }
    }
    expect(normalDoubles).toBeGreaterThan(0);
    expect(hardDoubles).toBeGreaterThan(normalDoubles);
  });

  it("closes the Normal stage on a long held tile and repeats it in every Challenge replay", () => {
    for (const difficulty of DIFFICULTIES) {
      const chart = createChart(song, difficulty);
      const count = chart.normalNoteCount!;
      for (let replay = 0; replay <= 5; replay += 1) {
        const last = chart.notes[replay * count + count - 1];
        expect(last.kind).toBe("hold");
      }
    }
  });

  it("generates a sorted piano backing track inside the bundled sample range, repeated for each Challenge replay", () => {
    const chart = createChart(song, "Normal");
    const events = chart.accompaniment!;
    expect(events.length).toBeGreaterThan(0);
    expect(events.length % 6).toBe(0);
    for (let index = 0; index < events.length; index += 1) {
      if (index > 0) expect(events[index].time).toBeGreaterThanOrEqual(events[index - 1].time);
      expect(events[index].midi).toBeGreaterThanOrEqual(48);
      expect(events[index].midi).toBeLessThanOrEqual(84);
      expect(events[index].volume).toBeGreaterThan(0);
      expect(events[index].volume).toBeLessThanOrEqual(1);
    }
    expect(events[0].time).toBeGreaterThanOrEqual(2);
    const perReplay = events.length / 6;
    const normalPitches = events.slice(0, perReplay).map((event) => event.midi);
    const secondReplayPitches = events.filter((event) => event.time > chart.notes[chart.normalNoteCount!].time - 0.01).slice(0, perReplay).map((event) => event.midi);
    expect(secondReplayPitches).toEqual(normalPitches);
    expect(createChart(song, "Normal").accompaniment).toEqual(events);
  });
});

describe("live star preview", () => {
  const withHits = (hits: number, perfect: number, good: number, maxCombo = hits) => ({
    ...initialGameState(),
    hits,
    perfect,
    good,
    maxCombo,
    combo: maxCombo,
  });

  it("shows nothing before the first hit and ignores an empty chart", () => {
    expect(getLiveStars(initialGameState(), 48)).toBe(0);
    expect(getLiveStars(withHits(5, 5, 0), 0)).toBe(0);
  });

  it("earns a star per third of the song but never the last one before the clear", () => {
    expect(getLiveStars(withHits(15, 15, 0), 48)).toBe(0);
    expect(getLiveStars(withHits(16, 16, 0), 48)).toBe(1);
    expect(getLiveStars(withHits(32, 32, 0), 48)).toBe(2);
    expect(getLiveStars(withHits(47, 47, 0), 48)).toBe(2);
  });

  it("caps the preview by accuracy so far, with the same thresholds as the result", () => {
    expect(getLiveStars(withHits(32, 10, 22), 48)).toBe(1);
    expect(getLiveStars(withHits(32, 20, 12), 48)).toBe(2);
    expect(getLiveStars(withHits(32, 32, 0, 20), 48)).toBe(2);
  });

  it("matches getStars once the Normal stage is cleared", () => {
    const cleared = {
      ...withHits(48, 48, 0),
      normalCleared: true,
      normalSnapshot: { score: 1, combo: 48, maxCombo: 48, hits: 48, perfect: 48, good: 0, misses: 0 },
    };
    expect(getLiveStars(cleared, 48)).toBe(getStars(cleared));
    expect(getLiveStars(cleared, 48)).toBe(3);
  });
});

describe("double tiles in the engine", () => {
  it("scores both tiles of a double with two fingers and clears only after both", () => {
    const left: Note = { id: 0, lane: 0, time: 1, midi: 60, kind: "tap" };
    const right: Note = { id: 1, lane: 3, time: 1, midi: 67, kind: "tap" };
    const chart = simpleChart([left, right], 2);
    let state = pressLane(initialGameState(), chart, 0, 1, left.id, true, 0.6, 1).state;
    expect(state.hits).toBe(1);
    expect(state.finished).toBe(false);
    state = pressLane(state, chart, 3, 1.01, right.id, true, 0.6, 2).state;
    expect(state.hits).toBe(2);
    expect(state.combo).toBe(2);
    expect(state.misses).toBe(0);
    expect(state.normalCleared).toBe(true);
  });

  it("ends the run when one tile of a double is left untouched", () => {
    const left: Note = { id: 0, lane: 0, time: 1, midi: 60, kind: "tap" };
    const right: Note = { id: 1, lane: 3, time: 1, midi: 67, kind: "tap" };
    const chart = simpleChart([left, right], 2);
    let state = pressLane(initialGameState(), chart, 0, 1, left.id, true, 0.6, 1).state;
    state = advanceGame(state, chart, 1 + 0.6 + 0.01, 0.6);
    expect(state.outcome).toBe("game_over");
    expect(state.lastLane).toBe(3);
  });
});

describe("continuous Normal → Challenge state", () => {
  it("saves a Normal clear snapshot and continues without finishing the run", () => {
    const notes: Note[] = [
      { id: 0, lane: 0, time: 1, midi: 60 },
      { id: 1, lane: 1, time: 2, midi: 62 },
    ];
    const chart = simpleChart(notes, 1, 1, 1);
    let state = tap(initialGameState(), chart, notes[0]);
    expect(state.normalCleared).toBe(true);
    expect(state.normalSnapshot?.hits).toBe(1);
    expect(state.finished).toBe(false);
    expect(state.outcome).toBeNull();
    state = tap(state, chart, notes[1]);
    expect(state.finished).toBe(true);
    expect(state.outcome).toBe("challenge_complete");
    expect(getCrowns(state)).toBe(1);
  });

  it("awards one crown only after each full song replay and stops at five", () => {
    const notes: Note[] = Array.from({ length: 6 }, (_, id) => ({ id, lane: id % 4, time: id + 1, midi: 60 + id }));
    const chart = simpleChart(notes, 1, 5, 1);
    let state = initialGameState();
    state = tap(state, chart, notes[0]);
    for (const note of notes.slice(1)) {
      state = tap(state, chart, note);
      expect(getCrowns(state)).toBe(note.id);
      if (note.id < 5) expect(state.finished).toBe(false);
    }
    expect(state.outcome).toBe("challenge_complete");
    expect(getCrowns(state)).toBe(5);
  });

  it("ends immediately on a wrong lane or an expired unplayed tile", () => {
    const notes: Note[] = [
      { id: 0, lane: 0, time: 1, midi: 60 },
      { id: 1, lane: 1, time: 2, midi: 62 },
    ];
    const chart = simpleChart(notes, 2);
    const wrongLane = hitNote(initialGameState(), chart, 3, 1).state;
    expect(wrongLane.finished).toBe(true);
    expect(wrongLane.outcome).toBe("game_over");
    let state = tap(initialGameState(), chart, notes[0]);
    const tileExitSeconds = getTileExitSeconds(800, 150, 1);
    state = advanceGame(state, chart, notes[1].time + 0.3, tileExitSeconds);
    expect(state.finished).toBe(false);
    state = advanceGame(state, chart, notes[1].time + tileExitSeconds + 0.01, tileExitSeconds);
    expect(state.outcome).toBe("game_over");
    expect(state.misses).toBe(1);
  });

  it("uses the same geometry-based exit deadline for untouched tap, hold and slide tiles", () => {
    const tileExitSeconds = getTileExitSeconds(800, 150, 1);
    const notes: Note[] = [
      { id: 0, lane: 0, time: 1, midi: 60, kind: "tap" },
      { id: 1, lane: 1, time: 3, endTime: 4, midi: 62, kind: "hold" },
      { id: 2, lane: 2, time: 5, endTime: 6, midi: 64, kind: "slide", path: [{ lane: 3, time: 6 }] },
    ];
    const exitChart = simpleChart(notes, 3);
    const visible = advanceGame(initialGameState(), exitChart, 1 + 0.3, tileExitSeconds);
    expect(visible.finished).toBe(false);

    const holdChart = simpleChart([notes[1]]);
    const stillVisibleHold = advanceGame(initialGameState(), holdChart, 3 + 0.3, tileExitSeconds);
    expect(stillVisibleHold.finished).toBe(false);
    const missedHold = advanceGame(initialGameState(), holdChart, 3 + tileExitSeconds + 0.01, tileExitSeconds);
    expect(missedHold.outcome).toBe("game_over");
    expect(missedHold.lastLane).toBe(1);

    const slideChart = simpleChart([notes[2]]);
    const missedSlide = advanceGame(initialGameState(), slideChart, 5 + tileExitSeconds + 0.01, tileExitSeconds);
    expect(missedSlide.outcome).toBe("game_over");
    expect(missedSlide.lastLane).toBe(2);
  });

  it("accepts a touch on the visible tile outside the old timing window but misses an empty touch zone", () => {
    const note: Note = { id: 0, lane: 2, time: 1, midi: 64 };
    const chart = simpleChart([note]);
    const tappedTile = pressLane(initialGameState(), chart, note.lane, 0.2, note.id, true);
    expect(tappedTile.note).toEqual(note);
    expect(tappedTile.state.hits).toBe(1);
    expect(tappedTile.state.good).toBe(1);
    expect(tappedTile.state.lastOffset).toBeCloseTo(-0.8);

    const tappedEmptySpace = pressLane(initialGameState(), chart, note.lane, 0.2, undefined, true).state;
    expect(tappedEmptySpace.outcome).toBe("game_over");
    expect(tappedEmptySpace.misses).toBe(1);
  });
});

describe("press, hold and slide judgments", () => {
  it("scores a short hold touch, a partial hold, and a full hold in increasing amounts", () => {
    const hold: Note = { id: 0, lane: 0, time: 1, endTime: 2, midi: 60, kind: "hold" };
    const chart = simpleChart([hold]);
    const started = pressLane(initialGameState(), chart, 0, 1).state;
    expect(started.active).toHaveLength(1);
    expect(started.finished).toBe(false);
    const partial = releaseLane(started, chart, 0, 1.5);
    expect(partial.finished).toBe(true);
    expect(partial.outcome).toBe("clear");
    expect(partial.hits).toBe(1);
    expect(partial.misses).toBe(0);
    expect(partial.lastHoldProgress).toBeCloseTo(0.5);
    const held = pressLane(initialGameState(), chart, 0, 1).state;
    const completed = advanceGame(held, chart, 2);
    expect(completed.hits).toBe(1);
    expect(completed.finished).toBe(true);
    expect(completed.score).toBeGreaterThan(partial.score);

    const quickTap = pressLane(initialGameState(), chart, 0, 1, hold.id, true).state;
    const quickRelease = releaseLane(quickTap, chart, 0, 1.05);
    expect(quickRelease.hits).toBe(1);
    expect(quickRelease.misses).toBe(0);
    expect(quickRelease.score).toBeLessThan(partial.score);
    expect(quickRelease.lastHoldProgress).toBeCloseTo(0.05);

    const earlyTileTouch = pressLane(initialGameState(), chart, 0, 0.8, hold.id, true).state;
    expect(earlyTileTouch.active).toHaveLength(1);
    expect(advanceGame(earlyTileTouch, chart, 2).hits).toBe(1);
  });

  it("requires each timed slide checkpoint in the indicated lane", () => {
    const slide: Note = {
      id: 0,
      lane: 0,
      time: 1,
      endTime: 2,
      midi: 60,
      kind: "slide",
      path: [{ lane: 1, time: 1.5 }, { lane: 2, time: 2 }],
    };
    const nextTap: Note = { id: 1, lane: 0, time: 3, midi: 64 };
    const chart = simpleChart([slide, nextTap]);
    let state = pressLane(initialGameState(), chart, 0, 0.8, slide.id, true).state;
    state = pressLane(state, chart, 1, 1.5).state;
    expect(state.finished).toBe(false);
    state = pressLane(state, chart, 2, 2).state;
    expect(state.hits).toBe(1);
    expect(state.heldLanes).toEqual([]);
    expect(state.finished).toBe(false);
    state = hitNote(state, chart, nextTap.lane, nextTap.time).state;
    expect(state.hits).toBe(2);
    expect(state.finished).toBe(true);
    let wrong = pressLane(initialGameState(), chart, 0, 1).state;
    wrong = pressLane(wrong, chart, 3, 1.5).state;
    expect(wrong.outcome).toBe("game_over");
    const releasedEarly = releaseLane(pressLane(initialGameState(), chart, 0, 1).state, chart, 0, 1.2);
    expect(releasedEarly.outcome).toBe("game_over");
  });

  it("keeps simultaneous touches on different lanes independent", () => {
    const hold: Note = { id: 0, lane: 0, time: 1, endTime: 2, midi: 60, kind: "hold" };
    const tapNote: Note = { id: 1, lane: 1, time: 1.1, midi: 64 };
    const chart = simpleChart([hold, tapNote], 2);
    const firstFinger = pressLane(initialGameState(), chart, 0, 1, hold.id, true).state;
    const secondFinger = pressLane(firstFinger, chart, 1, 1.1, tapNote.id, true).state;
    expect(secondFinger.active.map((item) => item.id)).toEqual([hold.id]);
    expect(secondFinger.heldLanes).toEqual([0, 1]);

    const releaseSecondFinger = releaseLane(secondFinger, chart, 1, 1.1);
    expect(releaseSecondFinger.hits).toBe(1);
    expect(releaseSecondFinger.active.map((item) => item.id)).toEqual([hold.id]);
    expect(releaseSecondFinger.heldLanes).toEqual([0]);

    const releaseFirstFinger = releaseLane(releaseSecondFinger, chart, 0, 1.5);
    expect(releaseFirstFinger.hits).toBe(2);
    expect(releaseFirstFinger.misses).toBe(0);
  });

  it("does not let an unrelated finger advance or release another finger's slide", () => {
    const slide: Note = {
      id: 0,
      lane: 0,
      time: 1,
      endTime: 1.6,
      midi: 60,
      kind: "slide",
      path: [{ lane: 1, time: 1.3 }, { lane: 2, time: 1.6 }],
    };
    const firstTap: Note = { id: 1, lane: 1, time: 1.25, midi: 62 };
    const secondTap: Note = { id: 2, lane: 2, time: 1.4, midi: 64 };
    const chart = simpleChart([slide, firstTap, secondTap]);
    const slideFinger = pressLane(initialGameState(), chart, 0, 0.8, slide.id, true, 0.6, 11).state;
    const unrelatedTap = pressLane(slideFinger, chart, 1, 1.25, firstTap.id, true, 0.6, 22).state;
    const releasedTap = releaseLane(unrelatedTap, chart, 1, 1.26, 0.6, 22);
    expect(releasedTap.finished).toBe(false);
    expect(releasedTap.active[0]?.nextStep).toBe(0);
    expect(releasedTap.hits).toBe(1);

    let state = pressLane(releasedTap, chart, 1, 1.3, undefined, false, 0.6, 11).state;
    const secondUnrelatedTap = pressLane(state, chart, 2, 1.4, secondTap.id, true, 0.6, 33).state;
    state = releaseLane(secondUnrelatedTap, chart, 2, 1.41, 0.6, 33);
    expect(state.finished).toBe(false);
    expect(state.active[0]?.nextStep).toBe(1);
    state = pressLane(state, chart, 2, 1.6, undefined, false, 0.6, 11).state;
    expect(state.hits).toBe(3);
    expect(state.misses).toBe(0);
  });
});

describe("ratings", () => {
  it("derives accuracy and rank from PERFECT, GOOD and MISS outcomes", () => {
    const state = { ...initialGameState(), hits: 2, perfect: 1, good: 1, misses: 1 };
    expect(getAccuracy(state)).toBe(58.33);
    expect(getRank(state)).toBe("C");
  });

  it("keeps Normal stars attached to the preserved Normal-clear snapshot", () => {
    const state = {
      ...initialGameState(),
      normalCleared: true,
      normalSnapshot: { score: 200, combo: 2, maxCombo: 2, hits: 2, perfect: 2, good: 0, misses: 0 },
      challengeHits: 3,
      crowns: 1,
      misses: 1,
      finished: true,
      outcome: "game_over" as const,
    };
    expect(getStars(state)).toBe(3);
    expect(getCrowns(state)).toBe(1);
  });
});
