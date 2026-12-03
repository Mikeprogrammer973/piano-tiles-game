import { describe, expect, it } from "vitest";
import { getBeatPulse, getHoldFill, getTapEffect, TAP_EFFECT_SECONDS } from "../lib/ui/board-fx";

const hold = { noteTime: 10, endTime: 12, fallSpeed: 400, tileHeight: 120 };

describe("getHoldFill", () => {
  it("lights the half of the head below the hit line at the moment of the tap", () => {
    const fill = getHoldFill({ ...hold, time: 10 });
    expect(fill.noteHeight).toBe(120 + 2 * 400);
    expect(fill.top).toBe(60);
    expect(fill.height).toBe(fill.noteHeight - 60);
    expect(fill.progress).toBe(0);
  });

  it("keeps the lit section anchored at the hit line and grows it with the scroll", () => {
    const early = getHoldFill({ ...hold, time: 10.25 });
    const late = getHoldFill({ ...hold, time: 11 });
    expect(early.top).toBe(0);
    expect(late.top).toBe(0);
    expect(late.progress).toBeCloseTo(0.5, 5);
  });

  it("starts the lit section further down when the tap is early, never above the tile", () => {
    const early = getHoldFill({ ...hold, time: 9.9 });
    expect(early.top).toBeCloseTo(60 + 0.1 * 400, 5);
    expect(early.height).toBeGreaterThan(0);
    for (const time of [9, 10, 11, 12, 13]) {
      const fill = getHoldFill({ ...hold, time });
      expect(fill.top).toBeGreaterThanOrEqual(0);
      expect(fill.height).toBeLessThanOrEqual(fill.noteHeight);
      expect(fill.height).toBeGreaterThanOrEqual(0);
    }
  });

  it("clamps progress to the hold's duration", () => {
    expect(getHoldFill({ ...hold, time: 8 }).progress).toBe(0);
    expect(getHoldFill({ ...hold, time: 20 }).progress).toBe(1);
  });
});

describe("getTapEffect", () => {
  it("is absent before the hit and after the effect ends", () => {
    expect(getTapEffect(-0.01)).toBeNull();
    expect(getTapEffect(Number.NaN)).toBeNull();
    expect(getTapEffect(TAP_EFFECT_SECONDS)).toBeNull();
    expect(getTapEffect(5)).toBeNull();
  });

  it("starts bright and small, then fades and expands", () => {
    const first = getTapEffect(0)!;
    const later = getTapEffect(0.3)!;
    expect(first.ghostOpacity).toBeCloseTo(0.9, 5);
    expect(first.scorePop).toBeCloseTo(1.18, 5);
    expect(later.ghostOpacity).toBe(0);
    expect(later.ringSize).toBeGreaterThan(first.ringSize);
    expect(later.ringOpacity).toBeLessThan(first.ringOpacity);
    expect(later.scorePop).toBe(1);
  });

  it("flies sparks outward while they shrink and fade", () => {
    const a = getTapEffect(0.05)!;
    const b = getTapEffect(0.35)!;
    expect(a.sparks).toHaveLength(7);
    const radius = (s: { dx: number; dy: number }) => Math.hypot(s.dx, s.dy);
    expect(radius(b.sparks[0])).toBeGreaterThan(radius(a.sparks[0]));
    expect(b.sparks[0].opacity).toBeLessThan(a.sparks[0].opacity);
    expect(b.sparks[0].size).toBeLessThan(a.sparks[0].size);
  });
});

describe("getBeatPulse", () => {
  it("peaks on the beat and decays within it", () => {
    expect(getBeatPulse(0, 120)).toBe(1);
    expect(getBeatPulse(0.5, 120)).toBe(1);
    expect(getBeatPulse(0.1, 120)).toBeGreaterThan(0);
    expect(getBeatPulse(0.1, 120)).toBeLessThan(1);
    expect(getBeatPulse(0.4, 120)).toBe(0);
  });

  it("is silent for a clock that has not started or a bad tempo", () => {
    expect(getBeatPulse(-1, 120)).toBe(0);
    expect(getBeatPulse(1, 0)).toBe(0);
  });
});
