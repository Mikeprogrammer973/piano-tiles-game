import type { Piano } from "./types";

export function createPiano(): Piano {
  let context: AudioContext | null = null;
  const voices = new Set<OscillatorNode>();
  const getContext = () => {
    if (!context) {
      const AudioContextClass =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextClass)
        throw new Error("Web Audio is unavailable in this browser.");
      context = new AudioContextClass();
    }
    return context;
  };
  return {
    prepare: async () => {},
    unlock: async () => {
      try {
        await getContext().resume();
      } catch {
        /* Gameplay remains available without audio. */
      }
    },
    play: (midi, volume) => {
      if (volume <= 0) return;
      try {
        const ctx = getContext();
        if (ctx.state !== "running") return;
        const time = ctx.currentTime;
        const frequency = 440 * 2 ** ((midi - 69) / 12);
        for (const [harmonic, level] of [
          [1, 0.62],
          [2, 0.23],
          [3, 0.1],
          [4, 0.045],
          [5, 0.023],
        ]) {
          const oscillator = ctx.createOscillator();
          const envelope = ctx.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value =
            frequency * harmonic * (1 + 0.00006 * harmonic * harmonic);
          envelope.gain.setValueAtTime(0, time);
          envelope.gain.linearRampToValueAtTime(
            level * volume * 0.36,
            time + 0.004,
          );
          envelope.gain.exponentialRampToValueAtTime(
            0.0001,
            time + 1.15 / (1 + harmonic * 0.18),
          );
          oscillator.connect(envelope);
          envelope.connect(ctx.destination);
          voices.add(oscillator);
          oscillator.onended = () => {
            voices.delete(oscillator);
            oscillator.disconnect();
            envelope.disconnect();
          };
          oscillator.start(time);
          oscillator.stop(time + 1.35);
        }
      } catch {
        /* Audio capability does not block the local game. */
      }
    },
    stop: () => {
      voices.forEach((voice) => {
        try {
          voice.stop();
        } catch {}
      });
      voices.clear();
    },
    dispose: () => {
      voices.forEach((voice) => {
        try {
          voice.stop();
        } catch {}
      });
      voices.clear();
      void context?.close().catch(() => undefined);
      context = null;
    },
  };
}
