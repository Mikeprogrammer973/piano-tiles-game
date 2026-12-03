import React, { useId } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextProps,
  type ViewStyle,
  type StyleProp,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { font, palette as c } from "@/lib/ui/theme";

export type IconName = React.ComponentProps<typeof Feather>["name"];
export const Icon = ({
  name,
  size = 20,
  color = c.text,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => <Feather name={name} size={size} color={color} />;
export function Txt({ style, children, ...props }: TextProps) {
  return (
    <Text
      {...props}
      style={[{ fontFamily: font.body, fontSize: 14, color: c.text }, style]}
    >
      {children}
    </Text>
  );
}
export function Eyebrow({
  children,
  color = c.muted,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <Txt
      style={{ fontFamily: font.bold, fontSize: 11, letterSpacing: 1.6, color }}
    >
      {children}
    </Txt>
  );
}

/** "#rrggbbaa" → svg stop colour plus opacity, so gradients can fade to transparent. */
function toStop(color: string) {
  if (/^#[0-9a-f]{8}$/i.test(color)) {
    return { color: color.slice(0, 7), opacity: parseInt(color.slice(7), 16) / 255 };
  }
  return { color, opacity: 1 };
}
/** Fills its parent with a linear gradient; vertical (top→bottom) unless `horizontal`. */
export function Gradient({
  colors,
  horizontal = false,
  style,
}: {
  colors: string[];
  horizontal?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const last = Math.max(1, colors.length - 1);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={horizontal ? "1" : "0"} y2={horizontal ? "0" : "1"}>
            {colors.map((color, index) => {
              const stop = toStop(color);
              return <Stop key={index} offset={`${(index / last) * 100}%`} stopColor={stop.color} stopOpacity={stop.opacity} />;
            })}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
/** Filled and empty stars, as on a song card or the result screen. */
export function StarRow({
  count,
  total = 3,
  size = 16,
  gap = 2,
}: {
  count: number;
  total?: number;
  size?: number;
  gap?: number;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${count} of ${total} stars`}
      style={{ flexDirection: "row", gap }}
    >
      {Array.from({ length: total }, (_, index) => (
        <Txt
          key={index}
          style={{
            fontSize: size,
            lineHeight: size + 3,
            includeFontPadding: false,
            color: index < count ? c.gold : "#ffffff2e",
            textShadowColor: index < count ? "#ff9d00" : "transparent",
            textShadowRadius: index < count ? 6 : 0,
          }}
        >
          ★
        </Txt>
      ))}
    </View>
  );
}
export function Brand({ small = false }: { small?: boolean }) {
  const tiles = [c.accent, c.pink, c.gold, c.mint];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2, height: small ? 22 : 26 }}>
        {[14, 22, 17, 25].map((height, i) => (
          <View
            key={i}
            style={{
              height: small ? height * 0.88 : height,
              width: small ? 6 : 7,
              borderRadius: 3,
              backgroundColor: tiles[i],
            }}
          />
        ))}
      </View>
      <Txt
        style={{
          fontFamily: font.bold,
          fontSize: small ? 22 : 30,
          letterSpacing: 1.5,
        }}
      >
        IVORY
      </Txt>
    </View>
  );
}
export function IconButton({
  name,
  onPress,
  label,
  color = c.muted,
  active = false,
  size = 19,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  active?: boolean;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.55 : 1,
        backgroundColor: active ? "#ffffff24" : "transparent",
      })}
    >
      <Icon name={name} size={size} color={active ? c.accent : color} />
    </Pressable>
  );
}
/** Chunky pill with a pressed-in edge, the main call to action everywhere. */
export function Button({
  children,
  onPress,
  icon,
  secondary = false,
  style,
  disabled = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: secondary ? "#ffffff1f" : c.accent,
          borderBottomColor: secondary ? "#00000050" : "#0b9fc2",
          opacity: disabled ? 0.45 : 1,
          transform: [{ translateY: pressed ? 3 : 0 }],
        },
        style,
      ]}
    >
      {icon && (
        <Icon name={icon} size={17} color={secondary ? c.text : "#0b1450"} />
      )}
      <Txt
        style={{
          fontFamily: font.bold,
          fontSize: 15,
          letterSpacing: 0.4,
          color: secondary ? c.text : "#0b1450",
        }}
      >
        {children}
      </Txt>
    </Pressable>
  );
}
export function Chip({
  children,
  selected = false,
  onPress,
  icon,
}: {
  children: React.ReactNode;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingHorizontal: 17,
        paddingVertical: 10,
        borderRadius: 22,
        backgroundColor: selected ? c.gold : "#ffffff17",
        borderBottomWidth: 3,
        borderBottomColor: selected ? "#c9921a" : "#00000030",
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon && (
        <Icon name={icon} size={13} color={selected ? "#3b2600" : c.muted} />
      )}
      <Txt
        style={{
          color: selected ? "#3b2600" : c.muted,
          fontSize: 12,
          fontFamily: font.bold,
        }}
      >
        {children}
      </Txt>
    </Pressable>
  );
}
export function SectionTitle({
  title,
  subtitle,
  action,
  onPress,
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.bold, fontSize: 22 }}>{title}</Txt>
        {subtitle && (
          <Txt style={{ color: c.muted, fontSize: 12, marginTop: 3 }}>
            {subtitle}
          </Txt>
        )}
      </View>
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={{
            flexDirection: "row",
            gap: 6,
            alignItems: "center",
            paddingVertical: 10,
          }}
        >
          <Txt
            style={{ color: c.accent, fontSize: 12, fontFamily: font.bold }}
          >
            {action}
          </Txt>
          <Icon name="chevron-right" size={15} color={c.accent} />
        </Pressable>
      )}
    </View>
  );
}
export const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 26,
    borderBottomWidth: 5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.border,
  },
});
