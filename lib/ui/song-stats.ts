import type { Profile } from "../storage/repository";

export interface SongStats {
  /** Best Normal result, 0–3. */
  stars: number;
  /** Best Challenge result, 0–5. */
  crowns: number;
  /** Highest Normal score on any difficulty. */
  bestScore: number;
  played: boolean;
}

/** Summarises what the player has achieved on one song, for song lists and badges. */
export function getSongStats(profile: Pick<Profile, "history" | "best">, songId: string): SongStats {
  let stars = 0;
  let crowns = 0;
  let played = false;
  for (const record of profile.history) {
    if (record.songId !== songId) continue;
    played = true;
    if (record.mode === "challenge") crowns = Math.max(crowns, Math.min(5, Math.max(0, record.crowns ?? 0)));
    else stars = Math.max(stars, Math.min(3, Math.max(0, record.stars ?? 0)));
  }
  let bestScore = 0;
  for (const difficulty of ["Easy", "Normal", "Hard"]) {
    bestScore = Math.max(bestScore, profile.best[`${songId}:${difficulty}`] ?? 0);
  }
  return { stars, crowns, bestScore, played: played || bestScore > 0 };
}

/** Stars and crowns summed over every song played, for the header badges. */
export function getProfileTotals(profile: Pick<Profile, "history" | "best">): { stars: number; crowns: number } {
  const songIds = new Set(profile.history.map((record) => record.songId));
  let stars = 0;
  let crowns = 0;
  for (const songId of songIds) {
    const stats = getSongStats(profile, songId);
    stars += stats.stars;
    crowns += stats.crowns;
  }
  return { stars, crowns };
}
