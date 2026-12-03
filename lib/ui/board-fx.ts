/**
 * Pure animation maths for the game board. Everything is a function of the round
 * clock, so effects stay in sync with the tiles, freeze on pause and need no
 * timers or effects.
 */

export const TAP_EFFECT_SECONDS = 0.45;
const GHOST_SECONDS = 0.28;
const POP_SECONDS = 0.16;
const SPARK_COUNT = 7;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface HoldFillInput {
  time: number;
  noteTime: number;
  endTime: number;
  fallSpeed: number;
  tileHeight: number;
}

export interface HoldFill {
  /** Tile height in px, including the tap head at the bottom. */
  noteHeight: number;
  /** Offset from the tile's top where the lit section begins (the hit line). */
  top: number;
  /** Height of the lit section: everything that has crossed the hit line. */
  height: number;
  /** 0–1 share of the hold's duration that has elapsed. */
  progress: number;
}

/**
 * The section of a long tile that has passed the hit line. A tile scrolls down
 * and its bottom leaves the screen, so filling from the bottom is invisible;
 * anchoring the lit section at the line makes it sweep across the visible board.
 */
export function getHoldFill({ time, noteTime, endTime, fallSpeed, tileHeight }: HoldFillInput): HoldFill {
  const noteHeight = tileHeight + (endTime - noteTime) * fallSpeed;
  const top = Math.max(0, tileHeight / 2 + (noteTime - time) * fallSpeed);
  const height = Math.max(0, noteHeight - top);
  const progress = clamp((time - noteTime) / Math.max(0.001, endTime - noteTime), 0, 1);
  return { noteHeight, top, height, progress };
}

export interface Spark {
  dx: number;
  dy: number;
  size: number;
  opacity: number;
}

export interface TapEffect {
  /** The tapped tile, fading out where it was hit. */
  ghostOpacity: number;
  ghostScale: number;
  /** Expanding ring around the hit point. */
  ringSize: number;
  ringOpacity: number;
  ringWidth: number;
  sparks: Spark[];
  /** Score text scale, >1 right after a hit. */
  scorePop: number;
}

/** Effect state `age` seconds after a hit, or null once it has finished. */
export function getTapEffect(age: number): TapEffect | null {
  if (!(age >= 0) || age >= TAP_EFFECT_SECONDS) return null;
  const progress = age / TAP_EFFECT_SECONDS;
  const eased = 1 - (1 - progress) ** 3;
  const ghost = clamp(age / GHOST_SECONDS, 0, 1);
  const sparks: Spark[] = Array.from({ length: SPARK_COUNT }, (_, index) => {
    const angle = (index / SPARK_COUNT) * Math.PI * 2 + 0.35;
    const distance = 16 + eased * 78;
    return {
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance * 0.8,
      size: 2 + 6 * (1 - progress),
      opacity: 1 - progress,
    };
  });
  return {
    ghostOpacity: 0.9 * (1 - ghost),
    ghostScale: 1 + 0.14 * ghost,
    ringSize: 34 + progress * 190,
    ringOpacity: 0.9 * (1 - progress) ** 1.5,
    ringWidth: 1 + 3 * (1 - progress),
    sparks,
    scorePop: 1 + 0.18 * Math.max(0, 1 - age / POP_SECONDS),
  };
}

/** 1 on the beat, easing to 0 shortly after; 0 before the round clock starts. */
export function getBeatPulse(time: number, bpm: number): number {
  if (!(time >= 0) || !(bpm > 0)) return 0;
  const beat = 60 / bpm;
  const phase = (time % beat) / beat;
  return Math.max(0, 1 - phase * 3.2);
}
