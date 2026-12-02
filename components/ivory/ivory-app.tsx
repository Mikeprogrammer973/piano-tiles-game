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
import { font, palette as c } from "@/lib/ui/theme";
import { Brand, Icon, IconButton, Txt, type IconName } from "./primitives";
import { Discover } from "./discover";
import { Library, Studio } from "./library";
import { Progress } from "./progress";
import { Settings } from "./settings";
import { GameModal } from "./game";

type Page = "Discover" | "Library" | "Studio" | "Progress" | "Settings";
const NAV: { page: Page; icon: IconName }[] = [
  { page: "Discover", icon: "headphones" },
  { page: "Library", icon: "music" },
  { page: "Studio", icon: "shuffle" },
  { page: "Progress", icon: "bar-chart-2" },
];
export default function IvoryApp() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { ready, storageError } = useProfile();
  const [page, setPage] = useState<Page>("Discover");
  const [song, setSong] = useState<Song | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wide = width >= 820;
  const padding = wide ? 38 : 21;
  const contentWidth = Math.min(width, 1180) - padding * 2;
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
        <Brand />
        <ActivityIndicator color={c.accent} />
        <Txt style={{ color: c.muted, fontSize: 12 }}>Setting the mood...</Txt>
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
      <View style={{ borderBottomWidth: 1, borderBottomColor: c.border }}>
        <View
          style={{
            height: wide ? 88 : 67,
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
            <View style={{ flexDirection: "row", height: "100%", gap: 28 }}>
              {NAV.map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: page === item.page }}
                  onPress={() => navigate(item.page)}
                  key={item.page}
                  style={{
                    height: "100%",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    borderBottomWidth: 2,
                    borderBottomColor:
                      page === item.page ? c.accent : "transparent",
                  }}
                >
                  <Icon
                    name={item.icon}
                    size={15}
                    color={page === item.page ? c.text : c.muted}
                  />
                  <Txt
                    style={{
                      fontFamily: page === item.page ? font.medium : font.body,
                      fontSize: 12,
                      color: page === item.page ? c.text : c.muted,
                    }}
                  >
                    {item.page}
                  </Txt>
                </Pressable>
              ))}
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: wide ? 15 : 4,
            }}
          >
            {wide && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  borderRadius: 20,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  backgroundColor: "#b8d9c90a",
                  borderWidth: 1,
                  borderColor: "#b8d9c928",
                }}
              >
                <View
                  style={{
                    backgroundColor: c.mint,
                    width: 4,
                    height: 4,
                    borderRadius: 2,
                  }}
                />
                <Txt style={{ color: c.mint, fontSize: 9 }}>
                  OFFLINE & IN TUNE
                </Txt>
              </View>
            )}
            <IconButton
              name="sliders"
              onPress={() => navigate("Settings")}
              label="Open settings"
              active={page === "Settings"}
            />
            <View
              style={{
                width: 33,
                height: 33,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#d5b2ed18",
                borderWidth: 1,
                borderColor: "#d5b2ed30",
              }}
            >
              <Txt
                style={{
                  color: c.accent,
                  fontSize: 9,
                  fontFamily: font.medium,
                }}
              >
                YOU
              </Txt>
            </View>
          </View>
        </View>
      </View>
      {storageError && (
        <View
          style={{
            paddingHorizontal: padding,
            paddingVertical: 8,
            backgroundColor: "#eaa6ae15",
          }}
        >
          <Txt style={{ fontSize: 10, color: c.danger }}>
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
          paddingTop: wide ? 33 : 28,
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
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingTop: 24,
              marginTop: 24,
              borderTopWidth: 1,
              borderColor: c.border,
            }}
          >
            <Txt style={{ color: c.faint, fontSize: 9, letterSpacing: 1 }}>
              IVORY · A LITTLE MORE IN TUNE
            </Txt>
            <Txt style={{ color: c.faint, fontSize: 9 }}>100% LOCAL</Txt>
          </View>
        </View>
      </ScrollView>
      {!wide && (
        <View
          style={{
            backgroundColor: c.surface,
            borderTopWidth: 1,
            borderColor: c.border,
            paddingBottom: Math.max(insets.bottom, 10),
            paddingTop: 11,
            flexDirection: "row",
          }}
        >
          {NAV.map((item) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.page}
              accessibilityState={{ selected: item.page === page }}
              key={item.page}
              onPress={() => navigate(item.page)}
              style={{
                flex: 1,
                alignItems: "center",
                gap: 7,
                paddingVertical: 4,
              }}
            >
              <Icon
                name={item.icon}
                size={20}
                color={page === item.page ? c.accent : c.faint}
              />
              <Txt
                style={{
                  color: page === item.page ? c.accent : c.faint,
                  fontFamily: font.medium,
                  fontSize: 9,
                }}
              >
                {item.page}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      {song && <GameModal song={song} onClose={() => setSong(null)} />}
    </View>
  );
}
