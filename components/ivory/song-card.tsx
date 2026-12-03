import React from "react";
import { Image, Pressable, View } from "react-native";
import type { Difficulty, Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { getSongStats } from "@/lib/ui/song-stats";
import { art, font, palette as c, formatNumber } from "@/lib/ui/theme";
import { Gradient, Icon, IconButton, StarRow, Txt } from "./primitives";

export function Frequency({
  color = c.accent,
  height = 22,
}: {
  color?: string;
  height?: number;
}) {
  return (
    <View
      style={{ height, flexDirection: "row", gap: 3, alignItems: "center" }}
    >
      {[0.24, 0.6, 0.37, 0.9, 0.65, 1, 0.4, 0.77, 0.3, 0.57, 0.85, 0.43].map(
        (factor, i) => (
          <View
            key={i}
            style={{
              width: 3,
              height: factor * height,
              backgroundColor: color,
              borderRadius: 2,
              opacity: 0.55 + factor * 0.4,
            }}
          />
        ),
      )}
    </View>
  );
}
export function DifficultyDots({
  difficulty,
  color = c.muted,
}: {
  difficulty: Difficulty;
  color?: string;
}) {
  const level = { Easy: 1, Normal: 2, Hard: 3 }[difficulty];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            width: 4,
            height: 6 + i * 3,
            borderRadius: 2,
            backgroundColor: i < level ? color : "#ffffff26",
          }}
        />
      ))}
      <Txt style={{ color, fontSize: 10, marginLeft: 3, fontFamily: font.bold }}>{difficulty}</Txt>
    </View>
  );
}
function PlayDisc({ size = 46 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: c.accent,
        borderBottomWidth: 4,
        borderBottomColor: "#0b9fc2",
      }}
    >
      <Icon name="play" color="#0b1450" size={size * 0.4} />
    </View>
  );
}
/** Portrait cover card for the horizontal "hot songs" shelf. */
export function SongCard({
  song,
  onPlay,
  width,
}: {
  song: Song;
  onPlay: (song: Song) => void;
  width: number;
}) {
  const { profile, toggleFavorite } = useProfile();
  const favorite = profile.favorites.includes(song.id);
  const stats = getSongStats(profile, song.id);
  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${song.title}`}
        onPress={() => onPlay(song)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}
      >
        <View
          style={{
            height: width * 1.18,
            borderRadius: 24,
            overflow: "hidden",
            backgroundColor: song.color,
          }}
        >
          <Image
            source={art[song.artwork]}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
          <Gradient colors={["#14092f00", "#14092f33", "#140c3dee"]} />
          <View
            style={{
              position: "absolute",
              top: 10,
              left: 10,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 12,
              backgroundColor: "#140c3d99",
            }}
          >
            <Txt style={{ fontSize: 10, fontFamily: font.bold, letterSpacing: 0.6 }}>
              {song.genre.toUpperCase()}
            </Txt>
          </View>
          <View style={{ position: "absolute", left: 12, right: 12, bottom: 12, gap: 6 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16 }}>
              {song.title}
            </Txt>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <StarRow count={stats.stars} size={15} />
              <PlayDisc size={38} />
            </View>
          </View>
        </View>
      </Pressable>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 8,
        }}
      >
        <DifficultyDots difficulty={song.difficulty} color={song.color} />
        <IconButton
          name="heart"
          onPress={() => toggleFavorite(song.id)}
          label={
            favorite ? `Unfavorite ${song.title}` : `Favorite ${song.title}`
          }
          active={favorite}
          size={15}
        />
      </View>
    </View>
  );
}
/** One song in a vertical list: cover, stars, best score and a big play button. */
export function SongRow({
  song,
  index,
  onPlay,
}: {
  song: Song;
  index: number;
  onPlay: (song: Song) => void;
}) {
  const { profile, toggleFavorite } = useProfile();
  const stats = getSongStats(profile, song.id);
  const favorite = profile.favorites.includes(song.id);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 10,
        marginBottom: 10,
        borderRadius: 24,
        backgroundColor: "#ffffff12",
        borderBottomWidth: 3,
        borderBottomColor: "#00000033",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${song.title}`}
        onPress={() => onPlay(song)}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", flex: 1, gap: 13, opacity: pressed ? 0.75 : 1 })}
      >
        <View style={{ width: 68, height: 68, borderRadius: 18, overflow: "hidden", backgroundColor: song.color }}>
          <Image source={art[song.artwork]} style={{ width: "100%", height: "100%" }} />
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              minWidth: 22,
              paddingHorizontal: 5,
              paddingVertical: 2,
              borderBottomRightRadius: 10,
              backgroundColor: "#140c3dcc",
              alignItems: "center",
            }}
          >
            <Txt style={{ fontSize: 10, fontFamily: font.bold }}>{index + 1}</Txt>
          </View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 15 }}>
            {song.title}
          </Txt>
          <Txt numberOfLines={1} style={{ color: c.muted, fontSize: 11 }}>
            {song.genre} · {song.bpm} BPM
          </Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <StarRow count={stats.stars} size={14} />
            {stats.bestScore > 0 && (
              <Txt style={{ color: c.gold, fontSize: 10, fontFamily: font.bold }}>
                BEST {formatNumber(stats.bestScore)}
              </Txt>
            )}
          </View>
        </View>
      </Pressable>
      <IconButton
        name="heart"
        onPress={() => toggleFavorite(song.id)}
        label={`Toggle favorite for ${song.title}`}
        active={favorite}
        size={17}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Start ${song.title}`}
        onPress={() => onPlay(song)}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, transform: [{ translateY: pressed ? 2 : 0 }] })}
      >
        <PlayDisc />
      </Pressable>
    </View>
  );
}
