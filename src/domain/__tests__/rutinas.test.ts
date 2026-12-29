import { describe, expect, it } from 'vitest';

import {
  buildRoutineExport,
  buildRoutineSummaries,
  buildWeeklySummary,
  cloneRoutineToEditor,
  computeRoutineDurationSec,
  createDefaultEditorRoutine,
  duplicateEditorRoutine,
  filterRoutineSummaries,
  getItemRestSec,
  getItemWorkSec,
  sortRoutineSummaries,
  stepValue,
  validateEditorRoutine,
} from '@/src/domain/rutinas';
import type { EditorItem, EditorRoutine } from '@/src/domain/rutinas';
import type { Exercise, Routine, RoutineWithItems, Session } from '@/src/domain/types';

const NOW = new Date(2026, 11, 29, 12, 0, 0);

function makeItem(exerciseId: string, workSecOverride: number | null = null, restSecOverride: number | null = null): EditorItem {
  return { key: exerciseId, exerciseId, workSecOverride, restSecOverride };
}

function makeRoutine(overrides: Partial<EditorRoutine> = {}): EditorRoutine {
  return {
    ...createDefaultEditorRoutine('r1'),
    name: 'Cuerpo completo',
    workSec: 60,
    restSec: 20,
    rounds: 2,
    restBetweenRoundsSec: 60,
    items: [makeItem('a'), makeItem('b'), makeItem('c')],
    ...overrides,
  };
}

function makeRoutineRow(overrides: Partial<Routine> = {}): Routine {
  return {
    ...makeRoutine(),
    imageUri: null,
    musicService: null,
    musicPlaylist: null,
    lastStartedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 's1',
    routineId: 'r1',
    routineName: 'Cuerpo completo',
    routineSnapshotJson: '{}',
    startedAt: '2026-12-28T10:00:00.000Z',
    endedAt: '2026-12-28T10:10:00.000Z',
    totalSec: 600,
    workSec: 480,
    restSec: 120,
    completedCount: 3,
    skippedCount: 0,
    calories: null,
    rating: 4,
    note: 'Bajar el descanso a 15 s',
    incomplete: false,
    weightKg: null,
    ...overrides,
  };
}

function makeExercise(id: string, name: string): Exercise {
  return {
    id,
    name,
    muscleGroup: 'Piernas',
    equipment: 'Sin equipo',
    difficulty: 'Fácil',
    met: 5,
    unilateral: false,
    instructions: '',
    illustrationKey: 'sentadilla',
    imageUri: null,
    isCustom: false,
    favorite: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('rutinas', () => {
  it('limita los steppers a los rangos permitidos', () => {
    expect(stepValue(5, -5, 5, 3600)).toBe(5);
    expect(stepValue(3600, 5, 5, 3600)).toBe(3600);
    expect(stepValue(60, 5, 5, 3600)).toBe(65);
    expect(stepValue(10, 1, 1, 10)).toBe(10);
  });

  it('calcula duración total con overrides y descanso entre vueltas', () => {
    const routine = makeRoutine({
      items: [makeItem('a', 90, 10), makeItem('b', null, 30), makeItem('c', 45, null)],
    });
    expect(getItemWorkSec(routine.items[1], routine.workSec)).toBe(60);
    expect(getItemRestSec(routine.items[2], routine.restSec)).toBe(20);
    expect(computeRoutineDurationSec(routine)).toBe(2 * (90 + 10 + 60 + 30 + 45) + 60);
  });

  it('devuelve 0 si no hay ejercicios', () => {
    expect(computeRoutineDurationSec(makeRoutine({ items: [] }))).toBe(0);
  });

  it('valida nombre, ejercicios y rangos de tiempos', () => {
    expect(validateEditorRoutine(makeRoutine())).toEqual([]);
    const errors = validateEditorRoutine(
      makeRoutine({
        name: '   ',
        items: [],
        workSec: 2,
        restSec: 601,
        rounds: 0,
        restBetweenRoundsSec: -1,
      }),
    );
    expect(errors).toHaveLength(6);
    expect(errors[0]).toContain('nombre');
    expect(errors[1]).toContain('ejercicio');
  });

  it('rechaza overrides fuera de rango', () => {
    const errors = validateEditorRoutine(
      makeRoutine({ items: [makeItem('a', 4, 601), makeItem('b', 3601, 0)] }),
    );
    expect(errors).toEqual([
      'El trabajo de un ejercicio debe estar entre 5 y 3600 s.',
      'El descanso de un ejercicio debe estar entre 0 y 600 s.',
      'El trabajo de un ejercicio debe estar entre 5 y 3600 s.',
    ]);
  });

  it('duplica una rutina conservando ejercicios repetidos con claves únicas', () => {
    const routine = makeRoutine({ items: [makeItem('a'), makeItem('a')] });
    const copy = duplicateEditorRoutine(routine, 'r2');
    expect(copy.name).toBe('Cuerpo completo (copia)');
    expect(copy.favorite).toBe(false);
    expect(copy.items).toHaveLength(2);
    expect(new Set(copy.items.map((item) => item.key)).size).toBe(2);
    expect(copy.items.map((item) => item.exerciseId)).toEqual(['a', 'a']);
  });

  it('ordena y filtra resúmenes sin tildes', () => {
    const withItems = (id: string, name: string, favorite: boolean, workSec: number): RoutineWithItems => ({
      ...makeRoutineRow(),
      id,
      name,
      favorite,
      workSec,
      items: [
        { id: `${id}-0-a`, routineId: id, exerciseId: 'a', position: 0, workSecOverride: null, restSecOverride: null, note: null },
      ],
    });
    const summaries = buildRoutineSummaries(
      [withItems('r1', 'Piernas rápido', false, 30), withItems('r2', 'Core sin equipo', true, 60)],
      [],
    );
    expect(sortRoutineSummaries(summaries, 'favorites')[0].routine.name).toBe('Core sin equipo');
    expect(sortRoutineSummaries(summaries, 'duration')[0].routine.name).toBe('Core sin equipo');
    expect(filterRoutineSummaries(summaries, 'GLOSEOS')).toEqual([]);
    expect(filterRoutineSummaries(summaries, 'rapido').map((s) => s.routine.id)).toEqual(['r1']);
  });

  it('calcula resumen semanal, minutos, racha y barras L-D', () => {
    const sessions = [
      makeSession({ id: 's1', startedAt: '2026-12-28T10:00:00.000Z', totalSec: 960, rating: 5, note: 'Nota reciente' }),
      makeSession({ id: 's2', startedAt: '2026-12-21T10:00:00.000Z', totalSec: 600 }),
    ];
    const summary = buildWeeklySummary(sessions, { weeklyGoal: 4 }, NOW);
    expect(summary.sessionsCount).toBe(1);
    expect(summary.weeklyGoal).toBe(4);
    expect(summary.minutes).toBe(16);
    expect(summary.streakWeeks).toBe(2);
    expect(summary.bars).toHaveLength(7);
    expect(summary.bars.map((bar) => bar.label)).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
    expect(summary.bars.filter((bar) => bar.active)).toHaveLength(1);
  });

  it('clona una rutina desde la base de datos preservando los overrides', () => {
    const routineWithItems: RoutineWithItems = {
      ...makeRoutineRow(),
      id: 'r1',
      items: [
        { id: 'r1-0-a', routineId: 'r1', exerciseId: 'a', position: 0, workSecOverride: 45, restSecOverride: 10, note: null },
      ],
    };
    const editor = cloneRoutineToEditor(routineWithItems);
    expect(editor.items[0]).toEqual({ key: 'r1-0-a', exerciseId: 'a', workSecOverride: 45, restSecOverride: 10 });
  });

  it('exporta JSON v1 con los ejercicios referenciados', () => {
    const routineWithItems: RoutineWithItems = {
      ...makeRoutineRow(),
      id: 'r1',
      items: [
        { id: 'r1-0-a', routineId: 'r1', exerciseId: 'a', position: 0, workSecOverride: 45, restSecOverride: null, note: null },
      ],
    };
    const exported = buildRoutineExport(routineWithItems, [makeExercise('a', 'Sentadilla'), makeExercise('b', 'Plancha')]);
    expect(exported.version).toBe(1);
    expect(exported.exercises.map((e) => e.name)).toEqual(['Sentadilla']);
    expect(exported.routines[0].items[0]).toEqual({
      exerciseId: 'a',
      workSecOverride: 45,
      restSecOverride: null,
      note: null,
    });
  });
});
