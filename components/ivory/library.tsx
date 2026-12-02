import React, { useState } from "react";
import { Image, ScrollView, TextInput, View } from "react-native";
import { SONGS, generateSong, getSong } from "@/lib/game/catalog";
import type { Genre, Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { art, font, palette as c, formatTime } from "@/lib/ui/theme";
import { Button, Chip, Eyebrow, Icon, Txt } from "./primitives";
import { SongRow } from "./song-card";
import { GENRES } from "./discover";

export function Library({ onPlay }: { onPlay: (s: Song) => void }) {
  const { profile } = useProfile();
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<Genre>("All");
  const [favorites, setFavorites] = useState(false);
  const saved = profile.favorites
    .map(getSong)
    .filter((s): s is Song => Boolean(s));
  const collection = [...SONGS, ...saved.filter((s) => s.procedural)];
  const songs = collection.filter(
    (s) =>
      (!favorites || profile.favorites.includes(s.id)) &&
      (genre === "All" || s.genre === genre) &&
      `${s.title} ${s.artist} ${s.genre}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <View>
      <Eyebrow>THE COLLECTION</Eyebrow>
      <Txt style={{ fontFamily: font.display, fontSize: 49, marginTop: 7 }}>
        Your next favorite.
      </Txt>
      <Txt
        style={{ color: c.muted, marginTop: 8, marginBottom: 27, fontSize: 13 }}
      >
        Original piano sessions, always within reach. Every track works offline.
      </Txt>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 10,
          paddingHorizontal: 17,
          height: 49,
          marginBottom: 19,
        }}
      >
        <Icon name="search" size={17} color={c.muted} />
        <TextInput
          accessibilityLabel="Search songs"
          placeholder="Search titles, moods, or artists..."
          placeholderTextColor={c.faint}
          value={query}
          onChangeText={setQuery}
          style={{
            flex: 1,
            color: c.text,
            fontFamily: font.body,
            fontSize: 13,
            paddingVertical: 12,
          }}
        />
        {query.length > 0 && (
          <Button
            secondary
            onPress={() => setQuery("")}
            style={{ minHeight: 32, paddingVertical: 6, paddingHorizontal: 10 }}
          >
            Clear
          </Button>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 9, paddingBottom: 12 }}
      >
        <Chip
          icon="heart"
          selected={favorites}
          onPress={() => setFavorites((v) => !v)}
        >
          Favorites
        </Chip>
        {GENRES.map((g) => (
          <Chip selected={genre === g} onPress={() => setGenre(g)} key={g}>
            {g === "All" ? "All sounds" : g}
          </Chip>
        ))}
      </ScrollView>
      <Txt
        style={{ color: c.faint, fontSize: 10, marginTop: 8, marginBottom: 10 }}
      >
        {songs.length} SESSIONS · STORED ON YOUR DEVICE
      </Txt>
      {songs.map((song, i) => (
        <SongRow song={song} index={i} onPlay={onPlay} key={song.id} />
      ))}
      {!songs.length && (
        <View style={{ paddingVertical: 65, alignItems: "center", gap: 14 }}>
          <Icon
            name={favorites ? "heart" : "search"}
            size={30}
            color={c.accent}
          />
          <Txt style={{ fontFamily: font.display, fontSize: 27 }}>
            {favorites
              ? "Make room for your favorites."
              : "A quieter corner of the library."}
          </Txt>
          <Txt style={{ color: c.muted, textAlign: "center", fontSize: 12 }}>
            {favorites
              ? "Tap the heart beside a song to save it here."
              : "Try another title or switch the mood filter."}
          </Txt>
        </View>
      )}
    </View>
  );
}
export function Studio({
  width,
  onPlay,
}: {
  width: number;
  onPlay: (s: Song) => void;
}) {
  const [seed, setSeed] = useState("2026");
  const [genre, setGenre] = useState<Exclude<Genre, "All">>("Ambient");
  const [song, setSong] = useState(() => generateSong(2026, "Ambient"));
  const { profile, toggleFavorite } = useProfile();
  const validSeed = /^\d{1,10}$/.test(seed) && Number(seed) <= 4294967295;
  const favorite = profile.favorites.includes(song.id);
  const create = () => {
    if (validSeed) setSong(generateSong(Number(seed), genre));
  };
  return (
    <View>
      <Eyebrow color={c.accent}>LOCAL MUSIC GENERATION</Eyebrow>
      <Txt style={{ fontFamily: font.display, fontSize: 49, marginTop: 7 }}>
        The Infinity Studio.
      </Txt>
      <Txt
        style={{
          fontSize: 13,
          color: c.muted,
          lineHeight: 22,
          marginTop: 8,
          maxWidth: 600,
        }}
      >
        One seed. An entirely new session. Discover original piano patterns
        generated on your device — no downloads, no waiting.
      </Txt>
      <View
        style={{
          marginTop: 30,
          flexDirection: width > 750 ? "row" : "column",
          gap: 26,
        }}
      >
        <View
          style={{
            flex: 1,
            padding: 25,
            backgroundColor: c.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Eyebrow>01 · SET THE MOOD</Eyebrow>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 9,
              marginTop: 19,
            }}
          >
            {GENRES.filter((g): g is Exclude<Genre, "All"> => g !== "All").map(
              (g) => (
                <Chip
                  key={g}
                  selected={genre === g}
                  onPress={() => setGenre(g)}
                >
                  {g}
                </Chip>
              ),
            )}
          </View>
          <View style={{ marginTop: 30 }}>
            <Eyebrow>02 · PICK YOUR SEED</Eyebrow>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 17 }}>
              <TextInput
                accessibilityLabel="Music seed"
                keyboardType="number-pad"
                maxLength={10}
                value={seed}
                onChangeText={setSeed}
                style={{
                  flex: 1,
                  height: 48,
                  borderWidth: 1,
                  borderColor: validSeed ? c.border : c.danger,
                  borderRadius: 9,
                  color: c.text,
                  paddingHorizontal: 14,
                  fontFamily: font.body,
                }}
              />
              <Button
                secondary
                icon="shuffle"
                onPress={() => {
                  const next = Math.floor(Math.random() * 4294967296);
                  setSeed(String(next));
                  setSong(generateSong(next, genre));
                }}
              >
                Surprise me
              </Button>
            </View>
            <Txt
              style={{
                fontSize: 10,
                color: validSeed ? c.faint : c.danger,
                marginTop: 10,
              }}
            >
              {validSeed
                ? "0–4,294,967,295. Same seed + mood = same melody."
                : "Enter a whole number from 0 to 4,294,967,295."}
            </Txt>
          </View>
          <Button
            onPress={create}
            icon="zap"
            disabled={!validSeed}
            style={{ marginTop: 28 }}
          >
            Create a session
          </Button>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: "#20212b",
            borderRadius: 16,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Image
            source={art[song.artwork]}
            style={{ width: "100%", height: 205, backgroundColor: song.color }}
          />
          <View style={{ padding: 24 }}>
            <Eyebrow color={song.color}>YOUR NEW FREQUENCY</Eyebrow>
            <Txt
              style={{ fontFamily: font.display, fontSize: 34, marginTop: 11 }}
            >
              {song.title}
            </Txt>
            <Txt style={{ color: c.muted, fontSize: 12, marginTop: 6 }}>
              {song.genre} · {song.bpm} BPM · {formatTime(song.duration)}
            </Txt>
            <Txt
              style={{
                color: c.muted,
                lineHeight: 21,
                fontSize: 12,
                marginTop: 16,
              }}
            >
              {song.description}
            </Txt>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 21 }}>
              <Button
                icon="play"
                onPress={() => onPlay(song)}
                style={{ flex: 1 }}
              >
                Play session
              </Button>
              <Button
                secondary
                icon="heart"
                onPress={() => toggleFavorite(song.id)}
              >
                {favorite ? "Saved" : "Save"}
              </Button>
            </View>
          </View>
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
          marginTop: 25,
        }}
      >
        <Icon name="cpu" size={16} color={c.accent} />
        <Txt style={{ color: c.faint, fontSize: 11, flex: 1 }}>
          Procedural compositions, not a licensed streaming catalog. Billions of
          seed combinations; not literally infinite.
        </Txt>
      </View>
    </View>
  );
}
