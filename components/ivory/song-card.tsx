import React from "react";
import { Image, Pressable, View } from "react-native";
import type { Difficulty, Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { art, font, palette as c, formatTime } from "@/lib/ui/theme";
import { Icon, IconButton, Txt } from "./primitives";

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
            width: 3,
            height: 5 + i * 3,
            borderRadius: 1,
            backgroundColor: i < level ? color : c.border,
          }}
        />
      ))}
      <Txt style={{ color, fontSize: 10, marginLeft: 3 }}>{difficulty}</Txt>
    </View>
  );
}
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
  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${song.title}`}
        onPress={() => onPlay(song)}
        style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
      >
        <View
          style={{
            height: width * 0.75,
            borderRadius: 12,
            overflow: "hidden",
            backgroundColor: song.color,
          }}
        >
          <Image
            source={art[song.artwork]}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
          <View
            style={{
              position: "absolute",
              top: 10,
              left: 10,
              paddingHorizontal: 8,
              paddingVertical: 5,
              borderRadius: 5,
              backgroundColor: "#10111788",
            }}
          >
            <Txt style={{ fontSize: 9, fontFamily: font.medium }}>
              {song.genre.toUpperCase()}
            </Txt>
          </View>
          <View
            style={{
              position: "absolute",
              bottom: 10,
              right: 10,
              width: 32,
              height: 32,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: c.text,
            }}
          >
            <Icon name="play" color={c.background} size={14} />
          </View>
        </View>
        <Txt
          numberOfLines={1}
          style={{ fontFamily: font.medium, marginTop: 12, fontSize: 14 }}
        >
          {song.title}
        </Txt>
        <Txt style={{ fontSize: 11, marginTop: 5, color: c.muted }}>
          {song.artist}
        </Txt>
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
          size={14}
        />
      </View>
    </View>
  );
}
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
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
      }}
    >
      <Txt style={{ width: 18, color: c.faint, fontSize: 11 }}>
        {String(index + 1).padStart(2, "0")}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${song.title}`}
        onPress={() => onPlay(song)}
        style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 13 }}
      >
        <Image
          source={art[song.artwork]}
          style={{
            width: 48,
            height: 48,
            borderRadius: 8,
            backgroundColor: song.color,
          }}
        />
        <View style={{ flex: 1 }}>
          <Txt
            numberOfLines={1}
            style={{ fontFamily: font.medium, fontSize: 13 }}
          >
            {song.title}
          </Txt>
          <Txt style={{ color: c.muted, fontSize: 10, marginTop: 6 }}>
            {song.genre} · {song.bpm} BPM · {formatTime(song.duration)}
          </Txt>
        </View>
      </Pressable>
      <IconButton
        name="heart"
        onPress={() => toggleFavorite(song.id)}
        label={`Toggle favorite for ${song.title}`}
        active={profile.favorites.includes(song.id)}
        size={16}
      />
      <IconButton
        name="play"
        onPress={() => onPlay(song)}
        label={`Play ${song.title}`}
        color={c.text}
        size={17}
      />
    </View>
  );
}
