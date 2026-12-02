import { afterEach, describe, expect, it, vi } from "vitest";
import { createPiano } from "../lib/audio/piano.web";
afterEach(() => vi.unstubAllGlobals());
function mockContext() {
  const oscillators: { stop: ReturnType<typeof vi.fn> }[] = [];
  const ctx = {
    state: "suspended",
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = "running";
    }),
    close: vi.fn(async () => {}),
    createOscillator: vi.fn(() => {
      const o = {
        type: "",
        frequency: { value: 0 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
      oscillators.push(o);
      return o;
    }),
    createGain: vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
  };
  vi.stubGlobal("window", {
    AudioContext: vi.fn(function () {
      return ctx;
    }),
  });
  return { ctx, oscillators };
}
describe("web audio lifecycle", () => {
  it("awaits context resumption before first chord playback", async () => {
    const { ctx } = mockContext();
    let release!: () => void;
    ctx.resume.mockImplementation(
      () =>
        new Promise<void>((r) => {
          release = () => {
            ctx.state = "running";
            r();
          };
        }),
    );
    const p = createPiano();
    const ready = p.unlock();
    p.play(60, 0.5);
    expect(ctx.createOscillator).not.toHaveBeenCalled();
    release();
    await ready;
    p.play(60, 0.5);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(5);
    p.dispose();
  });
  it("stops active voices on mute or pause", async () => {
    const { oscillators } = mockContext();
    const p = createPiano();
    await p.unlock();
    p.play(60, 0.5);
    p.stop();
    expect(oscillators.every((x) => x.stop.mock.calls.length === 2)).toBe(true);
    p.dispose();
  });
  it("does not create voices at zero volume", async () => {
    const { ctx } = mockContext();
    const p = createPiano();
    await p.unlock();
    p.play(60, 0);
    expect(ctx.createOscillator).not.toHaveBeenCalled();
    p.dispose();
  });
  it("releases its AudioContext", async () => {
    const { ctx } = mockContext();
    const p = createPiano();
    await p.unlock();
    p.dispose();
    expect(ctx.close).toHaveBeenCalledOnce();
  });
});
