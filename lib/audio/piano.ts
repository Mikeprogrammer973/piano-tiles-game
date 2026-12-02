import { Asset } from "expo-asset";
import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import type { AudioPlayer } from "expo-audio";
import type { Piano } from "./types";
import { PIANO_SAMPLES } from "./samples";

export function createPiano(): Piano {
  const players = new Map<number, AudioPlayer[]>();
  const cursors = new Map<number, number>();
  let disposed = false;
  let playbackGeneration = 0;
  return {
    prepare: async (midis) => {
      await setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: "mixWithOthers",
        shouldPlayInBackground: false,
      });
      const notes = [...new Set(midis)].filter((m) => PIANO_SAMPLES[m]);
      await Asset.loadAsync(notes.map((m) => PIANO_SAMPLES[m]));
      if (disposed) return;
      for (const midi of notes) {
        if (players.has(midi)) continue;
        players.set(midi, [
          createAudioPlayer(PIANO_SAMPLES[midi], { updateInterval: 500 }),
          createAudioPlayer(PIANO_SAMPLES[midi], { updateInterval: 500 }),
        ]);
      }
    },
    unlock: async () => {},
    play: (midi, volume) => {
      const pool = players.get(midi);
      if (!pool || disposed || volume <= 0) return;
      const index = cursors.get(midi) ?? 0;
      cursors.set(midi, (index + 1) % pool.length);
      const player = pool[index];
      player.volume = Math.min(1, Math.max(0, volume));
      const generation = playbackGeneration;
      try {
        if (player.currentTime > 0)
          void player
            .seekTo(0)
            .then(() => {
              if (!disposed && generation === playbackGeneration) player.play();
            })
            .catch(() => undefined);
        else player.play();
      } catch {
        /* Keep input responsive during OS audio interruptions. */
      }
    },
    stop: () => {
      playbackGeneration += 1;
      players.forEach((pool) =>
        pool.forEach((p) => {
          try {
            p.pause();
          } catch {}
        }),
      );
    },
    dispose: () => {
      disposed = true;
      playbackGeneration += 1;
      players.forEach((pool) =>
        pool.forEach((p) => {
          try {
            p.remove();
          } catch {}
        }),
      );
      players.clear();
    },
  };
}
