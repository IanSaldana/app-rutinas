export type MuscleGroup =
  | 'Piernas'
  | 'Cardio'
  | 'Core'
  | 'Brazos'
  | 'Espalda'
  | 'Movilidad';

export type Equipment = 'Sin equipo' | 'Botella' | 'Toalla' | 'Silla' | 'Colchoneta';

export type Difficulty = 'Fácil' | 'Media' | 'Difícil';

export type IllustrationKey =
  | 'sentadilla'
  | 'salto-tijera'
  | 'plancha'
  | 'flexiones'
  | 'zancada'
  | 'escalador'
  | 'puente-gluteos';

export type AlertEvent =
  | 'countdown'
  | 'start'
  | 'tenSeconds'
  | 'rest'
  | 'finish'
  | 'sideSwitch'
  | 'voice'
  | 'vibration'
  | 'sounds';

export type AlertConfig = Record<AlertEvent, boolean>;

export type Profile = {
  id: 1;
  weightKg: number | null;
  unit: 'kg' | 'lb';
  weeklyGoal: number;
  theme: 'light' | 'dark';
  onboardingDone: boolean;
  alerts: AlertConfig;
  updatedAt: string;
};

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  difficulty: Difficulty;
  met: number;
  unilateral: boolean;
  instructions: string;
  illustrationKey: IllustrationKey;
  imageUri: string | null;
  isCustom: boolean;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RoutineItem = {
  id: string;
  routineId: string;
  exerciseId: string;
  position: number;
  workSecOverride: number | null;
  restSecOverride: number | null;
  note: string | null;
};

export type Routine = {
  id: string;
  name: string;
  color: string;
  imageUri: string | null;
  iconKey: IllustrationKey;
  category: MuscleGroup | null;
  workSec: number;
  restSec: number;
  rounds: number;
  restBetweenRoundsSec: number;
  favorite: boolean;
  musicService: string | null;
  musicPlaylist: string | null;
  lastStartedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoutineWithItems = Routine & { items: RoutineItem[] };

export type Session = {
  id: string;
  routineId: string;
  routineName: string;
  routineSnapshotJson: string;
  startedAt: string;
  endedAt: string | null;
  totalSec: number;
  workSec: number;
  restSec: number;
  completedCount: number;
  skippedCount: number;
  calories: number | null;
  rating: number | null;
  note: string | null;
  incomplete: boolean;
  weightKg: number | null;
};

export type SessionCheckpoint = {
  routineId: string;
  sessionId: string;
  timelineJson: string;
  segmentIndex: number;
  remainingMs: number;
  updatedAt: string;
  weightKg?: number | null;
  routineSnapshotJson?: string;
};

export type RoutineDraft = {
  routineId: string;
  draftJson: string;
  updatedAt: string;
};

export type SeedStats = {
  exercises: number;
  routines: number;
  routineItems: number;
  profile: Pick<Profile, 'weightKg' | 'weeklyGoal' | 'unit'> | null;
};
