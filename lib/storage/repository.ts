import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Difficulty, PlayMode, RoundOutcome } from "../game/types";

export const STORAGE_KEY = "@ivory/profile:v1";
export interface Settings {
  sound: boolean;
  haptics: boolean;
  volume: number;
  difficulty: Difficulty;
  reducedMotion: boolean;
}
export interface RoundRecord {
  id: string;
  songId: string;
  title: string;
  score: number;
  maxCombo: number;
  hits: number;
  accuracy: number;
  rank: string;
  difficulty: Difficulty;
  mode?: PlayMode;
  outcome?: RoundOutcome;
  perfect?: number;
  good?: number;
  stars?: number;
  crowns?: number;
  date: string;
}
export interface Profile {
  version: 1;
  settings: Settings;
  favorites: string[];
  history: RoundRecord[];
  best: Record<string, number>;
  challengeUnlocks: string[];
  totalHits: number;
  roundsPlayed: number;
  bestCombo: number;
}
export const defaultProfile = (): Profile => ({
  version: 1,
  settings: {
    sound: true,
    haptics: true,
    volume: 0.7,
    difficulty: "Normal",
    reducedMotion: false,
  },
  favorites: [],
  history: [],
  best: {},
  challengeUnlocks: [],
  totalHits: 0,
  roundsPlayed: 0,
  bestCombo: 0,
});

export function parseProfile(raw: string | null): Profile {
  const defaults = defaultProfile();
  if (!raw) return defaults;
  try {
    const data = JSON.parse(raw);
    if (data.version !== 1) return defaults;
    const finite = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) && v >= 0;
    const s = data.settings ?? {};
    const history = Array.isArray(data.history)
      ? data.history
          .filter(
            (r: RoundRecord) =>
              r &&
              typeof r.id === "string" &&
              typeof r.title === "string" &&
              typeof r.songId === "string" &&
              finite(r.score) &&
              finite(r.maxCombo) &&
              finite(r.hits) &&
              finite(r.accuracy) &&
              typeof r.date === "string" &&
              ["Easy", "Normal", "Hard"].includes(r.difficulty),
          )
          .slice(0, 100)
      : [];
    return {
      ...defaults,
      settings: {
        sound: typeof s.sound === "boolean" ? s.sound : true,
        haptics: typeof s.haptics === "boolean" ? s.haptics : true,
        volume: finite(s.volume) ? Math.min(1, s.volume) : 0.7,
        difficulty: ["Easy", "Normal", "Hard"].includes(s.difficulty)
          ? s.difficulty
          : "Normal",
        reducedMotion:
          typeof s.reducedMotion === "boolean" ? s.reducedMotion : false,
      },
      favorites: Array.isArray(data.favorites)
        ? [
            ...new Set<string>(
              data.favorites.filter((x: unknown) => typeof x === "string"),
            ),
          ].slice(0, 500)
        : [],
      history,
      best: Object.fromEntries(
        Object.entries(data.best ?? {}).filter(([, v]) => finite(v)),
      ) as Record<string, number>,
      challengeUnlocks: Array.isArray(data.challengeUnlocks)
        ? [...new Set<string>(data.challengeUnlocks.filter((x: unknown) => typeof x === "string"))].slice(0, 500)
        : [],
      totalHits: finite(data.totalHits) ? data.totalHits : 0,
      roundsPlayed: finite(data.roundsPlayed) ? data.roundsPlayed : 0,
      bestCombo: finite(data.bestCombo) ? data.bestCombo : 0,
    };
  } catch {
    return defaults;
  }
}
export function recordRound(profile: Profile, record: RoundRecord): Profile {
  if (profile.history.some((r) => r.id === record.id)) return profile;
  const mode = record.mode ?? "normal";
  const bestKey = mode === "challenge"
    ? `${record.songId}:${record.difficulty}:challenge`
    : `${record.songId}:${record.difficulty}`;
  const challengeUnlocks =
    mode === "normal" && record.outcome === "clear" && !profile.challengeUnlocks.includes(record.songId)
      ? [...profile.challengeUnlocks, record.songId].slice(0, 500)
      : profile.challengeUnlocks;
  return {
    ...profile,
    history: [record, ...profile.history].slice(0, 100),
    best: {
      ...profile.best,
      [bestKey]: Math.max(profile.best[bestKey] ?? 0, record.score),
    },
    challengeUnlocks,
    totalHits: profile.totalHits + record.hits,
    roundsPlayed: profile.roundsPlayed + (mode === "normal" ? 1 : 0),
    bestCombo: Math.max(profile.bestCombo, record.maxCombo),
  };
}
export const loadProfile = async () =>
  parseProfile(await AsyncStorage.getItem(STORAGE_KEY));
export const saveProfile = (profile: Profile) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
