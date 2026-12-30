import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  clearCheckpoint,
  getCheckpoint,
  getProfile,
  getRoutineWithItems,
  insertSession,
  listExercises,
  upsertCheckpoint,
} from '@/src/data/db/repositories';
import { DEFAULT_ALERTS } from '@/src/domain/defaults';
import type { Cue } from '@/src/domain/player/alerts';
import {
  checkpointRoutineSnapshot,
  createCheckpoint,
  restorePlayer,
} from '@/src/domain/player/checkpoint';
import { planFeedback } from '@/src/domain/player/feedback';
import { createPlayer, step } from '@/src/domain/player/machine';
import type { PlayerEvent, PlayerState } from '@/src/domain/player/machine';
import { planNotifications } from '@/src/domain/player/notifications';
import { buildTimeline } from '@/src/domain/player/timeline';
import { getPlayerView } from '@/src/domain/player/view';
import type { Exercise } from '@/src/domain/types';
import type { RoutineWithItems, Session } from '@/src/domain/types';
import { createRoutineSnapshot, createSessionFromPlayer } from '@/src/domain/sessions';
import { emitFeedback, prepareFeedback, stopSpeech } from '@/src/services/feedback';
import {
  cancelPhaseNotifications,
  schedulePhaseNotifications,
} from '@/src/services/notifications';
import { motion } from '@/src/theme/tokens';

export function usePlayerSession(routineId: string | undefined, resume: boolean) {
  const db = useSQLiteContext();
  const [state, setState] = useState<PlayerState | null>(null);
  const [exercises, setExercises] = useState<ReadonlyMap<string, Exercise>>(new Map());
  const [failed, setFailed] = useState(false);
  const stateRef = useRef<PlayerState | null>(null);
  const sessionId = useRef('');
  const savedKey = useRef('');
  const visibleKey = useRef('');
  const writes = useRef<Promise<void>>(Promise.resolve());
  const alerts = useRef(DEFAULT_ALERTS);
  const names = useRef<ReadonlyMap<string, string>>(new Map());
  const routineRef = useRef<RoutineWithItems | null>(null);
  const exercisesRef = useRef<ReadonlyMap<string, Exercise>>(new Map());
  const routineSnapshotRef = useRef<string | null>(null);
  const weightKgRef = useRef<number | null>(null);
  const savedSessionRef = useRef<Session | null>(null);
  const savingSessionRef = useRef<Promise<Session> | null>(null);

  const nameOf = useCallback(
    (exerciseId: string) => names.current.get(exerciseId) ?? 'Ejercicio',
    [],
  );

  const announce = useCallback(
    (next: PlayerState, cues: Cue[]) => {
      if (cues.length === 0 || AppState.currentState === 'background') return;
      const { kind, exerciseId } = next.segments[next.index];
      emitFeedback(planFeedback(cues, alerts.current, kind, nameOf(exerciseId)));
    },
    [nameOf],
  );

  const commit = useCallback(
    (next: PlayerState, forceSave = false) => {
      stateRef.current = next;
      const view = getPlayerView(next);
      const visible = [
        next.status,
        next.index,
        next.timer.durationMs,
        next.timer.endsAt,
        view.seconds,
        view.sideSwitch,
        view.phase,
        view.label,
      ].join('|');
      if (visible !== visibleKey.current) {
        visibleKey.current = visible;
        setState(next);
      }
      const key = `${next.status}:${next.index}:${next.timer.durationMs}`;
      if (!routineId || (!forceSave && key === savedKey.current)) return;
      savedKey.current = key;
      const checkpoint = createCheckpoint(
        next,
        { routineId, sessionId: sessionId.current },
        Date.now(),
        weightKgRef.current,
        routineSnapshotRef.current ?? undefined,
      );
      writes.current = writes.current
        .then(() =>
          checkpoint ? upsertCheckpoint(db, checkpoint) : clearCheckpoint(db, routineId),
        )
        .catch((error: unknown) => console.warn('No se pudo guardar el progreso', error));
    },
    [db, routineId],
  );

  const dispatch = useCallback(
    (type: PlayerEvent['type'], forceSave = false) => {
      if (!stateRef.current) return;
      const result = step(stateRef.current, { type, now: Date.now() });
      commit(result.state, forceSave);
      if (type === 'pause' || type === 'exit') stopSpeech();
      else announce(result.state, result.cues);
    },
    [commit, announce],
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!routineId) throw new Error('Falta la rutina.');
      const [routine, catalogue, checkpoint, profile] = await Promise.all([
        getRoutineWithItems(db, routineId),
        listExercises(db),
        getCheckpoint(db, routineId),
        getProfile(db),
        prepareFeedback(),
      ]);
      if (!active) return;
      alerts.current = profile.alerts;
      names.current = new Map(catalogue.map((exercise) => [exercise.id, exercise.name]));
      const exerciseMap = new Map(catalogue.map((exercise) => [exercise.id, exercise]));
      routineRef.current = routine;
      exercisesRef.current = exerciseMap;
      weightKgRef.current = profile.weightKg;
      routineSnapshotRef.current =
        (checkpoint ? checkpointRoutineSnapshot(checkpoint) : undefined) ??
        (routine ? createRoutineSnapshot(routine, exerciseMap) : null);
      setExercises(new Map(catalogue.map((exercise) => [exercise.id, exercise])));
      const restored = resume && checkpoint ? restorePlayer(checkpoint) : null;
      if (restored && checkpoint) {
        sessionId.current = checkpoint.sessionId;
        if (checkpoint.weightKg !== undefined) weightKgRef.current = checkpoint.weightKg;
        routineSnapshotRef.current =
          checkpointRoutineSnapshot(checkpoint) ?? routineSnapshotRef.current;
        commit(restored);
        return;
      }
      if (!routine) throw new Error('No se encontró la rutina.');
      sessionId.current = `sesion-${Date.now()}`;
      const player = createPlayer(buildTimeline(routine, catalogue));
      const started = step(player, { type: 'start', now: Date.now() });
      commit(started.state);
      announce(started.state, started.cues);
    };
    load().catch((error: unknown) => {
      console.warn('No se pudo iniciar la rutina', error);
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [db, routineId, resume, commit, announce]);

  const running = state?.status === 'running';

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => dispatch('tick'), motion.tick);
    return () => clearInterval(interval);
  }, [running, dispatch]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      dispatch('tick', status !== 'active');
      if (status === 'active') void cancelPhaseNotifications();
      if (status === 'background' && stateRef.current) {
        stopSpeech();
        void schedulePhaseNotifications(
          planNotifications(stateRef.current, Date.now(), alerts.current, nameOf),
          alerts.current.sounds,
        );
      }
    });
    return () => subscription.remove();
  }, [dispatch, nameOf]);

  useEffect(
    () => () => {
      stopSpeech();
      void cancelPhaseNotifications();
    },
    [],
  );

  const flush = useCallback(() => writes.current, []);

  const saveSession = useCallback((): Promise<Session> => {
    if (savedSessionRef.current) return Promise.resolve(savedSessionRef.current);
    if (savingSessionRef.current) return savingSessionRef.current;
    const current = stateRef.current;
    const routine = routineRef.current;
    if (!current || !routine) return Promise.reject(new Error('La sesión todavía no está lista.'));
    let session: Session;
    try {
      session = createSessionFromPlayer(
        current,
        routine,
        exercisesRef.current,
        weightKgRef.current,
        sessionId.current,
        routineSnapshotRef.current ?? undefined,
      );
    } catch (error) {
      return Promise.reject(error);
    }
    const saving = insertSession(db, session)
      .then(() => {
        savedSessionRef.current = session;
        return session;
      })
      .catch((error: unknown) => {
        savingSessionRef.current = null;
        throw error;
      });
    savingSessionRef.current = saving;
    return saving;
  }, [db]);

  return { state, stateRef, exercises, failed, dispatch, flush, saveSession };
}
