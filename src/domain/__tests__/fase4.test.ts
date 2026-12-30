import { describe, expect, it } from 'vitest';

import { estimateCalories } from '@/src/domain/calories';
import { buildCalendarDays, buildHistoryWeeks, localDateKey, sessionDateKey } from '@/src/domain/history';
import { pausedTimer } from '@/src/domain/player/timer';
import type { PlayerState } from '@/src/domain/player/machine';
import type { Segment } from '@/src/domain/player/timeline';
import { createRoutineSnapshot, createSessionFromPlayer, parseRoutineSnapshot } from '@/src/domain/sessions';
import type { Exercise, RoutineWithItems, Session } from '@/src/domain/types';

const exercise = {
  id: 'squat',
  name: 'Sentadilla',
  met: 6,
  unilateral: false,
} as Exercise;

function makePlayer(): PlayerState {
  const segments: Segment[] = [
    {
      kind: 'work',
      durationMs: 60_000,
      round: 1,
      itemIndex: 0,
      exerciseId: 'squat',
      unilateral: false,
      betweenRounds: false,
    },
    {
      kind: 'rest',
      durationMs: 30_000,
      round: 1,
      itemIndex: 1,
      exerciseId: 'squat',
      unilateral: false,
      betweenRounds: false,
    },
  ];
  return {
    status: 'finished',
    segments,
    index: 1,
    timer: pausedTimer(30_000),
    records: [
      { elapsedMs: 37_000, completed: false, skipped: true },
      { elapsedMs: 10_000, completed: false, skipped: false },
    ],
    startedAt: 1_000,
    endedAt: 10_054_000,
    endedEarly: true,
  };
}

function makeRoutine(): RoutineWithItems {
  return {
    id: 'routine-1',
    name: 'Fuerza',
    color: '#FFB627',
    imageUri: null,
    iconKey: 'sentadilla',
    category: 'Piernas',
    workSec: 60,
    restSec: 30,
    rounds: 1,
    restBetweenRoundsSec: 60,
    favorite: false,
    musicService: null,
    musicPlaylist: null,
    lastStartedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        routineId: 'routine-1',
        exerciseId: 'squat',
        position: 0,
        workSecOverride: null,
        restSecOverride: null,
        note: null,
      },
    ],
  };
}

function makeSession(startedAt: string, totalSec = 600): Session {
  return {
    id: startedAt,
    routineId: 'routine-1',
    routineName: 'Fuerza',
    routineSnapshotJson: '{}',
    startedAt,
    endedAt: startedAt,
    totalSec,
    workSec: totalSec,
    restSec: 0,
    completedCount: 1,
    skippedCount: 0,
    calories: null,
    rating: null,
    note: null,
    incomplete: false,
    weightKg: null,
  };
}

describe('estimateCalories', () => {
  it('aplica MET por trabajo, MET 1.5 por descanso y excluye las pausas', () => {
    const state: PlayerState = {
      ...makePlayer(),
      segments: [
        { ...makePlayer().segments[0], durationMs: 1_800_000 },
        { ...makePlayer().segments[1], durationMs: 3_600_000 },
      ],
      records: [
        { elapsedMs: 1_800_000, completed: true, skipped: false },
        { elapsedMs: 3_600_000, completed: false, skipped: false },
      ],
    };
    expect(estimateCalories(state, 70, new Map([['squat', { met: 6 }]]))).toBe(315);
  });

  it('no inventa calorías sin peso y exige MET válido', () => {
    const state = makePlayer();
    expect(estimateCalories(state, null, new Map())).toBeNull();
    expect(() => estimateCalories(state, 70, new Map())).toThrow('No hay un valor MET válido');
  });
});

describe('sesiones e historial', () => {
  it('conserva una copia de la rutina y registra una salida como incompleta', () => {
    const routine = makeRoutine();
    const exercises = new Map([['squat', exercise]]);
    const snapshot = createRoutineSnapshot(routine, exercises);
    routine.name = 'Editada';
    const changedExercise = { ...exercise, met: 99 };
    const session = createSessionFromPlayer(
      makePlayer(),
      makeRoutine(),
      new Map([['squat', changedExercise]]),
      70,
      'session-1',
      snapshot,
    );
    expect(JSON.parse(snapshot).routine.name).toBe('Fuerza');
    expect(parseRoutineSnapshot(session.routineSnapshotJson)?.items[0].exercise.name).toBe('Sentadilla');
    expect(session).toMatchObject({
      incomplete: true,
      workSec: 37,
      restSec: 10,
      weightKg: 70,
      calories: 5,
    });
  });

  it('construye el calendario por semanas de lunes y filtra días locales', () => {
    const month = new Date(2026, 11, 1);
    const days = buildCalendarDays(month);
    expect(days).toHaveLength(35);
    expect(days[0]).toBeNull();
    expect(days[1] && localDateKey(days[1])).toBe('2026-12-01');
    expect(sessionDateKey(makeSession('2026-12-29T15:00:00.000Z'))).toBe('2026-12-29');
  });

  it('calcula semanas recientes y racha incluyendo sesiones incompletas', () => {
    const now = new Date(2026, 11, 29, 12);
    const result = buildHistoryWeeks(
      [
        makeSession(new Date(2026, 11, 29, 10).toISOString(), 1200),
        makeSession(new Date(2026, 11, 21, 10).toISOString(), 600),
      ],
      now,
      3,
    );
    expect(result.weeks.map((week) => week.minutes)).toEqual([0, 10, 20]);
    expect(result.streakWeeks).toBe(2);
  });

  it('mantiene la racha de una semana con una sesión de menos de un minuto', () => {
    const now = new Date(2026, 11, 29, 12);
    const result = buildHistoryWeeks(
      [makeSession(new Date(2026, 11, 29, 10).toISOString(), 1)],
      now,
      2,
    );
    expect(result.weeks[1].minutes).toBe(0);
    expect(result.streakWeeks).toBe(1);
  });
});
