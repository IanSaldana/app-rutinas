import { estimateCalories } from './calories';
import { sessionTotals } from './player/machine';
import type { PlayerState } from './player/machine';
import type { Exercise, RoutineWithItems, Session } from './types';

export type RoutineSnapshot = {
  version: 1;
  routine: Omit<RoutineWithItems, 'items'>;
  items: Array<{
    id: string;
    routineId: string;
    exerciseId: string;
    position: number;
    workSecOverride: number | null;
    restSecOverride: number | null;
    note: string | null;
    exercise: Exercise;
  }>;
};

export function createRoutineSnapshot(
  routine: RoutineWithItems,
  exercises: ReadonlyMap<string, Exercise>,
): string {
  const items = routine.items.map((item) => {
    const exercise = exercises.get(item.exerciseId);
    if (!exercise) throw new Error(`No se encontró el ejercicio ${item.exerciseId} para el historial.`);
    return { ...item, exercise };
  });
  const { items: _items, ...routineData } = routine;
  const snapshot: RoutineSnapshot = { version: 1, routine: routineData, items };
  return JSON.stringify(snapshot);
}

export function parseRoutineSnapshot(json: string): RoutineSnapshot | null {
  try {
    const value = JSON.parse(json) as Partial<RoutineSnapshot> | null;
    const routine = value?.routine as Partial<RoutineSnapshot['routine']> | null | undefined;
    if (
      !value ||
      value.version !== 1 ||
      !routine ||
      typeof routine.id !== 'string' ||
      typeof routine.name !== 'string' ||
      !Number.isFinite(routine.workSec) ||
      !Number.isInteger(routine.rounds) ||
      !Array.isArray(value.items) ||
      !value.items.every(
        (item) =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.exercise === 'object' &&
          item.exercise !== null &&
          typeof item.exercise.name === 'string' &&
          (item.workSecOverride === null || Number.isFinite(item.workSecOverride)),
      )
    ) {
      return null;
    }
    return value as RoutineSnapshot;
  } catch {
    return null;
  }
}

export function plannedExerciseCount(session: Session): number {
  const snapshot = parseRoutineSnapshot(session.routineSnapshotJson);
  if (!snapshot) return session.completedCount + session.skippedCount;
  return new Set(snapshot.items.map((item) => item.exercise.id)).size;
}

export function correctSession(
  session: Session,
  completed: number,
  incomplete: boolean,
): Pick<Session, 'completedCount' | 'skippedCount' | 'incomplete'> {
  const planned = plannedExerciseCount(session);
  const completedCount = Math.min(planned, Math.max(0, Math.round(completed)));
  return {
    completedCount,
    skippedCount: Math.min(session.skippedCount, planned - completedCount),
    incomplete,
  };
}

export function createSessionFromPlayer(
  state: PlayerState,
  routine: RoutineWithItems,
  exercises: ReadonlyMap<string, Exercise>,
  weightKg: number | null,
  id: string,
  routineSnapshotJson?: string,
): Session {
  if (state.startedAt === null || state.endedAt === null || state.status !== 'finished') {
    throw new Error('Solo se puede guardar una sesión finalizada.');
  }

  const totals = sessionTotals(state);
  const workSec = Math.round(totals.workMs / 1000);
  const restSec = Math.round(totals.restMs / 1000);
  const snapshotJson = routineSnapshotJson ?? createRoutineSnapshot(routine, exercises);
  const snapshot = parseRoutineSnapshot(snapshotJson);
  if (!snapshot) throw new Error('La copia de la rutina de esta sesión no es válida.');
  const snapshotExercises = new Map(
    snapshot.items.map((item) => [item.exerciseId, item.exercise]),
  );

  return {
    id,
    routineId: snapshot.routine.id,
    routineName: snapshot.routine.name,
    routineSnapshotJson: snapshotJson,
    startedAt: new Date(state.startedAt).toISOString(),
    endedAt: new Date(state.endedAt).toISOString(),
    totalSec: workSec + restSec,
    workSec,
    restSec,
    completedCount: totals.completedCount,
    skippedCount: totals.skippedCount,
    calories: estimateCalories(state, weightKg, snapshotExercises),
    rating: null,
    note: null,
    incomplete: state.endedEarly,
    weightKg,
  };
}
