import { createSeededRandom, hashString, normalizeSeed } from "./seed";
import type { Genre, Song } from "./types";

type SongGenre = Exclude<Genre, "All">;

/** Every entry is an IVORY original, realized locally as a seeded piano motif. */
export const SONGS: Song[] = [
  {
    id: "midnight-sonata",
    title: "Midnight Sonata",
    artist: "IVORY Originals",
    genre: "Classical",
    bpm: 96,
    duration: 45,
    difficulty: "Normal",
    color: "#B8AAE8",
    artwork: "nocturne",
    seed: 104729,
    description:
      "An original minor-key piano miniature with a gentle opening and moonlit arpeggios.",
  },
  {
    id: "glass-garden",
    title: "Glass Garden",
    artist: "IVORY Originals",
    genre: "Classical",
    bpm: 84,
    duration: 42,
    difficulty: "Easy",
    color: "#AFCBBF",
    artwork: "aurora",
    seed: 130363,
    description:
      "An original, delicate piano study with returning phrases and crystalline steps.",
  },
  {
    id: "velvet-waltz",
    title: "Velvet Waltz",
    artist: "IVORY Originals",
    genre: "Classical",
    bpm: 108,
    duration: 48,
    difficulty: "Normal",
    color: "#CEA8BA",
    artwork: "nocturne",
    seed: 155921,
    description:
      "An original lilting miniature built from ascending figures and soft cadences.",
  },
  {
    id: "porcelain-prelude",
    title: "Porcelain Prelude",
    artist: "IVORY Originals",
    genre: "Classical",
    bpm: 120,
    duration: 50,
    difficulty: "Hard",
    color: "#B9C6DE",
    artwork: "nocturne",
    seed: 179999,
    description:
      "An original bright piano prelude with unfolding motifs and quick ornamental turns.",
  },
  {
    id: "golden-hour",
    title: "Golden Hour",
    artist: "IVORY Studio",
    genre: "Ambient",
    bpm: 76,
    duration: 44,
    difficulty: "Easy",
    color: "#E5BD82",
    artwork: "solstice",
    seed: 204913,
    description:
      "An original sun-warmed pentatonic melody with space between each piano gesture.",
  },
  {
    id: "aurora-drift",
    title: "Aurora Drift",
    artist: "IVORY Studio",
    genre: "Ambient",
    bpm: 88,
    duration: 48,
    difficulty: "Normal",
    color: "#91C9C1",
    artwork: "aurora",
    seed: 230003,
    description:
      "An original floating piano pattern inspired by shifting ribbons of northern light.",
  },
  {
    id: "stillwater",
    title: "Stillwater",
    artist: "IVORY Studio",
    genre: "Ambient",
    bpm: 68,
    duration: 40,
    difficulty: "Easy",
    color: "#9DBBCF",
    artwork: "aurora",
    seed: 255043,
    description:
      "An original quiet piano meditation with open intervals and a slow, steady pulse.",
  },
  {
    id: "cloud-atlas",
    title: "Cloud Atlas",
    artist: "IVORY Studio",
    genre: "Ambient",
    bpm: 98,
    duration: 46,
    difficulty: "Normal",
    color: "#BFB3D3",
    artwork: "aurora",
    seed: 280001,
    description:
      "An original airy melody that gently changes register as its repeating motif develops.",
  },
  {
    id: "first-light",
    title: "First Light",
    artist: "IVORY Originals",
    genre: "Cinematic",
    bpm: 94,
    duration: 50,
    difficulty: "Normal",
    color: "#E6B78B",
    artwork: "solstice",
    seed: 305093,
    description:
      "An original cinematic piano theme that rises from a quiet opening toward a warm cadence.",
  },
  {
    id: "distant-shores",
    title: "Distant Shores",
    artist: "IVORY Originals",
    genre: "Cinematic",
    bpm: 82,
    duration: 46,
    difficulty: "Easy",
    color: "#9FBBC2",
    artwork: "aurora",
    seed: 330017,
    description:
      "An original lyrical piano journey with spacious minor-key phrases and gentle movement.",
  },
  {
    id: "ember-sky",
    title: "Ember Sky",
    artist: "IVORY Originals",
    genre: "Cinematic",
    bpm: 112,
    duration: 52,
    difficulty: "Hard",
    color: "#D79C85",
    artwork: "solstice",
    seed: 355009,
    description:
      "An original dramatic piano theme with rising sequences and vivid melodic contrasts.",
  },
  {
    id: "after-the-rain",
    title: "After the Rain",
    artist: "IVORY Originals",
    genre: "Cinematic",
    bpm: 100,
    duration: 45,
    difficulty: "Normal",
    color: "#B2ABDA",
    artwork: "nocturne",
    seed: 380041,
    description:
      "An original reflective piano theme with answering phrases and a clear closing resolution.",
  },
  {
    id: "neon-pulse",
    title: "Neon Pulse",
    artist: "IVORY Studio",
    genre: "Electronic",
    bpm: 124,
    duration: 48,
    difficulty: "Hard",
    color: "#ADA2EC",
    artwork: "nocturne",
    seed: 405001,
    description:
      "An original rhythmic piano loop with modal color, syncopation, and a crisp pulse.",
  },
  {
    id: "soft-circuit",
    title: "Soft Circuit",
    artist: "IVORY Studio",
    genre: "Electronic",
    bpm: 106,
    duration: 42,
    difficulty: "Normal",
    color: "#9FC9C0",
    artwork: "aurora",
    seed: 430013,
    description:
      "An original light piano sequence that pairs repeating figures with playful offbeat turns.",
  },
  {
    id: "violet-frequency",
    title: "Violet Frequency",
    artist: "IVORY Studio",
    genre: "Electronic",
    bpm: 118,
    duration: 50,
    difficulty: "Hard",
    color: "#C0A6DE",
    artwork: "nocturne",
    seed: 455033,
    description:
      "An original flowing modal piano pattern with a repeating hook and changing phrase endings.",
  },
  {
    id: "city-in-bloom",
    title: "City in Bloom",
    artist: "IVORY Studio",
    genre: "Electronic",
    bpm: 110,
    duration: 44,
    difficulty: "Normal",
    color: "#E0BA92",
    artwork: "solstice",
    seed: 480017,
    description:
      "An original optimistic piano loop with bright intervals and a gently driving rhythm.",
  },
];

const GENRES: SongGenre[] = ["Classical", "Ambient", "Cinematic", "Electronic"];
const PALETTES: Record<
  SongGenre,
  { color: string; artwork: Song["artwork"]; bpm: [number, number] }
> = {
  Classical: { color: "#B8AAE8", artwork: "nocturne", bpm: [80, 116] },
  Ambient: { color: "#91C9C1", artwork: "aurora", bpm: [64, 94] },
  Cinematic: { color: "#E5BD82", artwork: "solstice", bpm: [82, 114] },
  Electronic: { color: "#B5A3EB", artwork: "nocturne", bpm: [100, 130] },
};
const TITLES: Record<SongGenre, [string[], string[]]> = {
  Classical: [
    ["Silver", "Velvet", "Ivory", "Moonlit", "Quiet", "Crystal"],
    ["Prelude", "Nocturne", "Reverie", "Sonata", "Etude", "Elegy"],
  ],
  Ambient: [
    ["Dawn", "Misty", "Cloud", "Ocean", "Luminous", "Secret"],
    ["Drift", "Garden", "Reflection", "Horizon", "Stillness", "Tide"],
  ],
  Cinematic: [
    ["Amber", "Distant", "Infinite", "Winter", "Fading", "Open"],
    ["Sky", "Journey", "Light", "Promise", "Shore", "Stars"],
  ],
  Electronic: [
    ["Neon", "Violet", "Soft", "Prism", "Midnight", "Electric"],
    ["Circuit", "Pulse", "Echo", "Signal", "Motion", "Bloom"],
  ],
};

/** Stable IDs use procedural:<lowercase-genre>:<unsigned-seed>. */
export function generateSong(seed: number, genre?: SongGenre): Song {
  const canonicalSeed = normalizeSeed(seed);
  const genreRandom = createSeededRandom(canonicalSeed);
  const selectedGenre =
    genre ?? GENRES[Math.floor(genreRandom() * GENRES.length)];
  const random = createSeededRandom(canonicalSeed ^ hashString(selectedGenre));
  const palette = PALETTES[selectedGenre];
  const [firstWords, lastWords] = TITLES[selectedGenre];
  const title = `${firstWords[Math.floor(random() * firstWords.length)]} ${lastWords[Math.floor(random() * lastWords.length)]}`;
  const bpm =
    palette.bpm[0] +
    Math.floor(random() * (palette.bpm[1] - palette.bpm[0] + 1));
  return {
    id: `procedural:${selectedGenre.toLowerCase()}:${canonicalSeed}`,
    title,
    artist: "IVORY Studio",
    genre: selectedGenre,
    bpm,
    duration: 40 + Math.floor(random() * 17),
    difficulty: bpm >= 116 ? "Hard" : bpm <= 84 ? "Easy" : "Normal",
    color: palette.color,
    artwork: palette.artwork,
    description: `An original ${selectedGenre.toLowerCase()} piano miniature composed locally from seed ${canonicalSeed}.`,
    seed: canonicalSeed,
    procedural: true,
  };
}

export function getSong(id: string): Song | undefined {
  const curated = SONGS.find((song) => song.id === id);
  if (curated) return curated;
  const match =
    /^procedural:(classical|ambient|cinematic|electronic):(0|[1-9]\d{0,9})$/.exec(
      id,
    );
  if (!match) return undefined;
  const seed = Number(match[2]);
  if (seed > 0xffffffff) return undefined;
  const genre = GENRES.find(
    (candidate) => candidate.toLowerCase() === match[1],
  );
  return genre ? generateSong(seed, genre) : undefined;
}
