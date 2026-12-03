import React, { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { SONGS } from "@/lib/game/catalog";
import type { Genre, Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { getProfileTotals, getSongStats } from "@/lib/ui/song-stats";
import { art, font, gradients, palette as c, formatNumber } from "@/lib/ui/theme";
import { Button, Chip, Gradient, Icon, SectionTitle, StarRow, Txt } from "./primitives";
import { SongCard, SongRow } from "./song-card";

export const GENRES: Genre[] = [
  "All",
  "Classical",
  "Ambient",
  "Cinematic",
  "Electronic",
];

function StatTile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View
      style={{
        flex: 1,
        padding: 14,
        borderRadius: 20,
        backgroundColor: "#ffffff12",
        borderBottomWidth: 3,
        borderBottomColor: "#00000033",
      }}
    >
      <Txt style={{ fontFamily: font.bold, fontSize: 22, color }}>{value}</Txt>
      <Txt style={{ color: c.muted, fontSize: 10, marginTop: 3, fontFamily: font.bold, letterSpacing: 0.8 }}>{label}</Txt>
    </View>
  );
}

export function Discover({
  width,
  onPlay,
  onLibrary,
  onStudio,
  onProgress,
}: {
  width: number;
  onPlay: (s: Song) => void;
  onLibrary: () => void;
  onStudio: () => void;
  onProgress: () => void;
}) {
  const [genre, setGenre] = useState<Genre>("All");
  const { profile } = useProfile();
  const totals = getProfileTotals(profile);
  const wide = width > 780;
  // Spotlight the first song that still has stars to win.
  const featured = SONGS.find((song) => getSongStats(profile, song.id).stars < 3) ?? SONGS[0];
  const featuredStats = getSongStats(profile, featured.id);
  const filtered = SONGS.filter((song) => genre === "All" || song.genre === genre);
  const cardWidth = wide ? Math.min(210, (width - 4 * 16) / 5) : Math.min(168, width * 0.46);
  return (
    <View>
      <View
        style={{
          borderRadius: 30,
          overflow: "hidden",
          minHeight: wide ? 260 : 300,
          marginBottom: 22,
          borderBottomWidth: 5,
          borderBottomColor: "#00000040",
        }}
      >
        <Gradient colors={gradients.hero} horizontal />
        <Image
          source={art[featured.artwork]}
          resizeMode="cover"
          style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: wide ? "46%" : "100%", opacity: wide ? 0.9 : 0.3 }}
        />
        {wide && <Gradient colors={["#c13cffff", "#c13cff00"]} horizontal style={{ left: "38%" }} />}
        <View style={{ padding: wide ? 28 : 22, flex: 1, justifyContent: "space-between", gap: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, backgroundColor: c.gold }}>
              <Txt style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1, color: "#3b2600" }}>HOT</Txt>
            </View>
            <Txt style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1, color: "#ffffffcc" }}>
              {featured.genre.toUpperCase()} · {featured.bpm} BPM
            </Txt>
          </View>
          <View style={{ gap: 8 }}>
            <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: wide ? 38 : 32, lineHeight: wide ? 42 : 36, maxWidth: wide ? "56%" : "100%" }}>
              {featured.title}
            </Txt>
            <StarRow count={featuredStats.stars} size={20} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Button icon="play" onPress={() => onPlay(featured)} style={{ minWidth: 150 }}>
              PLAY
            </Button>
            {featuredStats.bestScore > 0 && (
              <View>
                <Txt style={{ fontFamily: font.bold, fontSize: 18 }}>{formatNumber(featuredStats.bestScore)}</Txt>
                <Txt style={{ fontSize: 9, letterSpacing: 1, color: "#ffffffcc", fontFamily: font.bold }}>BEST SCORE</Txt>
              </View>
            )}
          </View>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View your progress"
        onPress={onProgress}
        style={{ flexDirection: "row", gap: 10, marginBottom: 26 }}
      >
        <StatTile label="STARS" value={`${totals.stars}`} color={c.gold} />
        <StatTile label="CROWNS" value={`${totals.crowns}`} color={c.accent} />
        <StatTile label="BEST COMBO" value={formatNumber(profile.bestCombo)} color={c.pink} />
      </Pressable>
      <SectionTitle title="Hot songs" action="See all" onPress={onLibrary} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 18, flexGrow: 0 }}
        contentContainerStyle={{ gap: 9 }}
      >
        {GENRES.map((g) => (
          <Chip key={g} selected={genre === g} onPress={() => setGenre(g)}>
            {g === "All" ? "All" : g}
          </Chip>
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 14, paddingBottom: 8 }}
      >
        {filtered.slice(0, 6).map((song) => (
          <SongCard key={song.id} song={song} onPlay={onPlay} width={cardWidth} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: wide ? "row" : "column", gap: wide ? 28 : 8, marginTop: 24 }}>
        <View style={{ flex: wide ? 1.5 : undefined }}>
          <SectionTitle title="New songs" subtitle="Tap any song to start" />
          {filtered.slice(0, 5).map((song, index) => (
            <SongRow key={song.id} song={song} index={index} onPlay={onPlay} />
          ))}
          {!filtered.length && (
            <Txt style={{ color: c.muted, paddingVertical: 20 }}>No songs in this genre yet.</Txt>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open the local music generator"
          onPress={onStudio}
          style={({ pressed }) => ({
            flex: wide ? 1 : undefined,
            borderRadius: 28,
            overflow: "hidden",
            minHeight: 190,
            marginTop: wide ? 40 : 6,
            opacity: pressed ? 0.85 : 1,
            borderBottomWidth: 5,
            borderBottomColor: "#00000040",
          })}
        >
          <Gradient colors={["#2de2ff", "#8a5cff"]} horizontal />
          <View style={{ padding: 22, flex: 1, justifyContent: "space-between", gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Txt style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1.2, color: "#0b1450" }}>CREATE</Txt>
              <Icon name="shuffle" size={22} color="#0b1450" />
            </View>
            <View>
              <Txt style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 30, color: "#0b1450" }}>Make a new song</Txt>
              <Txt style={{ color: "#0b1450cc", fontSize: 12, marginTop: 6 }}>
                Pick a style and a seed. Every number is a different melody.
              </Txt>
            </View>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
