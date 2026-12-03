import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import {
  createChart,
  getAccuracy,
  getChallengeAccuracy,
  getChallengeSpeed,
  getCrowns,
  getRank,
  getStars,
  TILE_EXIT_SECONDS,
  getNormalAccuracy,
  initialGameState,
  LEAD_IN_SECONDS,
  pressLane,
  releaseLane,
  advanceGame,
} from "@/lib/game/engine";
import type { Song, Difficulty, GameState, PlayMode, Judgment, Note } from "@/lib/game/types";
import { TAP_EFFECT_SECONDS } from "@/lib/ui/board-fx";
import { createPiano } from "@/lib/audio/piano";
import type { Piano } from "@/lib/audio/types";
import { useProfile } from "@/lib/storage/profile-context";

export type SessionStage = "ready" | "playing" | "paused" | "finished";

const ACCOMPANIMENT_MAX_LATENESS_SECONDS = 0.25;

/** A landed touch, kept briefly so the board can animate it from the round clock. */
export interface TapMark {
  noteId: number;
  lane: number;
  /** Round-clock time of the touch. */
  at: number;
  kind: NonNullable<Note["kind"]>;
  judgment: Exclude<Judgment, "MISS">;
}

export function useGameSession(
  song: Song,
  difficulty: Difficulty,
  sessionId: string,
  tileExitForSpeed: (speedMultiplier: number) => number = () => TILE_EXIT_SECONDS,
) {
  const chart = useMemo(() => createChart(song, difficulty), [song, difficulty]);
  const { profile, finishRound } = useProfile();
  const settings = useRef(profile.settings);
  settings.current = profile.settings;
  const [stage, setStage] = useState<SessionStage>("ready");
  const stageRef = useRef<SessionStage>("ready");
  const [state, setState] = useState(initialGameState);
  const stateRef = useRef<GameState>(state);
  const mode: PlayMode = state.normalCleared ? "challenge" : "normal";
  const [time, setTime] = useState(0);
  const elapsed = useRef(0);
  const startedAt = useRef(0);
  const piano = useRef<Piano | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [flash, setFlash] = useState<{
    lane: number;
    at: number;
    judgment: Judgment;
    offset: number | null;
    holdProgress: number | null;
  } | null>(null);
  const [taps, setTaps] = useState<TapMark[]>([]);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Index of the next backing-track event; only moves forward with the round clock. */
  const accompanimentCursor = useRef(0);
  const normalSaved = useRef(false);
  const challengeSaved = useRef(false);

  const setSessionStage = useCallback((next: SessionStage) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  const exitSeconds = useCallback((current: GameState) => {
    const speed = current.normalCleared
      ? getChallengeSpeed(current.challengeHits, chart.notesPerCrown ?? chart.normalNoteCount ?? 1)
      : 1;
    return tileExitForSpeed(speed);
  }, [chart, tileExitForSpeed]);

  useEffect(() => {
    const instrument = createPiano();
    piano.current = instrument;
    let active = true;
    const midis = [...chart.notes.map((n) => n.midi), ...(chart.accompaniment ?? []).map((event) => event.midi)];
    instrument.prepare(midis).catch(() => {
      if (active) setAudioError(true);
    }).finally(() => {
      if (active) setAudioReady(true);
    });
    return () => {
      active = false;
      instrument.dispose();
      piano.current = null;
    };
  }, [chart]);

  useEffect(() => {
    if (!profile.settings.sound) piano.current?.stop();
  }, [profile.settings.sound]);

  const now = useCallback(
    () => stageRef.current === "playing"
      ? elapsed.current + (performance.now() - startedAt.current) / 1000
      : elapsed.current,
    [],
  );
  const start = useCallback(() => {
    piano.current?.unlock();
    startedAt.current = performance.now();
    setSessionStage("playing");
  }, [setSessionStage]);
  const pause = useCallback(() => {
    if (stageRef.current !== "playing") return;
    elapsed.current = now();
    piano.current?.stop();
    setSessionStage("paused");
  }, [now, setSessionStage]);
  const resume = useCallback(() => {
    if (stageRef.current !== "paused") return;
    piano.current?.unlock();
    startedAt.current = performance.now();
    setSessionStage("playing");
  }, [setSessionStage]);
  const togglePause = useCallback(() => {
    if (stageRef.current === "playing") pause();
    else if (stageRef.current === "paused") resume();
  }, [pause, resume]);

  const emitFeedback = useCallback((lane: number, next: GameState) => {
    if (next.lastJudgment) {
      setFlash({ lane, at: now(), judgment: next.lastJudgment, offset: next.lastOffset, holdProgress: next.lastHoldProgress });
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(null), 450);
    }
    if (settings.current.haptics && Platform.OS !== "web") {
      if (next.lastJudgment === "MISS") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      } else {
        void Haptics.impactAsync(next.lastJudgment === "PERFECT"
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      }
    }
  }, [now]);

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);

  const press = useCallback((lane: number, touchedNoteId?: number, strictTileTouch = false, pointerId?: number) => {
    const currentTime = now();
    if (stageRef.current !== "playing" || (touchedNoteId === undefined && currentTime < LEAD_IN_SECONDS - 0.05)) return undefined;
    const result = pressLane(stateRef.current, chart, lane, currentTime, touchedNoteId, strictTileTouch, exitSeconds(stateRef.current), pointerId);
    stateRef.current = result.state;
    setState(result.state);
    emitFeedback(lane, result.state);
    const landed = result.note;
    const judgment = result.state.lastJudgment;
    if (landed && judgment && judgment !== "MISS") {
      const mark: TapMark = { noteId: landed.id, lane, at: currentTime, kind: landed.kind ?? "tap", judgment };
      setTaps((previous) => [...previous.filter((item) => currentTime - item.at < TAP_EFFECT_SECONDS), mark]);
    }
    if (landed && settings.current.sound)
      piano.current?.play(landed.midi, settings.current.volume);
    return landed;
  }, [chart, emitFeedback, exitSeconds, now]);

  const release = useCallback((lane: number, pointerId?: number) => {
    if (stageRef.current !== "playing") return;
    const next = releaseLane(stateRef.current, chart, lane, now(), exitSeconds(stateRef.current), pointerId);
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
    emitFeedback(lane, next);
  }, [chart, emitFeedback, exitSeconds, now]);

  const playAccompaniment = useCallback((currentTime: number) => {
    const events = chart.accompaniment;
    if (!events) return;
    let index = accompanimentCursor.current;
    while (index < events.length && events[index].time <= currentTime) {
      const event = events[index];
      // Skip events that are already stale (frame stall or resume) instead of bursting them out.
      if (settings.current.sound && currentTime - event.time < ACCOMPANIMENT_MAX_LATENESS_SECONDS) {
        piano.current?.play(event.midi, settings.current.volume * event.volume);
      }
      index += 1;
    }
    accompanimentCursor.current = index;
  }, [chart]);

  useEffect(() => {
    if (stage !== "playing") return;
    let frame = 0;
    const tick = () => {
      const currentTime = now();
      const next = advanceGame(stateRef.current, chart, currentTime, exitSeconds(stateRef.current));
      if (next !== stateRef.current) {
        const previous = stateRef.current;
        stateRef.current = next;
        setState(next);
        if (next.lastJudgment !== previous.lastJudgment && next.lastLane !== null) emitFeedback(next.lastLane, next);
      }
      playAccompaniment(currentTime);
      setTime(currentTime);
      if (next.finished) {
        elapsed.current = currentTime;
        piano.current?.stop();
        setSessionStage("finished");
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage, chart, now, setSessionStage, emitFeedback, exitSeconds, playAccompaniment]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (status) => {
      if (status !== "active") pause();
    });
    return () => subscription.remove();
  }, [pause]);

  useEffect(() => {
    if (!state.normalCleared || !state.normalSnapshot || normalSaved.current) return;
    normalSaved.current = true;
    const normal = state.normalSnapshot;
    finishRound({
      id: `${sessionId}:normal`,
      songId: song.id,
      title: song.title,
      score: normal.score,
      maxCombo: normal.maxCombo,
      hits: normal.hits,
      perfect: normal.perfect,
      good: normal.good,
      accuracy: getNormalAccuracy(state),
      rank: getRank(state),
      difficulty,
      mode: "normal",
      outcome: "clear",
      stars: getStars(state),
      crowns: 0,
      date: new Date().toISOString(),
    });
  }, [state, sessionId, song, difficulty, finishRound]);

  useEffect(() => {
    if (stage !== "finished" || challengeSaved.current) return;
    challengeSaved.current = true;
    const challengeFinished = state.normalCleared;
    const resultState = challengeFinished
      ? {
          ...state,
          hits: state.challengeHits,
          perfect: state.challengePerfect,
          good: state.challengeGood,
          misses: state.outcome === "game_over" ? 1 : 0,
        }
      : state;
    finishRound({
      id: challengeFinished ? `${sessionId}:challenge` : `${sessionId}:normal-miss`,
      songId: song.id,
      title: song.title,
      score: challengeFinished ? state.challengeScore : state.score,
      maxCombo: challengeFinished ? state.challengeMaxCombo : state.maxCombo,
      hits: challengeFinished ? state.challengeHits : state.hits,
      perfect: challengeFinished ? state.challengePerfect : state.perfect,
      good: challengeFinished ? state.challengeGood : state.good,
      accuracy: challengeFinished ? getChallengeAccuracy(state) : getAccuracy(state),
      rank: getRank(resultState),
      difficulty,
      mode: challengeFinished ? "challenge" : "normal",
      outcome: state.outcome ?? "game_over",
      stars: challengeFinished ? 0 : getStars(state),
      crowns: getCrowns(state),
      date: new Date().toISOString(),
    });
  }, [stage, state, sessionId, song, difficulty, finishRound]);

  return {
    chart,
    state,
    stage,
    time,
    getTime: now,
    audioReady,
    audioError,
    flash,
    taps,
    mode,
    speed: state.normalCleared ? getChallengeSpeed(state.challengeHits, chart.notesPerCrown ?? chart.normalNoteCount ?? 1) : 1,
    press,
    release,
    start,
    pause,
    resume,
    togglePause,
  };
}
