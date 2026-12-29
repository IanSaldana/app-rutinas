import { colors } from '@/src/theme/tokens';
import type { IllustrationKey, MuscleGroup } from '@/src/domain/types';

export type SeedRoutineItem = {
  exerciseId: string;
  position: number;
  workSecOverride: number | null;
  restSecOverride: number | null;
  note: string | null;
};

export type SeedRoutine = {
  id: string;
  name: string;
  color: string;
  iconKey: IllustrationKey;
  category: MuscleGroup | null;
  workSec: number;
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
  favorite: boolean;
  items: SeedRoutineItem[];
};

export const SEED_ROUTINES: SeedRoutine[] = [
  {
    id: 'cuerpo-completo',
    name: 'Cuerpo completo',
    color: colors.ink,
    iconKey: 'sentadilla',
    category: null,
    workSec: 60,
    restSec: 20,
    rounds: 2,
    restBetweenRoundsSec: 60,
    favorite: true,
    items: [
      'salto-tijera',
      'sentadilla',
      'flexiones',
      'zancada',
      'escalador',
      'plancha',
    ].map((exerciseId, index) => ({
      exerciseId,
      position: index,
      workSecOverride: null,
      restSecOverride: null,
      note: null,
    })),
  },
  {
    id: 'piernas-rapido',
    name: 'Piernas rápido',
    color: colors.amberMid,
    iconKey: 'sentadilla',
    category: 'Piernas',
    workSec: 50,
    restSec: 25,
    rounds: 2,
    restBetweenRoundsSec: 60,
    favorite: false,
    items: [
      'sentadilla',
      'zancada',
      'puente-gluteos',
      'elevacion-talones',
    ].map((exerciseId, index) => ({
      exerciseId,
      position: index,
      workSecOverride: null,
      restSecOverride: null,
      note: null,
    })),
  },
  {
    id: 'core-sin-equipo',
    name: 'Core sin equipo',
    color: colors.skySoft,
    iconKey: 'plancha',
    category: 'Core',
    workSec: 45,
    restSec: 25,
    rounds: 2,
    restBetweenRoundsSec: 60,
    favorite: false,
    items: [
      'plancha',
      'abdominales-crunch',
      'elevacion-de-piernas',
      'abdominales-bicicleta',
      'dead-bug',
    ].map((exerciseId, index) => ({
      exerciseId,
      position: index,
      workSecOverride: null,
      restSecOverride: null,
      note: null,
    })),
  },
  {
    id: 'movilidad-matinal',
    name: 'Movilidad matinal',
    color: colors.border,
    iconKey: 'puente-gluteos',
    category: 'Movilidad',
    workSec: 60,
    restSec: 20,
    rounds: 1,
    restBetweenRoundsSec: 60,
    favorite: false,
    items: [
      'giro-de-hombros',
      'rotacion-de-torso',
      'estiramiento-de-cadera',
      'superman',
      'puente-escapular',
      'extension-lumbar-suave',
    ].map((exerciseId, index) => ({
      exerciseId,
      position: index,
      workSecOverride: null,
      restSecOverride: null,
      note: null,
    })),
  },
];
