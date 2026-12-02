import React from "react";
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
      style={{ fontFamily: font.bold, fontSize: 10, letterSpacing: 2.2, color }}
    >
      {children}
    </Txt>
  );
}
export function Brand({ small = false }: { small?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          gap: 3,
          height: 25,
        }}
      >
        {[19, 25, 16, 22].map((height, i) => (
          <View
            key={i}
            style={{
              height,
              width: small ? 4 : 5,
              borderRadius: 1.5,
              backgroundColor: i === 2 ? c.accent : c.text,
            }}
          />
        ))}
      </View>
      <Txt
        style={{
          fontFamily: font.display,
          fontSize: small ? 28 : 34,
          letterSpacing: 4,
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
        backgroundColor: active ? "#c3bcf419" : "transparent",
      })}
    >
      <Icon name={name} size={size} color={active ? c.accent : color} />
    </Pressable>
  );
}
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
          backgroundColor: secondary ? c.raised : c.text,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon && (
        <Icon name={icon} size={16} color={secondary ? c.text : c.background} />
      )}
      <Txt
        style={{
          fontFamily: font.bold,
          fontSize: 13,
          color: secondary ? c.text : c.background,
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
        backgroundColor: selected ? c.text : "transparent",
        borderWidth: 1,
        borderColor: selected ? c.text : c.border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon && (
        <Icon name={icon} size={13} color={selected ? c.background : c.muted} />
      )}
      <Txt
        style={{
          color: selected ? c.background : c.muted,
          fontSize: 12,
          fontFamily: selected ? font.bold : font.medium,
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
        marginBottom: 18,
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.display, fontSize: 29 }}>{title}</Txt>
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
            gap: 7,
            alignItems: "center",
            paddingVertical: 10,
          }}
        >
          <Txt
            style={{ color: c.accent, fontSize: 12, fontFamily: font.medium }}
          >
            {action}
          </Txt>
          <Icon name="arrow-up-right" size={14} color={c.accent} />
        </Pressable>
      )}
    </View>
  );
}
export const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
});
