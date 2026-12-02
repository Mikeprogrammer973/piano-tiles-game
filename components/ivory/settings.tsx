import React, { useEffect, useRef, useState } from "react";
import { Modal, Switch, View } from "react-native";
import { createPiano } from "@/lib/audio/piano";
import type { Piano } from "@/lib/audio/types";
import type { Difficulty } from "@/lib/game/types";
import { useProfile } from "@/lib/storage/profile-context";
import { font, palette as c } from "@/lib/ui/theme";
import {
  Button,
  Chip,
  Eyebrow,
  Icon,
  SectionTitle,
  Txt,
  type IconName,
} from "./primitives";

function SettingRow({
  title,
  description,
  icon,
  value,
  onChange,
}: {
  title: string;
  description: string;
  icon: IconName;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 15,
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderColor: c.border,
      }}
    >
      <Icon name={icon} color={c.accent} size={19} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.medium, fontSize: 13 }}>{title}</Txt>
        <Txt
          style={{ color: c.muted, fontSize: 11, lineHeight: 18, marginTop: 5 }}
        >
          {description}
        </Txt>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: c.border, true: "#79638c" }}
        thumbColor={value ? c.accent : c.muted}
      />
    </View>
  );
}
export function Settings() {
  const { profile, updateSettings, resetProgress, storageError } = useProfile();
  const [confirm, setConfirm] = useState(false);
  const instrument = useRef<Piano | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  useEffect(() => {
    const p = createPiano();
    instrument.current = p;
    let active = true;
    p.prepare([60, 64, 67])
      .then(() => active && setAudioReady(true))
      .catch(() => undefined);
    return () => {
      active = false;
      p.dispose();
    };
  }, []);
  useEffect(() => {
    if (!profile.settings.sound) instrument.current?.stop();
  }, [profile.settings.sound]);
  const testSound = async () => {
    const p = instrument.current;
    await p?.unlock();
    if (profile.settings.sound) {
      p?.play(60, profile.settings.volume);
      p?.play(64, profile.settings.volume);
      p?.play(67, profile.settings.volume);
    }
  };
  return (
    <View style={{ maxWidth: 750 }}>
      <Eyebrow>MAKE IT YOURS</Eyebrow>
      <Txt style={{ fontFamily: font.display, fontSize: 49, marginTop: 7 }}>
        Fine-tune your space.
      </Txt>
      <Txt
        style={{ color: c.muted, fontSize: 13, marginTop: 8, marginBottom: 25 }}
      >
        Just the essentials. All preferences stay on this device.
      </Txt>
      <SettingRow
        title="Piano sound"
        description="Hear each note as you play it."
        icon="volume-2"
        value={profile.settings.sound}
        onChange={(sound) => updateSettings({ sound })}
      />
      <View
        style={{
          paddingVertical: 22,
          borderBottomWidth: 1,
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
          <Txt style={{ fontFamily: font.medium, fontSize: 13 }}>
            Piano volume
          </Txt>
          <Txt style={{ color: c.accent, fontSize: 12 }}>
            {Math.round(profile.settings.volume * 100)}%
          </Txt>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 13,
            marginTop: 19,
          }}
        >
          <Button
            secondary
            onPress={() =>
              updateSettings({
                volume: Math.max(
                  0,
                  Math.round((profile.settings.volume - 0.1) * 10) / 10,
                ),
              })
            }
          >
            −
          </Button>
          <View
            style={{
              flex: 1,
              height: 5,
              borderRadius: 4,
              backgroundColor: c.border,
            }}
          >
            <View
              style={{
                height: 5,
                borderRadius: 4,
                backgroundColor: c.accent,
                width: `${profile.settings.volume * 100}%`,
              }}
            />
          </View>
          <Button
            secondary
            onPress={() =>
              updateSettings({
                volume: Math.min(
                  1,
                  Math.round((profile.settings.volume + 0.1) * 10) / 10,
                ),
              })
            }
          >
            +
          </Button>
        </View>
        <Button
          secondary
          disabled={!audioReady || !profile.settings.sound}
          icon="music"
          onPress={testSound}
          style={{ alignSelf: "flex-start", marginTop: 15 }}
        >
          Test your piano
        </Button>
      </View>
      <SettingRow
        title="Haptic feedback"
        description="A subtle tap for every note. Available on supported phones."
        icon="smartphone"
        value={profile.settings.haptics}
        onChange={(haptics) => updateSettings({ haptics })}
      />
      <SettingRow
        title="Reduced motion"
        description="Skip screen transition animations. Tiles still move for rhythm gameplay."
        icon="wind"
        value={profile.settings.reducedMotion}
        onChange={(reducedMotion) => updateSettings({ reducedMotion })}
      />
      <View
        style={{
          paddingVertical: 23,
          borderBottomWidth: 1,
          borderColor: c.border,
        }}
      >
        <Txt style={{ fontFamily: font.medium, fontSize: 13 }}>
          Default difficulty
        </Txt>
        <Txt style={{ color: c.muted, fontSize: 11, marginTop: 7 }}>
          Less density for Easy. More notes for Hard. Change it before any
          session.
        </Txt>
        <View style={{ flexDirection: "row", gap: 9, marginTop: 18 }}>
          {(["Easy", "Normal", "Hard"] as Difficulty[]).map((d) => (
            <Chip
              key={d}
              selected={profile.settings.difficulty === d}
              onPress={() => updateSettings({ difficulty: d })}
            >
              {d}
            </Chip>
          ))}
        </View>
      </View>
      <View
        style={{
          backgroundColor: c.surface,
          padding: 23,
          borderRadius: 13,
          borderWidth: 1,
          borderColor: c.border,
          marginTop: 28,
        }}
      >
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <Icon name="shield" color={c.mint} size={18} />
          <Txt style={{ fontFamily: font.medium }}>Offline by design.</Txt>
        </View>
        <Txt
          style={{
            color: c.muted,
            fontSize: 12,
            lineHeight: 21,
            marginTop: 12,
          }}
        >
          No account. No cloud saves. No online database. Your scores, favorites
          and preferences belong to this device. Uninstalling the app can remove
          them.
        </Txt>
        {storageError && (
          <Txt style={{ color: c.danger, fontSize: 12, marginTop: 12 }}>
            Device storage is unavailable. Changes currently last only for this
            session.
          </Txt>
        )}
      </View>
      <View style={{ marginTop: 31 }}>
        <SectionTitle
          title="A fresh beginning"
          subtitle="Clear scores, session history, milestones and favorites. Keep your settings."
        />
        <Button
          secondary
          icon="trash-2"
          onPress={() => setConfirm(true)}
          style={{ alignSelf: "flex-start" }}
        >
          Reset local progress
        </Button>
      </View>
      <Txt style={{ color: c.faint, fontSize: 10, marginTop: 35 }}>
        IVORY 1.0 · Velvet Frequency palette · Original synthesized piano
      </Txt>
      <Modal
        visible={confirm}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirm(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#141119dd",
            justifyContent: "center",
            alignItems: "center",
            padding: 25,
          }}
        >
          <View
            style={{
              width: "100%",
              maxWidth: 390,
              padding: 27,
              borderRadius: 18,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Icon name="refresh-cw" size={26} color={c.danger} />
            <Txt
              style={{ fontFamily: font.display, fontSize: 33, marginTop: 17 }}
            >
              Start fresh?
            </Txt>
            <Txt
              style={{
                color: c.muted,
                fontSize: 12,
                lineHeight: 21,
                marginTop: 10,
              }}
            >
              This permanently clears your local scores, history, milestones and
              favorites. Your sound and difficulty settings will stay. There is
              no cloud backup.
            </Txt>
            <Button
              onPress={() => {
                resetProgress();
                setConfirm(false);
              }}
              style={{ backgroundColor: c.danger, marginTop: 25 }}
            >
              Yes, reset my progress
            </Button>
            <Button
              secondary
              onPress={() => setConfirm(false)}
              style={{ marginTop: 10 }}
            >
              Keep my progress
            </Button>
          </View>
        </View>
      </Modal>
    </View>
  );
}
