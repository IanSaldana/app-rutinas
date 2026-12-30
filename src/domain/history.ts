import type { Session } from './types';

export type HistoryWeek = {
  label: string;
  minutes: number;
};

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sessionDateKey(session: Pick<Session, 'startedAt'>): string | null {
  const date = new Date(session.startedAt);
  return Number.isNaN(date.getTime()) ? null : localDateKey(date);
}

export function buildCalendarDays(month: Date): Array<Date | null> {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const dayCount = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from({ length: mondayOffset }, () => null);
  for (let day = 1; day <= dayCount; day += 1) {
    cells.push(new Date(year, monthIndex, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function startOfWeek(date: Date): Date {
  const mondayOffset = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset);
}

export function buildHistoryWeeks(
  sessions: Session[],
  now: Date = new Date(),
  count = 6,
): { weeks: HistoryWeek[]; streakWeeks: number } {
  const weekCount = Math.max(1, Math.trunc(count));
  const currentMonday = startOfWeek(now);
  const starts = Array.from({ length: weekCount }, (_, index) => {
    const offset = weekCount - index - 1;
    return new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() - offset * 7,
    );
  });
  const weeks = starts.map((start) => {
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    const minutes = Math.round(
      sessions
        .filter((session) => {
          const date = new Date(session.startedAt);
          return date >= start && date < end;
        })
        .reduce((sum, session) => sum + session.totalSec, 0) / 60,
    );
    return {
      label: start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
      minutes,
    };
  });

  const hasSessionInWeek = (start: Date) => {
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return sessions.some((session) => {
      const date = new Date(session.startedAt);
      return date >= start && date < end;
    });
  };
  let streakWeeks = 0;
  let cursor = starts[starts.length - 1];
  if (!hasSessionInWeek(cursor)) {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
  }
  while (hasSessionInWeek(cursor)) {
    streakWeeks += 1;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
  }

  return { weeks, streakWeeks };
}
