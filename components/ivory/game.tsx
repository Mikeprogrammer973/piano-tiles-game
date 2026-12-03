import React, { useCallback, useEffect, useRef, useState } from "react";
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
import type { Difficulty, GameState, Song } from "@/lib/game/types";
import {
  getChallengeAccuracy,
  getCrowns,
  getNormalAccuracy,
  getStars,
  getTileExitSeconds,
  TILE_TARGET_Y_RATIO,
  TILE_TRAVEL_VIEWPORTS,
} from "@/lib/game/engine";
import { useGameSession } from "@/hooks/use-game-session";
import { useProfile } from "@/lib/storage/profile-context";
import {
  art,
  font,
  formatNumber,
} from "@/lib/ui/theme";
import { Brand, Button, Chip, Eyebrow, IconButton, Txt } from "./primitives";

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
  const { chart, state, stage, time, press, release, getTime, mode, speed: speedMultiplier } = session;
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
  const accuracy = mode === "challenge" ? getChallengeAccuracy(state) : getNormalAccuracy(state);
  const resultScore = mode === "challenge" ? state.challengeScore : state.normalSnapshot?.score ?? state.score;
  const resultMaxCombo = mode === "challenge" ? state.challengeMaxCombo : state.normalSnapshot?.maxCombo ?? state.maxCombo;
  const resultPerfect = mode === "challenge" ? state.challengePerfect : state.normalSnapshot?.perfect ?? state.perfect;
  // Records are written mid-round, so compare against the bests captured when the round began.
  const initialBest = useRef({
    normal: profile.best[`${song.id}:${difficulty}`] ?? 0,
    challenge: profile.best[`${song.id}:${difficulty}:challenge`] ?? 0,
  });
  const newBest = resultScore > 0 && resultScore > (mode === "challenge" ? initialBest.current.challenge : initialBest.current.normal);
  const stars = getStars(state);
  const crowns = getCrowns(state);
  const normalNoteCount = chart.normalNoteCount ?? chart.notes.length;
  const challengeNoteCount = chart.challengeNoteCount ?? Math.max(0, chart.notes.length - normalNoteCount);
  const phaseHits = mode === "normal" ? state.judged.size : state.challengeHits;
  const phaseTotal = mode === "normal" ? normalNoteCount : challengeNoteCount;
  const progressPercent = phaseTotal ? (phaseHits / phaseTotal) * 100 : 0;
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
  return (
    <View style={{ flex: 1, backgroundColor: "#27375f" }}>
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
        style={{ width: boardWidth, height: boardHeight, alignSelf: "stretch", backgroundColor: "#27375f", overflow: "hidden" }}
      >
        <Image
          source={art[song.artwork]}
          resizeMode="cover"
          pointerEvents="none"
          style={{ position: "absolute", width: "100%", height: "100%", opacity: 0.28 }}
        />
        {["#45a8e995", "#36b9dd91", "#6680df94", "#9165cb94"].map((color, lane) => (
          <View
            key={lane}
            pointerEvents="none"
            style={{ position: "absolute", left: `${lane * 25}%`, width: "25%", height: "100%", backgroundColor: color, borderRightWidth: lane < 3 ? 1 : 0, borderColor: "#ffffff72" }}
          />
        ))}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: targetY - 12, height: 24, backgroundColor: "#ffffff0d" }} />
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: 0, right: 0, top: targetY - 1, height: 2, backgroundColor: "#ffffff", shadowColor: "#d8f8ff", shadowOpacity: 1, shadowRadius: 12, elevation: 6, zIndex: 4 }}
        />
        {lastFlash && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: (lastFlash.lane * boardWidth) / 4 + boardWidth / 8 - 26,
              top: targetY - 10,
              width: 52,
              height: 20,
              borderRadius: 10,
              backgroundColor: lastFlash.judgment === "MISS" ? "#ff546f" : "#bdffff",
              shadowColor: lastFlash.judgment === "MISS" ? "#ff3159" : "#00efff",
              shadowOpacity: 1,
              shadowRadius: 14,
              opacity: impactOpacity,
              transform: [{ scale: impactScale }],
              zIndex: 5,
            }}
          />
        )}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          {visible.map((note) => {
            const activeHold = note.kind === "hold"
              ? state.active.find((active) => active.id === note.id && active.kind === "hold")
              : undefined;
            const holdProgress = note.kind === "hold" && activeHold
              ? Math.max(0, Math.min(1, (time - note.time) / Math.max(0.001, note.endTime - note.time)))
              : 0;
            return (
              <View
                key={note.id}
                style={{
                  position: "absolute",
                  left: (note.lane * boardWidth) / 4,
                  width: boardWidth / 4,
                  top: targetY - tileHeight / 2,
                  transform: [{ translateY: -(note.time - time) * fallSpeed }],
                  height: note.kind === "hold" ? tileHeight + (note.endTime - note.time) * fallSpeed : tileHeight,
                  borderRadius: 0,
                  backgroundColor: note.kind === "hold" ? "#050d1b" : note.kind === "slide" ? "#17152a" : "#05070d",
                  borderWidth: note.kind === "tap" ? 0 : 1,
                  borderBottomWidth: 3,
                  borderColor: note.kind === "hold" ? "#17cde2" : note.kind === "slide" ? "#baa2ff" : "#000000",
                  shadowColor: note.kind === "slide" ? "#a77bff" : "#03091a",
                  shadowOpacity: note.kind === "tap" ? 0.28 : 0.68,
                  shadowRadius: note.kind === "tap" ? 4 : 10,
                  elevation: 5,
                }}
              >
                {note.kind === "slide" && <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: "#ffffff54" }} />}
                {note.kind === "hold" && activeHold && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: `${holdProgress * 100}%`,
                      backgroundColor: "#02D8F2",
                      borderTopWidth: 2,
                      borderTopLeftRadius: Math.max(4, Math.min(42, boardWidth / 8 - 2)),
                      borderTopRightRadius: Math.max(4, Math.min(42, boardWidth / 8 - 2)),
                      borderColor: "#a3ffff",
                      shadowColor: "#00efff",
                      shadowOpacity: 0.85,
                      shadowRadius: 12,
                      elevation: 8,
                    }}
                  />
                )}
              </View>
            );
          })}
          {visible.flatMap((note) => note.kind === "slide" ? note.path.map((point, index) => (
            <View key={`slide-${note.id}-${index}`} style={{ position: "absolute", left: (point.lane * boardWidth) / 4 + boardWidth / 8 - 6, top: targetY - 6, transform: [{ translateY: -(point.time - time) * fallSpeed }], width: 12, height: 12, borderRadius: 6, backgroundColor: "#f8f3ff", borderWidth: 2, borderColor: "#161222", zIndex: 3 }} />
          )) : [])}
        </View>
        {lastFlash && state.lastJudgment && (
          <View pointerEvents="none" style={{ position: "absolute", top: targetY - 78, left: (lastFlash.lane * boardWidth) / 4, width: boardWidth / 4, alignItems: "center", zIndex: 6 }}>
            <View style={{ alignItems: "center", maxWidth: "100%" }}>
              <Txt style={{ fontFamily: font.bold, letterSpacing: 1.8, fontSize: 18, textAlign: "center", color: state.lastJudgment === "MISS" ? "#ff8793" : state.lastJudgment === "PERFECT" ? "#fff7cb" : "#8ffff0", textShadowColor: state.lastJudgment === "MISS" ? "#f52254" : "#08dcff", textShadowRadius: 15, includeFontPadding: false }}>
                {state.lastJudgment === "GOOD" ? "COOL!" : state.lastJudgment}
              </Txt>
              {lastFlash.offset !== null && Math.abs(lastFlash.offset) > 0.015 && <Txt style={{ color: "#ffffffec", fontSize: 9, textAlign: "center", marginTop: 4, fontFamily: font.bold, letterSpacing: 1.4 }}>{lastFlash.offset < 0 ? "EARLY" : "LATE"} · {Math.round(Math.abs(lastFlash.offset) * 1000)} ms</Txt>}
              {lastFlash.holdProgress !== null && <Txt style={{ color: "#a5ffff", fontSize: 9, textAlign: "center", marginTop: 4, fontFamily: font.bold, letterSpacing: 1.4 }}>{lastFlash.holdProgress >= 0.98 ? "FULL HOLD" : "PARTIAL HOLD"} · {Math.round(lastFlash.holdProgress * 100)}%</Txt>}
            </View>
          </View>
        )}
        {stage === "playing" && time < 2 && (
          <View pointerEvents="none" style={{ position: "absolute", top: "35%", alignSelf: "center", alignItems: "center" }}>
            <Txt style={{ fontFamily: font.display, fontSize: 75, color: "#ffffff", textShadowColor: "#1b3473", textShadowRadius: 14 }}>{Math.ceil(2 - time)}</Txt>
            <Eyebrow color="#ffffff">GET READY</Eyebrow>
          </View>
        )}
      </View>
      <View pointerEvents="box-none" style={{ position: "absolute", top: Math.max(insets.top + 2, 8), left: 10, right: 10, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 5 }}>
        <IconButton name="x" onPress={() => { session.pause(); onClose(); }} label="Leave session" color="#ffffff" />
        <View style={{ flex: 1, paddingHorizontal: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt style={{ color: "#ffffff", fontFamily: font.bold, fontSize: 9, letterSpacing: 1.5 }}>{mode.toUpperCase()}</Txt>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {Array.from({ length: mode === "normal" ? 3 : 5 }, (_, index) => (
                <Txt key={`${mode}-${index}`} style={{ color: ((mode === "normal" && index < stars) || (mode === "challenge" && index < crowns)) ? "#fff2a6" : "#ffffffd0", fontSize: mode === "normal" ? 18 : 16, lineHeight: 20, textShadowColor: "#465384", textShadowRadius: 5 }}>
                  {mode === "normal" ? "☆" : "♛"}
                </Txt>
              ))}
            </View>
            <Txt style={{ color: "#ffffff", fontFamily: font.bold, fontSize: 9 }}>{mode === "normal" ? `${Math.round(progressPercent)}%` : `${crowns}/5`}</Txt>
          </View>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: "#ffffff60", marginTop: 5, overflow: "hidden" }}>
            <View style={{ width: `${Math.min(100, progressPercent)}%`, height: 3, backgroundColor: "#fff2a6" }} />
          </View>
        </View>
        <IconButton name={profile.settings.sound ? "volume-2" : "volume-x"} onPress={() => updateSettings({ sound: !profile.settings.sound })} label={profile.settings.sound ? "Mute sound" : "Enable sound"} color="#ffffff" size={17} />
        <IconButton name={stage === "paused" ? "play" : "pause"} onPress={session.togglePause} label={stage === "paused" ? "Resume session" : "Pause session"} color="#ffffff" size={17} />
      </View>
      <View pointerEvents="none" style={{ position: "absolute", top: Math.max(insets.top + 25, boardHeight * 0.095), left: 0, right: 0, alignItems: "center", zIndex: 5 }}>
        <Txt style={{ fontFamily: font.bold, fontSize: 47, lineHeight: 51, color: "#ffffff", textShadowColor: "#34578c", textShadowRadius: 12, includeFontPadding: false }}>{formatNumber(state.score)}</Txt>
        {state.combo > 1 && <Txt style={{ color: "#fff7cf", fontFamily: font.bold, fontSize: 12, letterSpacing: 1.2, textShadowColor: "#384d7a", textShadowRadius: 8 }}>{state.combo} COMBO</Txt>}
      </View>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(insets.bottom + 14, 20), alignItems: "center", zIndex: 5 }}>
        <Txt style={{ color: "#ffffffd8", fontFamily: font.bold, fontSize: 9, letterSpacing: 1.3, textShadowColor: "#263b70", textShadowRadius: 6 }}>{phaseHits} / {phaseTotal}  ·  {speedMultiplier.toFixed(2)}×</Txt>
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
  stars, crowns, outcome, newBest, storageError, onStart, onResume, onRetry, onClose,
}: GameStageOverlayProps) {
  const isReady = stage === "ready";
  const isPaused = stage === "paused";
  const title = outcome === "game_over" ? "GAME OVER" : outcome === "challenge_complete" ? "CHALLENGE COMPLETE" : "NORMAL CLEAR";
  return (
    <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: isReady ? "#06112da6" : "#050a19d9", justifyContent: "center", alignItems: "center", paddingHorizontal: 22, paddingTop: 26, paddingBottom: 24, zIndex: 20 }}>
      <View style={{ width: "100%", maxWidth: 360, alignItems: "center" }}>
        {isReady ? (
          <>
            <Brand small />
            <Image source={art[song.artwork]} style={{ width: 64, height: 64, borderRadius: 12, marginTop: 12 }} />
            <View style={{ marginTop: 10 }}><Eyebrow color="#9eeeff">READY TO PLAY</Eyebrow></View>
            <Txt style={{ fontFamily: font.display, fontSize: 30, textAlign: "center", marginTop: 3 }}>{song.title}</Txt>
            <Txt style={{ color: "#ced7ec", fontSize: 11, marginTop: 4 }}>{song.bpm} BPM · {noteCount} NOTES</Txt>
            <View style={{ flexDirection: "row", gap: 7, marginTop: 13 }}>
              {(["Easy", "Normal", "Hard"] as Difficulty[]).map((item) => <Chip key={item} selected={difficulty === item} onPress={() => setDifficulty(item)}>{item}</Chip>)}
            </View>
            <Txt style={{ color: "#c2cce2", fontSize: 11, marginTop: 14 }}>TAP  ·  HOLD  ·  SLIDE  ·  DOUBLE</Txt>
            <Button disabled={!audioReady} onPress={onStart} icon="play" style={{ width: "100%", marginTop: 14 }}>{audioReady ? "Start game" : "Preparing piano…"}</Button>
            {audioError && <Txt style={{ color: "#ffc3ca", fontSize: 10, textAlign: "center", marginTop: 9 }}>Audio unavailable. You can play silently.</Txt>}
            <Pressable accessibilityRole="button" onPress={onClose} style={{ padding: 12 }}><Txt style={{ color: "#c2cce2", fontSize: 11 }}>Back to songs</Txt></Pressable>
          </>
        ) : isPaused ? (
          <>
            <Eyebrow color="#9eeeff">ROUND PAUSED</Eyebrow>
            <Txt style={{ fontFamily: font.display, fontSize: 42, marginTop: 9 }}>Take a breath.</Txt>
            <Txt style={{ color: "#d2d9e9", fontSize: 12, marginTop: 7 }}>{formatNumber(score)} POINTS  ·  {currentCombo} COMBO</Txt>
            <Button icon="play" onPress={onResume} style={{ width: "100%", marginTop: 24 }}>Resume</Button>
            <Button secondary icon="rotate-ccw" onPress={onRetry} style={{ width: "100%", marginTop: 10 }}>Start again</Button>
            <Pressable accessibilityRole="button" onPress={onClose} style={{ padding: 13 }}><Txt style={{ color: "#c2cce2", fontSize: 11 }}>Leave session</Txt></Pressable>
          </>
        ) : (
          <>
            <Eyebrow color={outcome === "game_over" ? "#ff8793" : "#fff2a6"}>{title}</Eyebrow>
            <Txt style={{ fontFamily: font.display, fontSize: 34, textAlign: "center", marginTop: 7 }}>{outcome === "game_over" ? "Run ended" : outcome === "challenge_complete" ? "Five crowns." : "Normal cleared."}</Txt>
            <Txt style={{ color: "#ffffff", fontFamily: font.bold, fontSize: 38, marginTop: 7 }}>{formatNumber(resultScore)}</Txt>
            <Eyebrow color="#c2cce2">FINAL SCORE</Eyebrow>
            {newBest && <Txt accessibilityLabel="New personal best" style={{ color: "#fff2a6", fontFamily: font.bold, fontSize: 12, letterSpacing: 2, marginTop: 8, textShadowColor: "#c9a63a", textShadowRadius: 10 }}>★ NEW BEST ★</Txt>}
            <View style={{ flexDirection: "row", width: "100%", justifyContent: "space-around", marginTop: 18, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#ffffff30" }}>
              {[[`${accuracy.toFixed(1)}%`, "ACCURACY"], [`${resultMaxCombo}×`, "BEST COMBO"], [`${resultPerfect}`, "PERFECT"]].map(([value, label]) => (
                <View key={label} style={{ alignItems: "center", gap: 5 }}><Txt style={{ fontFamily: font.bold, fontSize: 18 }}>{value}</Txt><Txt style={{ color: "#c2cce2", fontSize: 8, letterSpacing: 0.6 }}>{label}</Txt></View>
              ))}
            </View>
            <View style={{ width: "100%", flexDirection: "row", justifyContent: "space-around", paddingVertical: 13 }}>
              <Txt style={{ color: "#fff2a6", fontFamily: font.bold, fontSize: 11 }}>NORMAL · {"★".repeat(stars)}{"☆".repeat(3 - stars)}</Txt>
              <Txt style={{ color: "#9eeeff", fontFamily: font.bold, fontSize: 11 }}>CHALLENGE · {crowns}/5 ♛</Txt>
            </View>
            <Txt style={{ color: storageError ? "#ffc3ca" : "#b9e9d2", fontSize: 10, marginBottom: 3 }}>{storageError ? "Progress saved for this session only" : "Progress saved on your device"}</Txt>
            <Button icon="rotate-ccw" onPress={onRetry} style={{ width: "100%", marginTop: 14 }}>Play again</Button>
            <Button secondary icon="grid" onPress={onClose} style={{ width: "100%", marginTop: 9 }}>Back to songs</Button>
          </>
        )}
      </View>
    </View>
  );
}
