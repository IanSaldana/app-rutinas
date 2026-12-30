import type { AlertConfig } from '../types';
import type { PlayerState } from './machine';

export const MAX_PENDING_NOTIFICATIONS = 64;

export type PhaseNotification = {
  at: number;
  title: string;
  body: string;
};

export function planNotifications(
  state: PlayerState,
  now: number,
  alerts: AlertConfig,
  nameOf: (exerciseId: string) => string,
): PhaseNotification[] {
  if (state.status !== 'running' || state.timer.endsAt === null) return [];
  const rounds = state.segments[state.segments.length - 1].round;
  const planned: PhaseNotification[] = [];
  let at = state.timer.endsAt;

  for (let index = state.index + 1; index < state.segments.length; index += 1) {
    const segment = state.segments[index];
    const name = nameOf(segment.exerciseId);
    const seconds = segment.durationMs / 1000;
    if (at > now) {
      if (segment.kind === 'work' && alerts.start) {
        planned.push({
          at,
          title: `A trabajar: ${name}`,
          body: `${seconds} s · vuelta ${segment.round} de ${rounds}`,
        });
      } else if (segment.kind === 'rest' && alerts.rest) {
        planned.push({ at, title: `Descanso de ${seconds} s`, body: `Siguiente: ${name}` });
      }
    }
    at += segment.durationMs;
  }

  if (at > now && alerts.finish) {
    planned.push({ at, title: 'Rutina terminada', body: 'Abre la app para ver el resumen.' });
  }
  return planned.slice(0, MAX_PENDING_NOTIFICATIONS);
}
