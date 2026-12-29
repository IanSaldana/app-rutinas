import type { Difficulty, Equipment, Exercise, MuscleGroup } from './types';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Piernas',
  'Cardio',
  'Core',
  'Brazos',
  'Espalda',
  'Movilidad',
];

export const EQUIPMENT_OPTIONS: Equipment[] = [
  'Sin equipo',
  'Botella',
  'Toalla',
  'Silla',
  'Colchoneta',
];

export const DIFFICULTY_OPTIONS: Difficulty[] = ['Fácil', 'Media', 'Difícil'];

export type LibraryFilters = {
  query: string;
  muscleGroup: MuscleGroup | 'Todos';
  equipment: Equipment | 'Todos';
  difficulty: Difficulty | 'Todos';
};

export const DEFAULT_LIBRARY_FILTERS: LibraryFilters = {
  query: '',
  muscleGroup: 'Todos',
  equipment: 'Todos',
  difficulty: 'Todos',
};

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickerActionLabel(count: number): string {
  if (count === 0) return 'Volver a la rutina';
  return count === 1 ? 'Agregar 1 ejercicio' : `Agregar ${count} ejercicios`;
}

export function filterExercises(exercises: Exercise[], filters: LibraryFilters): Exercise[] {
  const query = normalizeText(filters.query);
  return exercises.filter((exercise) => {
    if (filters.muscleGroup !== 'Todos' && exercise.muscleGroup !== filters.muscleGroup) {
      return false;
    }
    if (filters.equipment !== 'Todos' && exercise.equipment !== filters.equipment) {
      return false;
    }
    if (filters.difficulty !== 'Todos' && exercise.difficulty !== filters.difficulty) {
      return false;
    }
    if (!query) return true;
    return (
      normalizeText(exercise.name).includes(query) ||
      normalizeText(exercise.muscleGroup).includes(query) ||
      normalizeText(exercise.equipment).includes(query)
    );
  });
}
