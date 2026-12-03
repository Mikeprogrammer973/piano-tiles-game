import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Song } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { getProfileTotals } from "@/lib/ui/song-stats";
import { font, gradients, palette as c, formatNumber } from "@/lib/ui/theme";
import { Brand, Gradient, Icon, IconButton, Txt, type IconName } from "./primitives";
import { Discover } from "./discover";
import { Library, Studio } from "./library";
import { Progress } from "./progress";
import { Settings } from "./settings";
import { GameModal } from "./game";

type Page = "Discover" | "Library" | "Studio" | "Progress" | "Settings";
const NAV: { page: Page; label: string; icon: IconName }[] = [
  { page: "Discover", label: "Home", icon: "home" },
  { page: "Library", label: "Songs", icon: "music" },
  { page: "Studio", label: "Create", icon: "shuffle" },
  { page: "Progress", label: "Stats", icon: "award" },
];

function Badge({ icon, value, color, label }: { icon: IconName; value: string; color: string; label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingLeft: 8,
        paddingRight: 12,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#00000040",
      }}
    >
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={11} color="#0b1450" />
      </View>
      <Txt style={{ fontFamily: font.bold, fontSize: 13 }}>{value}</Txt>
    </View>
  );
}

export default function IvoryApp() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { ready, storageError, profile } = useProfile();
  const [page, setPage] = useState<Page>("Discover");
  const [song, setSong] = useState<Song | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wide = width >= 820;
  const padding = wide ? 38 : 18;
  const contentWidth = Math.min(width, 1180) - padding * 2;
  const totals = getProfileTotals(profile);
  const navigate = (next: Page) => {
    setPage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  if (!ready)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.background,
          justifyContent: "center",
          alignItems: "center",
          gap: 22,
        }}
      >
        <Gradient colors={gradients.stage} />
        <Brand />
        <ActivityIndicator color={c.accent} />
        <Txt style={{ color: c.muted, fontSize: 12, fontFamily: font.bold }}>Loading…</Txt>
      </View>
    );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.background,
        paddingTop: Math.max(insets.top, wide ? 0 : 10),
      }}
    >
      <Gradient colors={gradients.stage} />
      <View
        style={{
          height: wide ? 80 : 60,
          width: "100%",
          maxWidth: 1180,
          alignSelf: "center",
          paddingHorizontal: padding,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="IVORY home"
          onPress={() => navigate("Discover")}
        >
          <Brand small={!wide} />
        </Pressable>
        {wide && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            {NAV.map((item) => {
              const active = page === item.page;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => navigate(item.page)}
                  key={item.page}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 18,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: active ? c.accent : "transparent",
                  }}
                >
                  <Icon name={item.icon} size={16} color={active ? "#0b1450" : c.muted} />
                  <Txt style={{ fontFamily: font.bold, fontSize: 13, color: active ? "#0b1450" : c.muted }}>
                    {item.label}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Badge icon="star" value={formatNumber(totals.stars)} color={c.gold} label="stars" />
          <Badge icon="award" value={formatNumber(totals.crowns)} color={c.accent} label="crowns" />
          <IconButton
            name="settings"
            onPress={() => navigate("Settings")}
            label="Open settings"
            active={page === "Settings"}
            color={c.text}
          />
        </View>
      </View>
      {storageError && (
        <View
          style={{
            paddingHorizontal: padding,
            paddingVertical: 8,
            backgroundColor: "#ff5c8a26",
          }}
        >
          <Txt style={{ fontSize: 11, color: c.danger }}>
            Local storage is unavailable. Your progress may not survive a
            restart.
          </Txt>
        </View>
      )}
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: wide ? 18 : 10,
          paddingBottom: 30,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 1180,
            alignSelf: "center",
            paddingHorizontal: padding,
          }}
        >
          {page === "Discover" && (
            <Discover
              width={contentWidth}
              onPlay={setSong}
              onLibrary={() => navigate("Library")}
              onStudio={() => navigate("Studio")}
              onProgress={() => navigate("Progress")}
            />
          )}
          {page === "Library" && <Library onPlay={setSong} />}
          {page === "Studio" && (
            <Studio width={contentWidth} onPlay={setSong} />
          )}
          {page === "Progress" && (
            <Progress width={contentWidth} onPlay={setSong} />
          )}
          {page === "Settings" && <Settings />}
        </View>
      </ScrollView>
      {!wide && (
        <View
          style={{
            backgroundColor: "#0f0830",
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderTopWidth: 2,
            borderColor: "#ffffff1a",
            paddingBottom: Math.max(insets.bottom, 10),
            paddingTop: 10,
            paddingHorizontal: 10,
            flexDirection: "row",
            gap: 6,
          }}
        >
          {NAV.map((item) => {
            const active = item.page === page;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                key={item.page}
                onPress={() => navigate(item.page)}
                style={{ flex: 1, alignItems: "center", gap: 4, paddingVertical: 4 }}
              >
                <View
                  style={{
                    width: 54,
                    height: 34,
                    borderRadius: 17,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? c.accent : "transparent",
                  }}
                >
                  <Icon name={item.icon} size={20} color={active ? "#0b1450" : c.faint} />
                </View>
                <Txt
                  style={{
                    color: active ? c.text : c.faint,
                    fontFamily: font.bold,
                    fontSize: 10,
                  }}
                >
                  {item.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      )}
      {song && <GameModal song={song} onClose={() => setSong(null)} />}
    </View>
  );
}
