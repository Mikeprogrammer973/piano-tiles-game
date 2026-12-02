import { beforeEach, describe, expect, it, vi } from "vitest";
const mocked = vi.hoisted(() => ({
  players: [] as Array<{
    currentTime: number;
    volume: number;
    play: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    seekTo: ReturnType<typeof vi.fn>;
  }>,
}));
vi.mock("expo-asset", () => ({ Asset: { loadAsync: vi.fn(async () => []) } }));
vi.mock("../lib/audio/samples", () => ({ PIANO_SAMPLES: { 60: 1, 64: 2 } }));
vi.mock("expo-audio", () => ({
  setAudioModeAsync: vi.fn(async () => {}),
  createAudioPlayer: vi.fn(() => {
    const player = {
      currentTime: 1,
      volume: 0,
      play: vi.fn(),
      pause: vi.fn(),
      remove: vi.fn(),
      seekTo: vi.fn(async () => {}),
    };
    mocked.players.push(player);
    return player;
  }),
}));
import { createPiano } from "../lib/audio/piano";
beforeEach(() => {
  mocked.players.splice(0);
});
describe("native audio lifecycle", () => {
  it("prepares two reusable voices per unique pitch", async () => {
    const p = createPiano();
    await p.prepare([60, 60, 64, 99]);
    expect(mocked.players).toHaveLength(4);
    p.dispose();
  });
  it("plays after a completed seek", async () => {
    const p = createPiano();
    await p.prepare([60]);
    p.play(60, 0.7);
    await Promise.resolve();
    expect(mocked.players[0].play).toHaveBeenCalledOnce();
    p.dispose();
  });
  it("cancels a seek that resolves after pause or mute", async () => {
    const p = createPiano();
    await p.prepare([60]);
    let release!: () => void;
    mocked.players[0].seekTo.mockImplementation(
      () =>
        new Promise<void>((r) => {
          release = r;
        }),
    );
    p.play(60, 0.7);
    p.stop();
    release();
    await Promise.resolve();
    expect(mocked.players[0].play).not.toHaveBeenCalled();
    expect(mocked.players[0].pause).toHaveBeenCalledOnce();
    p.dispose();
  });
  it("cancels late play on disposal and releases all voices", async () => {
    const p = createPiano();
    await p.prepare([60]);
    p.play(60, 0.7);
    p.dispose();
    await Promise.resolve();
    expect(mocked.players[0].play).not.toHaveBeenCalled();
    expect(mocked.players.every((x) => x.remove.mock.calls.length === 1)).toBe(
      true,
    );
  });
  it("allows new playback after stop", async () => {
    const p = createPiano();
    await p.prepare([60]);
    p.stop();
    p.play(60, 0.7);
    await Promise.resolve();
    expect(mocked.players[0].play).toHaveBeenCalledOnce();
    p.dispose();
  });
  it("does not play muted or missing pitches", async () => {
    const p = createPiano();
    await p.prepare([60]);
    p.play(60, 0);
    p.play(99, 0.7);
    await Promise.resolve();
    expect(mocked.players[0].play).not.toHaveBeenCalled();
    p.dispose();
  });
});
