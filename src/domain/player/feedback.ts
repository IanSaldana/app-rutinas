import type { AlertConfig, AlertEvent } from '../types';
import type { Cue } from './alerts';
import type { SegmentKind } from './timeline';

export type SoundName = Cue['type'];

export type Feedback = {
  sound: SoundName | null;
  haptic: SoundName | null;
  speech: string | null;
};

const ALERT_FOR_CUE: Record<SoundName, AlertEvent> = {
  countdown: 'countdown',
  start: 'start',
  switch: 'start',
  rest: 'rest',
  warning: 'tenSeconds',
  sideSwitch: 'sideSwitch',
  finish: 'finish',
};

const PRIORITY: SoundName[] = [
  'finish',
  'switch',
  'start',
  'rest',
  'sideSwitch',
  'warning',
  'countdown',
];

function phrase(
  cues: Cue[],
  alerts: AlertConfig,
  kind: SegmentKind,
  exerciseName: string,
): string | null {
  const has = (type: SoundName) => cues.some((cue) => cue.type === type);
  if (has('finish')) return 'Rutina terminada';
  if (has('switch')) return exerciseName;
  if (has('rest')) return `Siguiente: ${exerciseName}`;
  if (has('sideSwitch') && alerts.sideSwitch) return 'Cambia de lado';
  const firstCount = cues.some((cue) => cue.type === 'countdown' && cue.second === 3);
  return kind === 'countdown' && firstCount ? `Empieza con ${exerciseName}` : null;
}

export function planFeedback(
  cues: Cue[],
  alerts: AlertConfig,
  kind: SegmentKind,
  exerciseName: string,
): Feedback {
  const enabled = PRIORITY.find(
    (type) => alerts[ALERT_FOR_CUE[type]] && cues.some((cue) => cue.type === type),
  );
  return {
    sound: alerts.sounds ? (enabled ?? null) : null,
    haptic: alerts.vibration ? (enabled ?? null) : null,
    speech: alerts.voice ? phrase(cues, alerts, kind, exerciseName) : null,
  };
}
