import { describe, expect, it, vi } from "vitest";
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: vi.fn(), setItem: vi.fn() },
}));
import {
  defaultProfile,
  parseProfile,
  recordRound,
  type RoundRecord,
} from "../lib/storage/repository";
const round: RoundRecord = {
  id: "round-1",
  songId: "song-1",
  title: "Test",
  score: 120,
  maxCombo: 5,
  hits: 7,
  accuracy: 88.5,
  rank: "A",
  difficulty: "Normal",
  date: "2026-12-02T00:00:00Z",
};
describe("offline profile", () => {
  it("loads defaults when storage is empty", () =>
    expect(parseProfile(null)).toEqual(defaultProfile()));
  it("recovers from malformed JSON", () =>
    expect(parseProfile("{invalid")).toEqual(defaultProfile()));
  it("ignores unknown schema versions", () =>
    expect(parseProfile('{"version":2}')).toEqual(defaultProfile()));
  it("recovers from null and wrong structures", () =>
    expect(parseProfile("null")).toEqual(defaultProfile()));
  it("preserves legacy local history, bests, favorites and settings when adding phase fields", () => {
    const legacy = parseProfile(JSON.stringify({
      version: 1,
      settings: { sound: false, haptics: true, volume: 0.4, difficulty: "Hard", reducedMotion: true },
      favorites: ["song-1"],
      history: [{ ...round, mode: undefined, outcome: undefined, stars: undefined, crowns: undefined }],
      best: { "song-1:Normal": 120 },
      totalHits: 7,
      roundsPlayed: 1,
      bestCombo: 5,
    }));
    expect(legacy.history).toHaveLength(1);
    expect(legacy.best["song-1:Normal"]).toBe(120);
    expect(legacy.favorites).toEqual(["song-1"]);
    expect(legacy.settings.difficulty).toBe("Hard");
    expect(legacy.challengeUnlocks).toEqual([]);
  });
  it("normalizes corrupt preferences", () => {
    const p = parseProfile(
      JSON.stringify({
        version: 1,
        settings: {
          volume: 9,
          difficulty: "Expert",
          sound: "yes",
          haptics: false,
        },
        favorites: ["a", "a", 12],
        best: { a: -1, b: 40, c: "x" },
      }),
    );
    expect(p.settings.volume).toBe(1);
    expect(p.settings.difficulty).toBe("Normal");
    expect(p.settings.sound).toBe(true);
    expect(p.settings.haptics).toBe(false);
    expect(p.favorites).toEqual(["a"]);
    expect(p.best).toEqual({ b: 40 });
  });
  it("serializes and reloads a complete profile", () => {
    const p = recordRound(defaultProfile(), round);
    expect(parseProfile(JSON.stringify(p))).toEqual(p);
  });
  it("records totals and independent difficulty bests", () => {
    const p = recordRound(defaultProfile(), round);
    const next = recordRound(p, {
      ...round,
      id: "round-2",
      difficulty: "Hard",
      score: 80,
    });
    expect(next.best).toEqual({ "song-1:Normal": 120, "song-1:Hard": 80 });
    expect(next.totalHits).toBe(14);
    expect(next.roundsPlayed).toBe(2);
  });
  it("does not duplicate the same completion", () => {
    const p = recordRound(defaultProfile(), round);
    expect(recordRound(p, round)).toBe(p);
  });
  it("does not lower a high score", () => {
    const p = recordRound(defaultProfile(), round);
    const next = recordRound(p, {
      ...round,
      id: "round-2",
      score: 40,
      maxCombo: 2,
    });
    expect(next.best["song-1:Normal"]).toBe(120);
    expect(next.bestCombo).toBe(5);
  });
  it("unlocks Challenge on a Normal clear and keeps the two mode bests separate", () => {
    const normal = recordRound(defaultProfile(), {
      ...round,
      id: "session:normal",
      mode: "normal",
      outcome: "clear",
      stars: 3,
      crowns: 0,
    });
    expect(normal.challengeUnlocks).toContain(round.songId);
    const challenge = recordRound(normal, {
      ...round,
      id: "session:challenge",
      mode: "challenge",
      outcome: "game_over",
      score: 75,
      crowns: 2,
    });
    expect(challenge.best["song-1:Normal"]).toBe(round.score);
    expect(challenge.best["song-1:Normal:challenge"]).toBe(75);
    expect(challenge.challengeUnlocks).toContain(round.songId);
    expect(challenge.roundsPlayed).toBe(1);
  });
  it("bounds recent history without losing lifetime totals", () => {
    let p = defaultProfile();
    for (let i = 0; i < 120; i++)
      p = recordRound(p, { ...round, id: `r-${i}` });
    expect(p.history).toHaveLength(100);
    expect(p.roundsPlayed).toBe(120);
  });
});
