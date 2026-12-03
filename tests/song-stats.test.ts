import { describe, expect, it } from "vitest";
import { getProfileTotals, getSongStats } from "../lib/ui/song-stats";
import type { RoundRecord } from "../lib/storage/repository";

const record = (patch: Partial<RoundRecord>): RoundRecord => ({
  id: "r",
  songId: "midnight-sonata",
  title: "Midnight Sonata",
  score: 100,
  maxCombo: 10,
  hits: 10,
  accuracy: 100,
  rank: "S",
  difficulty: "Normal",
  date: "2026-01-01",
  ...patch,
});

describe("getSongStats", () => {
  it("is empty for a song that was never played", () => {
    expect(getSongStats({ history: [], best: {} }, "midnight-sonata")).toEqual({ stars: 0, crowns: 0, bestScore: 0, played: false });
  });

  it("keeps the best stars, crowns and score for the requested song only", () => {
    const stats = getSongStats(
      {
        history: [
          record({ stars: 1 }),
          record({ stars: 3, difficulty: "Hard" }),
          record({ mode: "challenge", crowns: 2, stars: 3 }),
          record({ mode: "challenge", crowns: 4 }),
          record({ songId: "glass-garden", stars: 3, crowns: 5 }),
        ],
        best: { "midnight-sonata:Normal": 900, "midnight-sonata:Hard": 1500, "glass-garden:Easy": 99999, "midnight-sonata:Normal:challenge": 5000 },
      },
      "midnight-sonata",
    );
    expect(stats).toEqual({ stars: 3, crowns: 4, bestScore: 1500, played: true });
  });

  it("clamps out-of-range stored values", () => {
    const stats = getSongStats({ history: [record({ stars: 9 }), record({ mode: "challenge", crowns: 99 })], best: {} }, "midnight-sonata");
    expect(stats.stars).toBe(3);
    expect(stats.crowns).toBe(5);
  });
});

describe("getProfileTotals", () => {
  it("adds each song's best stars and crowns once, however often it was played", () => {
    const totals = getProfileTotals({
      history: [
        record({ stars: 2 }),
        record({ stars: 3 }),
        record({ songId: "glass-garden", stars: 1 }),
        record({ songId: "glass-garden", mode: "challenge", crowns: 3 }),
      ],
      best: {},
    });
    expect(totals).toEqual({ stars: 4, crowns: 3 });
  });

  it("is zero for a new profile", () => {
    expect(getProfileTotals({ history: [], best: {} })).toEqual({ stars: 0, crowns: 0 });
  });
});
