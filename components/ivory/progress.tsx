import React from "react";
import { Pressable, View } from "react-native";
import { getSong } from "@/lib/game/catalog";
import type { Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { font, palette as c, formatNumber } from "@/lib/ui/theme";
import { Eyebrow, Icon, SectionTitle, Txt, type IconName } from "./primitives";

export function Progress({
  width,
  onPlay,
}: {
  width: number;
  onPlay: (s: Song) => void;
}) {
  const { profile } = useProfile();
  const stats: {
    value: string;
    label: string;
    icon: IconName;
    color: string;
  }[] = [
    {
      value: formatNumber(profile.roundsPlayed),
      label: "Sessions played",
      icon: "headphones",
      color: c.accent,
    },
    {
      value: formatNumber(profile.totalHits),
      label: "Notes in tune",
      icon: "music",
      color: c.mint,
    },
      {
        value: `${formatNumber(profile.bestCombo)}×`,
        label: "Best combo",
        icon: "zap",
        color: c.gold,
      },
      {
        value: `${Math.max(0, ...profile.history.map((r) => r.crowns ?? 0))} / 5`,
        label: "Best Challenge crowns",
        icon: "award",
        color: c.accent,
      },
  ];
  const milestones = [
    {
      title: "The first note",
      detail: "Complete your first session",
      achieved: profile.roundsPlayed >= 1,
      value: profile.roundsPlayed,
      target: 1,
    },
    {
      title: "Finding your flow",
      detail: "Hit 50 notes",
      achieved: profile.totalHits >= 50,
      value: profile.totalHits,
      target: 50,
    },
    {
      title: "In perfect company",
      detail: "Build a 20-note combo",
      achieved: profile.bestCombo >= 20,
      value: profile.bestCombo,
      target: 20,
    },
    {
      title: "A world of melodies",
      detail: "Hit 500 notes",
      achieved: profile.totalHits >= 500,
      value: profile.totalHits,
      target: 500,
    },
  ];
  return (
    <View>
      <Eyebrow>YOUR MUSICAL JOURNEY</Eyebrow>
      <Txt style={{ fontFamily: font.display, fontSize: 49, marginTop: 7 }}>
        A rhythm of your own.
      </Txt>
      <Txt style={{ color: c.muted, fontSize: 13, marginTop: 8 }}>
        Small moments of practice. A collection of beautiful progress.
      </Txt>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 14,
          marginTop: 28,
          marginBottom: 34,
        }}
      >
        {stats.map((stat) => (
          <View
            key={stat.label}
            style={{
              flex: 1,
              minWidth: 90,
              padding: width > 600 ? 25 : 15,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              borderRadius: 14,
            }}
          >
            <Icon name={stat.icon} color={stat.color} size={20} />
            <Txt
              style={{
                fontFamily: font.display,
                fontSize: width > 600 ? 46 : 34,
                marginTop: 16,
              }}
            >
              {stat.value}
            </Txt>
            <Txt style={{ color: c.muted, fontSize: 10, marginTop: 5 }}>
              {stat.label}
            </Txt>
          </View>
        ))}
      </View>
      <SectionTitle
        title="Little milestones"
        subtitle="Earned through play. Nothing to buy, nothing to unlock online."
      />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 14,
          marginBottom: 32,
        }}
      >
        {milestones.map((m) => (
          <View
            key={m.title}
            style={{
              width: width > 650 ? (width - 42) / 4 : (width - 14) / 2,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: m.achieved ? "#b8d9c955" : c.border,
              borderRadius: 13,
              padding: 18,
            }}
          >
            <Icon
              name={m.achieved ? "award" : "circle"}
              size={23}
              color={m.achieved ? c.mint : c.faint}
            />
            <Txt
              style={{ fontFamily: font.medium, fontSize: 13, marginTop: 15 }}
            >
              {m.title}
            </Txt>
            <Txt
              style={{
                color: c.muted,
                fontSize: 10,
                lineHeight: 17,
                marginTop: 6,
                minHeight: 34,
              }}
            >
              {m.detail}
            </Txt>
            <View
              style={{
                marginTop: 17,
                height: 3,
                backgroundColor: c.border,
                borderRadius: 2,
              }}
            >
              <View
                style={{
                  width: `${Math.min(100, (m.value / m.target) * 100)}%`,
                  height: 3,
                  backgroundColor: m.achieved ? c.mint : c.accent,
                  borderRadius: 2,
                }}
              />
            </View>
            <Txt
              style={{
                fontSize: 9,
                color: m.achieved ? c.mint : c.faint,
                marginTop: 9,
              }}
            >
              {m.achieved
                ? "ACHIEVED"
                : `${Math.min(m.value, m.target)} / ${m.target}`}
            </Txt>
          </View>
        ))}
      </View>
      <SectionTitle
        title="Your recent sessions"
        subtitle="Your latest 100 rounds stay here, on this device."
      />
      {profile.history.length ? (
        profile.history.slice(0, 15).map((r) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Replay ${r.title}`}
            onPress={() => {
              const song = getSong(r.songId);
              if (song) onPlay(song);
            }}
            key={r.id}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 15,
              paddingVertical: 16,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 9,
                backgroundColor: "#d5b2ed15",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Txt
                style={{
                  fontFamily: font.display,
                  fontSize: 28,
                  color: c.accent,
                }}
              >
                {r.rank}
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontFamily: font.medium, fontSize: 13 }}>
                {r.title}
              </Txt>
              <Txt style={{ color: c.muted, fontSize: 10, marginTop: 5 }}>
                  {r.difficulty} · {r.mode === "challenge" ? `${r.crowns ?? 0}/5 crowns` : `${r.stars ?? 0}/3 stars`} · {r.accuracy.toFixed(1)}% accuracy ·{" "}
                {new Date(r.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </Txt>
            </View>
            <Txt style={{ fontFamily: font.medium, fontSize: 15 }}>
              {formatNumber(r.score)}
            </Txt>
            <Icon name="rotate-ccw" size={15} color={c.faint} />
          </Pressable>
        ))
      ) : (
        <View style={{ alignItems: "center", paddingVertical: 45, gap: 14 }}>
          <Icon name="headphones" size={30} color={c.accent} />
          <Txt style={{ fontFamily: font.display, fontSize: 28 }}>
            Your story starts with a melody.
          </Txt>
          <Txt style={{ color: c.muted, fontSize: 12, textAlign: "center" }}>
            Complete a session to see your score and progress here.
          </Txt>
        </View>
      )}
    </View>
  );
}
