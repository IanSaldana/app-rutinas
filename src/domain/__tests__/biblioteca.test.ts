import { describe, expect, it } from 'vitest';

import { DEFAULT_LIBRARY_FILTERS, filterExercises, normalizeText } from '@/src/domain/biblioteca';
import type { Exercise } from '@/src/domain/types';

function makeExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: 'ej-1',
    name: 'Sentadilla',
    muscleGroup: 'Piernas',
    equipment: 'Sin equipo',
    difficulty: 'Media',
    met: 5,
    unilateral: false,
    instructions: '',
    illustrationKey: 'sentadilla',
    imageUri: null,
    isCustom: false,
    favorite: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('biblioteca', () => {
  it('normaliza mayúsculas, tildes y espacios repetidos', () => {
    expect(normalizeText('  Puente de GLÚTEOS  ')).toBe('puente de gluteos');
    expect(normalizeText('Flexiones   rápidas')).toBe('flexiones rapidas');
  });

  it('busca ignorando tildes y mayúsculas', () => {
    const exercises = [
      makeExercise({ id: 'a', name: 'Puente de glúteos' }),
      makeExercise({ id: 'b', name: 'Saltos' }),
      makeExercise({ id: 'c', name: 'Estiramiento de cadera', muscleGroup: 'Movilidad' }),
    ];
    expect(filterExercises(exercises, { ...DEFAULT_LIBRARY_FILTERS, query: 'gluteos' }).map((e) => e.id)).toEqual(['a']);
    expect(filterExercises(exercises, { ...DEFAULT_LIBRARY_FILTERS, query: 'CADERA' }).map((e) => e.id)).toEqual(['c']);
  });

  it('combina filtros de grupo muscular, equipamiento y dificultad', () => {
    const exercises = [
      makeExercise({ id: 'a', muscleGroup: 'Piernas', equipment: 'Sin equipo', difficulty: 'Fácil' }),
      makeExercise({ id: 'b', muscleGroup: 'Piernas', equipment: 'Silla', difficulty: 'Fácil' }),
      makeExercise({ id: 'c', muscleGroup: 'Core', equipment: 'Sin equipo', difficulty: 'Difícil' }),
    ];
    expect(
      filterExercises(exercises, {
        ...DEFAULT_LIBRARY_FILTERS,
        muscleGroup: 'Piernas',
        equipment: 'Sin equipo',
        difficulty: 'Fácil',
      }).map((e) => e.id),
    ).toEqual(['a']);
    expect(
      filterExercises(exercises, { ...DEFAULT_LIBRARY_FILTERS, difficulty: 'Difícil' }).map((e) => e.id),
    ).toEqual(['c']);
  });
});
