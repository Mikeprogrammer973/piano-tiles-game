import React, { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { SONGS } from "@/lib/game/catalog";
import type { Genre, Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { art, font, palette as c, formatNumber } from "@/lib/ui/theme";
import { Button, Chip, Eyebrow, Icon, SectionTitle, Txt } from "./primitives";
import { Frequency, SongCard, SongRow } from "./song-card";

export const GENRES: Genre[] = [
  "All",
  "Classical",
  "Ambient",
  "Cinematic",
  "Electronic",
];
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
  const wide = width > 780;
  const featured = SONGS[0];
  const picks = SONGS.filter((s) => genre === "All" || s.genre === genre).slice(
    0,
    5,
  );
  const cardWidth = wide ? (width - 4 * 18) / 5 : Math.min(190, width * 0.55);
  return (
    <View>
      <View
        style={{
          marginBottom: 26,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <View style={{ flex: 1 }}>
          <Eyebrow>FIND THE BEAT. KEEP THE STREAK.</Eyebrow>
          <Txt
            style={{
              fontFamily: font.display,
              fontSize: wide ? 54 : 43,
              marginTop: 6,
              lineHeight: wide ? 61 : 50,
            }}
          >
            Tap into the rhythm.
          </Txt>
          <Txt style={{ color: c.muted, fontSize: 13, marginTop: 6 }}>
            Four lanes, original melodies, and one more run waiting.
          </Txt>
        </View>
        {wide && (
          <View style={{ alignItems: "flex-end", gap: 7 }}>
            <Frequency color={c.accent} />
            <Txt style={{ fontSize: 10, color: c.faint }}>MADE TO BE FELT</Txt>
          </View>
        )}
      </View>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          gap: 20,
          marginBottom: 32,
        }}
      >
        <View
          style={{
            flex: wide ? 2.7 : undefined,
            minHeight: wide ? 294 : 300,
            borderRadius: 18,
            overflow: "hidden",
            backgroundColor: "#22212e",
            borderColor: "#3b3747",
            borderWidth: 1,
          }}
        >
          <Image
            source={art.nocturne}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: wide ? "70%" : "100%",
              height: "100%",
              opacity: wide ? 0.8 : 0.42,
            }}
            resizeMode="cover"
          />
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: wide ? "44%" : "100%",
              backgroundColor: wide ? "#22212edd" : "#17172144",
            }}
          />
          <View
            style={{
              padding: wide ? 30 : 24,
              flex: 1,
              justifyContent: "space-between",
            }}
          >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
              <View
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: c.accent,
                }}
              />
                <Eyebrow color={c.accent}>IN THE SPOTLIGHT</Eyebrow>
              </View>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{ flexDirection: "row", alignItems: "flex-end", gap: 5, height: 17, marginTop: 15 }}
              >
                {[c.accent, "#e6a8bc", c.mint, c.gold].map((color, index) => (
                  <View
                    key={index}
                    style={{
                      width: 18,
                      height: [7, 14, 10, 16][index],
                      borderRadius: 3,
                      backgroundColor: color,
                      opacity: 0.88,
                    }}
                  />
                ))}
              </View>
              <View>
                <Txt
                  style={{
                    fontFamily: font.display,
                    fontSize: wide ? 39 : 35,
                    lineHeight: wide ? 41 : 38,
                    maxWidth: 330,
                  }}
                >
                  Hit the beat.{"\n"}Hold the streak.
                </Txt>
                <Txt style={{ color: "#bcb8ce", fontSize: 12, marginTop: 10 }}>
                  {featured.title}  ·  {featured.bpm} BPM  ·  {featured.genre}
              </Txt>
            </View>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 18 }}
            >
              <Button icon="play" onPress={() => onPlay(featured)}>
                Start a run
              </Button>
              {wide && (
                <Txt style={{ color: "#cfccde", fontSize: 10 }}>
                  HEADPHONES RECOMMENDED
                </Txt>
              )}
            </View>
          </View>
          <View
            style={{
              position: "absolute",
              top: 20,
              right: 20,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: "#ffffff30",
              backgroundColor: "#10111730",
            }}
          >
            <Txt style={{ fontSize: 9, letterSpacing: 1.3 }}>VOL. 001</Txt>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View your progress"
          onPress={onProgress}
          style={{
            flex: wide ? 1 : undefined,
            backgroundColor: c.surface,
            padding: 23,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Eyebrow>YOUR PERSONAL BEST</Eyebrow>
            <Icon name="arrow-up-right" size={15} color={c.muted} />
          </View>
          <Txt
            style={{ fontFamily: font.display, fontSize: 31, marginTop: 18 }}
          >
            Every note counts.
          </Txt>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              marginTop: 17,
              gap: 7,
            }}
          >
            <Txt style={{ fontSize: 40, fontFamily: font.display }}>
              {formatNumber(profile.bestCombo)}
            </Txt>
            <Txt style={{ color: c.muted, fontSize: 11 }}>best combo</Txt>
          </View>
          <View
            style={{ height: 1, backgroundColor: c.border, marginVertical: 18 }}
          />
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <View>
              <Txt style={{ fontFamily: font.medium, fontSize: 17 }}>
                {formatNumber(profile.roundsPlayed)}
              </Txt>
              <Txt style={{ color: c.muted, fontSize: 10, marginTop: 6 }}>
                sessions played
              </Txt>
            </View>
            <View>
              <Txt style={{ fontFamily: font.medium, fontSize: 17 }}>
                {formatNumber(profile.totalHits)}
              </Txt>
              <Txt style={{ color: c.muted, fontSize: 10, marginTop: 6 }}>
                notes in tune
              </Txt>
            </View>
          </View>
          <View
            style={{
              flexDirection: "row",
              gap: 6,
              alignItems: "center",
              marginTop: 20,
            }}
          >
            <Icon name="trending-up" size={13} color={c.mint} />
            <Txt style={{ fontSize: 10, color: c.mint }}>
              {profile.roundsPlayed
                ? "Keep the good rhythm going."
                : "Your first melody is waiting."}
            </Txt>
          </View>
        </Pressable>
      </View>
      <SectionTitle
        title="A sound for every mood"
        action="Explore library"
        onPress={onLibrary}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 23 }}
        contentContainerStyle={{ gap: 9 }}
      >
        {GENRES.map((g) => (
          <Chip key={g} selected={genre === g} onPress={() => setGenre(g)}>
            {g === "All" ? "All sounds" : g}
          </Chip>
        ))}
      </ScrollView>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 18, paddingBottom: 8 }}
      >
        {picks.map((song) => (
          <SongCard
            key={song.id}
            song={song}
            onPlay={onPlay}
            width={cardWidth}
          />
        ))}
      </ScrollView>
      <View
        style={{
          flexDirection: wide ? "row" : "column",
          gap: wide ? 35 : 26,
          marginTop: 29,
        }}
      >
        <View style={{ flex: wide ? 1.45 : undefined }}>
          <SectionTitle
            title="Press play. Tune out."
            subtitle="Original melodies. Ready whenever you are."
          />
          {SONGS.slice(5, 8).map((song, i) => (
            <SongRow key={song.id} song={song} index={i} onPlay={onPlay} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open the local music generator"
          onPress={onStudio}
          style={({ pressed }) => ({
            flex: wide ? 1 : undefined,
            borderWidth: 1,
            borderColor: "#444052",
            borderRadius: 16,
            padding: 25,
            backgroundColor: "#23212f",
            opacity: pressed ? 0.8 : 1,
            justifyContent: "space-between",
            minHeight: 238,
          })}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Eyebrow color={c.accent}>THE INFINITY STUDIO</Eyebrow>
            <Icon name="shuffle" size={21} color={c.accent} />
          </View>
          <View>
            <Txt
              style={{ fontFamily: font.display, fontSize: 33, marginTop: 14 }}
            >
              Never the same melody.
            </Txt>
            <Txt
              style={{
                color: "#afabc0",
                fontSize: 12,
                lineHeight: 20,
                marginTop: 8,
              }}
            >
              New sounds. New patterns. Create your own next favorite, right
              here on your device.
            </Txt>
          </View>
          <View
            style={{
              flexDirection: "row",
              gap: 10,
              alignItems: "center",
              marginTop: 22,
            }}
          >
            <Txt
              style={{ fontFamily: font.medium, color: c.accent, fontSize: 12 }}
            >
              Make something beautiful
            </Txt>
            <Icon name="arrow-right" color={c.accent} size={15} />
          </View>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          gap: 8,
          marginTop: 37,
        }}
      >
        <Icon name="wifi-off" size={12} color={c.faint} />
        <Txt style={{ color: c.faint, fontSize: 10 }}>
          No connection. No distractions. Just you and the music.
        </Txt>
      </View>
    </View>
  );
}
