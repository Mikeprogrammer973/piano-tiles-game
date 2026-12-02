import "@/global.css";
import "@/lib/_core/nativewind-pressable";
import "react-native-reanimated";
import React, { useCallback, useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { ActivityIndicator, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
  SafeAreaProvider,
  SafeAreaInsetsContext,
  SafeAreaFrameContext,
  initialWindowMetrics,
  type EdgeInsets,
  type Rect,
  type Metrics,
} from "react-native-safe-area-context";
import {
  initManusRuntime,
  subscribeSafeAreaInsets,
} from "@/lib/_core/manus-runtime";
import { ThemeProvider } from "@/lib/theme-provider";
import { ProfileProvider } from "@/lib/storage/profile-context";
import { palette as c } from "@/lib/ui/theme";

export const unstable_settings = { anchor: "(tabs)" };
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans: require("../assets/fonts/DMSans-Regular.ttf"),
    DMSansMedium: require("../assets/fonts/DMSans-Medium.ttf"),
    DMSansBold: require("../assets/fonts/DMSans-Bold.ttf"),
    Cormorant: require("../assets/fonts/Cormorant-Regular.ttf"),
    CormorantItalic: require("../assets/fonts/Cormorant-Italic.ttf"),
  });
  const [insets, setInsets] = useState<EdgeInsets>(
    initialWindowMetrics?.insets ?? { top: 0, right: 0, bottom: 0, left: 0 },
  );
  const [frame, setFrame] = useState<Rect>(
    initialWindowMetrics?.frame ?? { x: 0, y: 0, width: 0, height: 0 },
  );
  const handleMetrics = useCallback((metrics: Metrics) => {
    setInsets(metrics.insets);
    setFrame(metrics.frame);
  }, []);
  useEffect(() => {
    initManusRuntime();
    if (Platform.OS === "web") return subscribeSafeAreaInsets(handleMetrics);
  }, [handleMetrics]);
  const content = (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.background }}>
      <ProfileProvider>
        {fontsLoaded || fontError ? (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.background },
              animation: "fade",
            }}
          >
            <Stack.Screen name="(tabs)" />
          </Stack>
        ) : (
          <View
            style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
          >
            <ActivityIndicator color={c.accent} />
          </View>
        )}
      </ProfileProvider>
      <StatusBar style="light" />
    </GestureHandlerRootView>
  );
  return (
    <ThemeProvider>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        {Platform.OS === "web" ? (
          <SafeAreaFrameContext.Provider value={frame}>
            <SafeAreaInsetsContext.Provider value={insets}>
              {content}
            </SafeAreaInsetsContext.Provider>
          </SafeAreaFrameContext.Provider>
        ) : (
          content
        )}
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
