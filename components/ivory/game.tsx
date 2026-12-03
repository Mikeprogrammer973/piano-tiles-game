import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  Platform,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Polyline } from "react-native-svg";
import type { Difficulty, GameState, Song } from "@/lib/game/types";
import {
  getChallengeAccuracy,
  getCrowns,
  getLiveStars,
  getNormalAccuracy,
  getStars,
  getTileExitSeconds,
  LEAD_IN_SECONDS,
  TILE_TARGET_Y_RATIO,
  TILE_TRAVEL_VIEWPORTS,
} from "@/lib/game/engine";
import { useGameSession } from "@/hooks/use-game-session";
import { useProfile } from "@/lib/storage/profile-context";
import { getBeatPulse, getHoldFill, getTapEffect } from "@/lib/ui/board-fx";
import {
  art,
  font,
  gradients,
  palette as c,
  formatNumber,
} from "@/lib/ui/theme";
import { Button, Chip, Gradient, Icon, StarRow, Txt, type IconName } from "./primitives";

export function GameModal({
  song,
  onClose,
}: {
  song: Song;
  onClose: () => void;
}) {
  const { profile } = useProfile();
  const [difficulty, setDifficulty] = useState<Difficulty>(
    profile.settings.difficulty,
  );
  const [attempt, setAttempt] = useState(0);
  const [sessionId, setSessionId] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const retry = () => {
    setSessionId(`${Date.now()}-${Math.random().toString(36).slice(2)}`);
    setAttempt((a) => a + 1);
  };
  return (
    <Modal
      visible
      animationType={profile.settings.reducedMotion ? "none" : "fade"}
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <GameRound
        key={`${song.id}:${difficulty}:${attempt}`}
        song={song}
        difficulty={difficulty}
        setDifficulty={setDifficulty}
        sessionId={sessionId}
        onClose={onClose}
        onRetry={retry}
      />
    </Modal>
  );
}
function GameRound({
  song,
  difficulty,
  setDifficulty,
  sessionId,
  onClose,
  onRetry,
}: {
  song: Song;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  sessionId: string;
  onClose: () => void;
  onRetry: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const boardWidth = width;
  const boardHeight = height;
  const tileHeight = Math.min(150, Math.max(88, boardWidth * 0.42));
  const tileExitForSpeed = useCallback(
    (speedMultiplier: number) => getTileExitSeconds(boardHeight, tileHeight, speedMultiplier),
    [boardHeight, tileHeight],
  );
  const { profile, updateSettings, storageError } = useProfile();
  const session = useGameSession(song, difficulty, sessionId, tileExitForSpeed);
  const { chart, state, stage, time, taps, press, release, getTime, mode, speed: speedMultiplier } = session;
  const targetY = boardHeight * TILE_TARGET_Y_RATIO;
  const fallSpeed = (boardHeight / TILE_TRAVEL_VIEWPORTS) * speedMultiplier;
  const tileExitSeconds = getTileExitSeconds(boardHeight, tileHeight, speedMultiplier);
  const visible = chart.notes.filter((n) => {
    if (state.judged.has(n.id)) return false;
    if (state.active.some((active) => active.id === n.id)) return true;
    return time <= n.time + tileExitSeconds && n.time <= time + 1.8 / speedMultiplier;
  });
  const lastFlash = session.flash;
  const [impactPulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!lastFlash) return;
    impactPulse.stopAnimation();
    impactPulse.setValue(0);
    const pulse = Animated.timing(impactPulse, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    pulse.start();
    return () => pulse.stop();
  }, [impactPulse, lastFlash]);
  const impactOpacity = impactPulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0] });
  const impactScale = impactPulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1.45] });
  const missOpacity = impactPulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0] });
  const accuracy = mode === "challenge" ? getChallengeAccuracy(state) : getNormalAccuracy(state);
  const resultScore = mode === "challenge" ? state.challengeScore : state.normalSnapshot?.score ?? state.score;
  const resultMaxCombo = mode === "challenge" ? state.challengeMaxCombo : state.normalSnapshot?.maxCombo ?? state.maxCombo;
  const resultPerfect = mode === "challenge" ? state.challengePerfect : state.normalSnapshot?.perfect ?? state.perfect;
  // Records are written mid-round, so compare against the bests captured when the round began.
  const [initialBest] = useState(() => ({
    normal: profile.best[`${song.id}:${difficulty}`] ?? 0,
    challenge: profile.best[`${song.id}:${difficulty}:challenge`] ?? 0,
  }));
  const newBest = resultScore > 0 && resultScore > (mode === "challenge" ? initialBest.challenge : initialBest.normal);
  const stars = getStars(state);
  const crowns = getCrowns(state);
  const normalNoteCount = chart.normalNoteCount ?? chart.notes.length;
  const challengeNoteCount = chart.challengeNoteCount ?? Math.max(0, chart.notes.length - normalNoteCount);
  const phaseHits = mode === "normal" ? state.judged.size : state.challengeHits;
  const phaseTotal = mode === "normal" ? normalNoteCount : challengeNoteCount;
  const progressPercent = phaseTotal ? (phaseHits / phaseTotal) * 100 : 0;
  const liveStars = mode === "normal" ? getLiveStars(state, normalNoteCount) : 0;
  const laneWidth = boardWidth / 4;
  const beatPulse = stage === "playing" && time >= LEAD_IN_SECONDS ? getBeatPulse(time - LEAD_IN_SECONDS, song.bpm) : 0;
  const lastTap = taps.length ? taps[taps.length - 1] : undefined;
  const scorePop = lastTap ? getTapEffect(time - lastTap.at)?.scorePop ?? 1 : 1;
  const beamHeight = boardHeight * 0.34;
  // Notes sharing one time are a double tile; they get a marker so the pair reads at a glance.
  const doubleTimes = useMemo(() => {
    const seen = new Set<number>();
    const doubled = new Set<number>();
    for (const note of chart.notes) {
      if (seen.has(note.time)) doubled.add(note.time);
      seen.add(note.time);
    }
    return doubled;
  }, [chart]);
  const laneTouches = useRef(new Map<number, { lane: number; isSlide: boolean }>());
  const laneFromX = (pageX: number) => {
    const boardLeft = (width - boardWidth) / 2;
    return Math.max(0, Math.min(3, Math.floor(((pageX - boardLeft) / boardWidth) * 4)));
  };
  const startTouch = (identifier: number, pageX: number, touchY: number) => {
    const lane = laneFromX(pageX);
    const touchTime = getTime();
    const touch = { lane, isSlide: false };
    laneTouches.current.set(identifier, touch);
    let touchedTile: (typeof chart.notes)[number] | undefined;
    let nearestCenter = Infinity;
    for (const note of chart.notes) {
      if (note.lane !== lane || state.judged.has(note.id) || state.active.some((active) => active.id === note.id)) continue;
      const top = targetY - (note.time - touchTime) * fallSpeed - tileHeight / 2;
      const tileHeightNow = note.kind === "hold"
        ? tileHeight + (note.endTime - note.time) * fallSpeed
        : tileHeight;
      if (touchY < top || touchY > top + tileHeightNow) continue;
      const centerDistance = Math.abs(touchY - (top + tileHeightNow / 2));
      if (centerDistance < nearestCenter) {
        nearestCenter = centerDistance;
        touchedTile = note;
      }
    }
    const note = press(lane, touchedTile?.id, true, identifier);
    touch.isSlide = note?.kind === "slide";
  };
  const moveTouch = (identifier: number, pageX: number) => {
    const touch = laneTouches.current.get(identifier);
    if (!touch || stage !== "playing") return;
    const nextLane = laneFromX(pageX);
    if (nextLane === touch.lane) return;
    const anotherFingerStillOnLane = Array.from(laneTouches.current.entries()).some(
      ([otherIdentifier, otherTouch]) => otherIdentifier !== identifier && otherTouch.lane === touch.lane,
    );
    if (!touch.isSlide && !anotherFingerStillOnLane) release(touch.lane, identifier);
    const note = press(nextLane, undefined, false, identifier);
    touch.lane = nextLane;
    if (note?.kind === "slide") touch.isSlide = true;
  };
  const endTouch = (identifier: number) => {
    const touch = laneTouches.current.get(identifier);
    if (!touch) return;
    const anotherFingerStillOnLane = Array.from(laneTouches.current.entries()).some(
      ([otherIdentifier, otherTouch]) => otherIdentifier !== identifier && otherTouch.lane === touch.lane,
    );
    if (!anotherFingerStillOnLane) release(touch.lane, identifier);
    laneTouches.current.delete(identifier);
  };
  const laneTints = ["#ffffff10", "#00000026", "#ffffff10", "#00000026"];
  const judgmentColor = state.lastJudgment === "MISS" ? "#ff6f95" : state.lastJudgment === "PERFECT" ? "#ffe45c" : "#7ff3ff";
  const progressFill = Math.min(100, progressPercent);
  const markerCount = mode === "normal" ? 3 : 5;
  const markersLit = mode === "normal" ? liveStars : crowns;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View
        onTouchStart={(event) => {
          const changed = Array.from(event.nativeEvent.changedTouches ?? []);
          if (changed.length) {
            for (const touch of changed) startTouch(touch.identifier, touch.pageX, touch.locationY ?? touch.pageY);
          } else {
            startTouch(event.nativeEvent.identifier ?? 0, event.nativeEvent.pageX, event.nativeEvent.locationY ?? event.nativeEvent.pageY);
          }
        }}
        onTouchMove={(event) => {
          const changed = Array.from(event.nativeEvent.changedTouches ?? []);
          for (const touch of changed) moveTouch(touch.identifier, touch.pageX);
        }}
        onTouchEnd={(event) => {
          const changed = Array.from(event.nativeEvent.changedTouches ?? []);
          for (const touch of changed) endTouch(touch.identifier);
        }}
        onTouchCancel={() => {
          for (const identifier of laneTouches.current.keys()) endTouch(identifier);
        }}
        style={{ width: boardWidth, height: boardHeight, alignSelf: "stretch", backgroundColor: c.background, overflow: "hidden" }}
      >
        <Gradient colors={gradients.stage} />
        <Image
          source={art[song.artwork]}
          resizeMode="cover"
          pointerEvents="none"
          style={{ position: "absolute", width: "100%", height: "100%", opacity: 0.2 }}
        />
        <Gradient colors={[`${song.color}40`, "#00000000", "#0a053a99"]} />
        {laneTints.map((tint, lane) => (
          <View
            key={lane}
            pointerEvents="none"
            style={{ position: "absolute", left: lane * laneWidth, width: laneWidth, height: "100%", backgroundColor: tint, borderLeftWidth: lane > 0 ? 1 : 0, borderColor: "#ffffff2e" }}
          />
        ))}
        {beatPulse > 0 && (
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#ffffff", opacity: beatPulse * 0.06 }} />
        )}
        {state.heldLanes.map((lane) => (
          <View key={`held-${lane}`} pointerEvents="none" style={{ position: "absolute", left: lane * laneWidth, width: laneWidth, top: 0, bottom: 0, backgroundColor: "#7ff3ff", opacity: 0.12 }} />
        ))}
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: 0, right: 0, top: targetY - 1, height: 2, backgroundColor: "#ffffff66", zIndex: 2 }}
        />
        {lastFlash && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: lastFlash.lane * laneWidth,
              width: laneWidth,
              top: targetY - beamHeight,
              height: beamHeight + tileHeight / 2,
              opacity: impactOpacity,
              zIndex: 3,
            }}
          >
            <Gradient colors={lastFlash.judgment === "MISS" ? ["#ff3b6b00", "#ff3b6bd9"] : ["#7ff3ff00", "#7ff3ffd9"]} />
            <Animated.View
              style={{
                position: "absolute",
                bottom: tileHeight / 2 - 12,
                alignSelf: "center",
                width: laneWidth * 0.7,
                height: 24,
                borderRadius: 12,
                backgroundColor: lastFlash.judgment === "MISS" ? "#ff8aa8" : "#ffffff",
                transform: [{ scale: impactScale }],
              }}
            />
          </Animated.View>
        )}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          <Svg width={boardWidth} height={boardHeight} style={{ position: "absolute", top: 0, left: 0 }}>
            {visible.flatMap((note) => note.kind === "slide" ? [(
              <Polyline
                key={`slide-line-${note.id}`}
                points={[{ lane: note.lane, time: note.time }, ...note.path]
                  .map((point) => `${point.lane * laneWidth + laneWidth / 2},${targetY - (point.time - time) * fallSpeed}`)
                  .join(" ")}
                stroke="#ffffff"
                strokeOpacity={0.7}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )] : [])}
          </Svg>
          {visible.map((note) => {
            const activeHold = note.kind === "hold"
              ? state.active.find((active) => active.id === note.id && active.kind === "hold")
              : undefined;
            const holdFill = note.kind === "hold" && activeHold
              ? getHoldFill({ time, noteTime: note.time, endTime: note.endTime, fallSpeed, tileHeight })
              : null;
            const isDouble = note.kind === "tap" && doubleTimes.has(note.time);
            const noteHeight = note.kind === "hold" ? tileHeight + (note.endTime - note.time) * fallSpeed : tileHeight;
            return (
              <View
                key={note.id}
                style={{
                  position: "absolute",
                  left: note.lane * laneWidth + 2,
                  width: laneWidth - 4,
                  top: targetY - tileHeight / 2,
                  transform: [{ translateY: -(note.time - time) * fallSpeed }],
                  height: noteHeight,
                  borderRadius: 12,
                  overflow: "hidden",
                  backgroundColor: note.kind === "slide" ? "#1a1240" : "#07070f",
                  borderWidth: note.kind === "tap" ? 1 : 2,
                  borderColor: note.kind === "hold" ? c.accent : note.kind === "slide" ? "#b9a3ff" : "#ffffff1a",
                }}
              >
                <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: "38%", backgroundColor: "#ffffff0d" }} />
                {isDouble && <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 5, backgroundColor: c.pink }} />}
                {note.kind === "hold" && (
                  <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: tileHeight, backgroundColor: "#2de2ff1f", alignItems: "center", justifyContent: "center" }}>
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c.accent }} />
                  </View>
                )}
                {holdFill && (
                  <View
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: holdFill.top,
                      height: holdFill.height,
                      backgroundColor: "#2de2ff",
                      borderTopWidth: 3,
                      borderColor: "#e6fdff",
                      opacity: 0.86 + 0.14 * Math.sin(time * 22),
                    }}
                  />
                )}
              </View>
            );
          })}
          {visible.flatMap((note) => note.kind === "slide" ? note.path.map((point, index) => (
            <View key={`slide-${note.id}-${index}`} style={{ position: "absolute", left: point.lane * laneWidth + laneWidth / 2 - 8, top: targetY - 8, transform: [{ translateY: -(point.time - time) * fallSpeed }], width: 16, height: 16, borderRadius: 8, backgroundColor: "#ffffff", borderWidth: 3, borderColor: c.violet, zIndex: 3 }} />
          )) : [])}
          {state.active.filter((item) => item.kind === "hold").map((item) => {
            const held = chart.notes[item.id];
            if (!held) return null;
            const pulse = 0.8 + 0.2 * Math.sin(time * 22);
            return (
              <View key={`hold-glow-${item.id}`} style={{ position: "absolute", left: held.lane * laneWidth, width: laneWidth, top: targetY - 150, height: 150 + 6, zIndex: 3, opacity: pulse }}>
                <Gradient colors={["#2de2ff00", "#2de2ffb3"]} />
                <View style={{ position: "absolute", left: 8, right: 8, bottom: 0, height: 10, borderRadius: 5, backgroundColor: "#ffffff" }} />
              </View>
            );
          })}
          {taps.map((tap) => {
            const effect = getTapEffect(time - tap.at);
            if (!effect) return null;
            const struck = chart.notes[tap.noteId];
            const centerX = tap.lane * laneWidth + laneWidth / 2;
            const tone = tap.judgment === "PERFECT" ? "#ffe45c" : "#7ff3ff";
            return (
              <React.Fragment key={`tap-${tap.noteId}-${tap.lane}-${tap.at}`}>
                {tap.kind === "tap" && struck && (
                  <View
                    style={{
                      position: "absolute",
                      left: tap.lane * laneWidth + 2,
                      width: laneWidth - 4,
                      top: targetY - tileHeight / 2 - (struck.time - time) * fallSpeed,
                      height: tileHeight,
                      borderRadius: 12,
                      backgroundColor: "#9ff8ff",
                      opacity: effect.ghostOpacity,
                      transform: [{ scale: effect.ghostScale }],
                    }}
                  />
                )}
                <View
                  style={{
                    position: "absolute",
                    left: centerX - effect.ringSize / 2,
                    top: targetY - effect.ringSize / 2,
                    width: effect.ringSize,
                    height: effect.ringSize,
                    borderRadius: effect.ringSize / 2,
                    borderWidth: effect.ringWidth,
                    borderColor: tone,
                    opacity: effect.ringOpacity,
                  }}
                />
                {effect.sparks.map((spark, index) => (
                  <View
                    key={index}
                    style={{
                      position: "absolute",
                      left: centerX + spark.dx - spark.size / 2,
                      top: targetY + spark.dy - spark.size / 2,
                      width: spark.size,
                      height: spark.size,
                      borderRadius: spark.size / 2,
                      backgroundColor: tone,
                      opacity: spark.opacity,
                    }}
                  />
                ))}
              </React.Fragment>
            );
          })}
        </View>
        {lastFlash?.judgment === "MISS" && (
          <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#ff2d55", opacity: missOpacity, zIndex: 7 }} />
        )}
        {lastFlash && state.lastJudgment && (
          <View pointerEvents="none" style={{ position: "absolute", top: targetY - tileHeight / 2 - 64, left: lastFlash.lane * laneWidth - laneWidth / 2, width: laneWidth * 2, alignItems: "center", zIndex: 6 }}>
            <Txt style={{ fontFamily: font.bold, letterSpacing: 1.2, fontSize: 22, textAlign: "center", color: judgmentColor, textShadowColor: "#00000099", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6, includeFontPadding: false }}>
              {state.lastJudgment === "GOOD" ? "COOL!" : `${state.lastJudgment}${state.lastJudgment === "PERFECT" ? "!" : ""}`}
            </Txt>
            {lastFlash.offset !== null && Math.abs(lastFlash.offset) > 0.015 && <Txt style={{ color: "#ffffffdd", fontSize: 10, textAlign: "center", marginTop: 3, fontFamily: font.bold, letterSpacing: 1 }}>{lastFlash.offset < 0 ? "EARLY" : "LATE"}</Txt>}
            {lastFlash.holdProgress !== null && <Txt style={{ color: "#c8fbff", fontSize: 10, textAlign: "center", marginTop: 3, fontFamily: font.bold, letterSpacing: 1 }}>{lastFlash.holdProgress >= 0.98 ? "FULL HOLD" : `HOLD ${Math.round(lastFlash.holdProgress * 100)}%`}</Txt>}
          </View>
        )}
        {stage === "playing" && time < 2 && (
          <View pointerEvents="none" style={{ position: "absolute", top: "32%", alignSelf: "center", alignItems: "center" }}>
            <Txt style={{ fontFamily: font.bold, fontSize: 96, lineHeight: 104, color: "#ffffff", textShadowColor: "#00000066", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 10 }}>{Math.ceil(2 - time)}</Txt>
            <Txt style={{ fontFamily: font.bold, fontSize: 14, letterSpacing: 3, color: "#ffffffcc" }}>GET READY</Txt>
          </View>
        )}
      </View>
      <View pointerEvents="box-none" style={{ position: "absolute", top: Math.max(insets.top + 6, 12), left: 12, right: 12, zIndex: 10 }}>
        <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <RoundButton name="x" label="Leave session" onPress={() => { session.pause(); onClose(); }} />
          <View pointerEvents="none" style={{ flex: 1, alignItems: "center", transform: [{ scale: scorePop }] }}>
            <Txt style={{ fontFamily: font.bold, fontSize: 46, lineHeight: 50, color: "#ffffff", textShadowColor: "#00000080", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 8, includeFontPadding: false }}>{formatNumber(state.score)}</Txt>
          </View>
          <RoundButton name={profile.settings.sound ? "volume-2" : "volume-x"} label={profile.settings.sound ? "Mute sound" : "Enable sound"} onPress={() => updateSettings({ sound: !profile.settings.sound })} />
          <RoundButton name={stage === "paused" ? "play" : "pause"} label={stage === "paused" ? "Resume session" : "Pause session"} onPress={session.togglePause} />
        </View>
        <View pointerEvents="none" style={{ marginTop: 10, marginHorizontal: 6, height: 28, justifyContent: "center" }}>
          <View style={{ height: 12, borderRadius: 6, backgroundColor: "#00000066", overflow: "hidden", borderWidth: 1, borderColor: "#ffffff26" }}>
            <View style={{ width: `${progressFill}%`, height: "100%", borderRadius: 6, backgroundColor: c.gold }} />
          </View>
          {Array.from({ length: markerCount }, (_, index) => {
            const lit = index < markersLit;
            const left = ((index + 1) / markerCount) * 100;
            return (
              <View
                key={`${mode}-${index}`}
                style={{
                  position: "absolute",
                  left: `${left}%`,
                  marginLeft: -14,
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: lit ? c.gold : "#2a1a6e",
                  borderWidth: 2,
                  borderColor: lit ? "#fff3b0" : "#ffffff40",
                }}
              >
                <Txt style={{ fontSize: 14, lineHeight: 17, includeFontPadding: false, color: lit ? "#7a4a00" : "#ffffff59" }}>{mode === "normal" ? "★" : "♛"}</Txt>
              </View>
            );
          })}
        </View>
        {(state.combo > 1 || mode === "challenge") && (
          <View pointerEvents="none" style={{ marginTop: 8, flexDirection: "row", justifyContent: "center", gap: 8 }}>
            {state.combo > 1 && (
              <View style={{ paddingHorizontal: 14, paddingVertical: 4, borderRadius: 14, backgroundColor: c.pink, borderBottomWidth: 3, borderBottomColor: "#b3216f" }}>
                <Txt style={{ fontFamily: font.bold, fontSize: 13, letterSpacing: 0.8 }}>{state.combo} COMBO</Txt>
              </View>
            )}
            {mode === "challenge" && (
              <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: "#00000066" }}>
                <Txt style={{ fontFamily: font.bold, fontSize: 13, letterSpacing: 0.8, color: c.accent }}>{speedMultiplier.toFixed(2)}× SPEED</Txt>
              </View>
            )}
          </View>
        )}
      </View>
      {stage !== "playing" && (
        <GameStageOverlay
          stage={stage}
          song={song}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          noteCount={chart.normalNoteCount ?? chart.notes.length}
          audioReady={session.audioReady}
          audioError={session.audioError}
          score={state.score}
          currentCombo={state.combo}
          resultScore={resultScore}
          resultMaxCombo={resultMaxCombo}
          resultPerfect={resultPerfect}
          accuracy={accuracy}
          stars={stars}
          crowns={crowns}
          outcome={state.outcome}
          mode={mode}
          newBest={newBest}
          storageError={Boolean(storageError)}
          onStart={session.start}
          onResume={session.resume}
          onRetry={onRetry}
          onClose={onClose}
        />
      )}
    </View>
  );
}

function RoundButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "#00000066", borderWidth: 1, borderColor: "#ffffff30", opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={name} size={18} color="#ffffff" />
    </Pressable>
  );
}

type GameStageOverlayProps = {
  stage: "ready" | "paused" | "finished";
  song: Song;
  difficulty: Difficulty;
  setDifficulty: (difficulty: Difficulty) => void;
  noteCount: number;
  audioReady: boolean;
  audioError: boolean;
  score: number;
  currentCombo: number;
  resultScore: number;
  resultMaxCombo: number;
  resultPerfect: number;
  accuracy: number;
  stars: number;
  crowns: number;
  outcome: GameState["outcome"];
  mode: "normal" | "challenge";
  newBest: boolean;
  storageError: boolean;
  onStart: () => void;
  onResume: () => void;
  onRetry: () => void;
  onClose: () => void;
};

function GameStageOverlay({
  stage, song, difficulty, setDifficulty, noteCount, audioReady, audioError,
  score, currentCombo, resultScore, resultMaxCombo, resultPerfect, accuracy,
  stars, crowns, outcome, mode, newBest, storageError, onStart, onResume, onRetry, onClose,
}: GameStageOverlayProps) {
  const isReady = stage === "ready";
  const isPaused = stage === "paused";
  const failed = outcome === "game_over";
  const challenge = mode === "challenge";
  const title = failed ? "GAME OVER" : outcome === "challenge_complete" ? "ALL CROWNS!" : "CLEARED!";
  return (
    <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "#0a0530d9", justifyContent: "center", alignItems: "center", paddingHorizontal: 20, paddingVertical: 24, zIndex: 20 }}>
      <View style={{ width: "100%", maxWidth: 380, borderRadius: 32, overflow: "hidden", borderBottomWidth: 6, borderBottomColor: "#00000066", borderWidth: 1, borderColor: "#ffffff26" }}>
        <Gradient colors={gradients.card} />
        <View style={{ alignItems: "center", padding: 22 }}>
          {isReady ? (
            <>
              <View style={{ width: 116, height: 116, borderRadius: 30, overflow: "hidden", borderWidth: 3, borderColor: "#ffffff", backgroundColor: song.color }}>
                <Image source={art[song.artwork]} style={{ width: "100%", height: "100%" }} />
              </View>
              <Txt numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 26, textAlign: "center", marginTop: 14 }}>{song.title}</Txt>
              <Txt style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>{song.genre} · {song.bpm} BPM · {noteCount} tiles</Txt>
              <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                {(["Easy", "Normal", "Hard"] as Difficulty[]).map((item) => <Chip key={item} selected={difficulty === item} onPress={() => setDifficulty(item)}>{item}</Chip>)}
              </View>
              <Txt style={{ color: c.muted, fontSize: 11, marginTop: 14, letterSpacing: 1.2, fontFamily: font.bold }}>TAP · HOLD · SLIDE · DOUBLE</Txt>
              <Button disabled={!audioReady} onPress={onStart} icon="play" style={{ width: "100%", marginTop: 16 }}>{audioReady ? "PLAY" : "Loading piano…"}</Button>
              {audioError && <Txt style={{ color: "#ffc3ca", fontSize: 11, textAlign: "center", marginTop: 9 }}>Audio unavailable. You can play silently.</Txt>}
              <Pressable accessibilityRole="button" onPress={onClose} style={{ padding: 12 }}><Txt style={{ color: c.muted, fontSize: 12, fontFamily: font.bold }}>Back to songs</Txt></Pressable>
            </>
          ) : isPaused ? (
            <>
              <Txt style={{ fontFamily: font.bold, fontSize: 32 }}>PAUSED</Txt>
              <Txt style={{ color: c.muted, fontSize: 13, marginTop: 6 }}>{formatNumber(score)} points · {currentCombo} combo</Txt>
              <Button icon="play" onPress={onResume} style={{ width: "100%", marginTop: 22 }}>Resume</Button>
              <Button secondary icon="rotate-ccw" onPress={onRetry} style={{ width: "100%", marginTop: 10 }}>Restart</Button>
              <Pressable accessibilityRole="button" onPress={onClose} style={{ padding: 14 }}><Txt style={{ color: c.muted, fontSize: 12, fontFamily: font.bold }}>Leave song</Txt></Pressable>
            </>
          ) : (
            <>
              <Txt style={{ fontFamily: font.bold, fontSize: 30, letterSpacing: 1, color: failed ? c.danger : c.gold }}>{title}</Txt>
              <View style={{ marginTop: 10 }}>
                {challenge ? <StarRow count={crowns} total={5} size={34} gap={4} /> : <StarRow count={stars} size={52} gap={6} />}
              </View>
              <Txt style={{ color: "#ffffff", fontFamily: font.bold, fontSize: 48, lineHeight: 54, marginTop: 8 }}>{formatNumber(resultScore)}</Txt>
              {newBest ? (
                <View accessible accessibilityLabel="New personal best" style={{ marginTop: 6, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 14, backgroundColor: c.pink, borderBottomWidth: 3, borderBottomColor: "#b3216f" }}>
                  <Txt style={{ fontFamily: font.bold, fontSize: 12, letterSpacing: 1.5 }}>NEW BEST!</Txt>
                </View>
              ) : (
                <Txt style={{ color: c.muted, fontSize: 11, letterSpacing: 1.4, fontFamily: font.bold, marginTop: 4 }}>SCORE</Txt>
              )}
              <View style={{ flexDirection: "row", width: "100%", gap: 8, marginTop: 18 }}>
                {[[`${accuracy.toFixed(1)}%`, "ACCURACY"], [`${resultMaxCombo}`, "MAX COMBO"], [`${resultPerfect}`, "PERFECT"]].map(([value, label]) => (
                  <View key={label} style={{ flex: 1, alignItems: "center", gap: 3, paddingVertical: 10, borderRadius: 16, backgroundColor: "#00000040" }}>
                    <Txt style={{ fontFamily: font.bold, fontSize: 18 }}>{value}</Txt>
                    <Txt style={{ color: c.muted, fontSize: 9, letterSpacing: 0.8, fontFamily: font.bold }}>{label}</Txt>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: "row", gap: 16, marginTop: 14 }}>
                <Txt style={{ color: c.gold, fontFamily: font.bold, fontSize: 12 }}>★ {stars}/3</Txt>
                <Txt style={{ color: c.accent, fontFamily: font.bold, fontSize: 12 }}>♛ {crowns}/5</Txt>
              </View>
              <Txt style={{ color: storageError ? "#ffc3ca" : c.mint, fontSize: 10, marginTop: 6 }}>{storageError ? "Progress saved for this session only" : "Progress saved"}</Txt>
              <Button icon="rotate-ccw" onPress={onRetry} style={{ width: "100%", marginTop: 16 }}>Play again</Button>
              <Button secondary icon="grid" onPress={onClose} style={{ width: "100%", marginTop: 10 }}>Back to songs</Button>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
