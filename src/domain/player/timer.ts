export type Timer = {
  durationMs: number;
  remainingMs: number;
  endsAt: number | null;
};

export function startTimer(durationMs: number, at: number): Timer {
  return { durationMs, remainingMs: durationMs, endsAt: at + durationMs };
}

export function pausedTimer(durationMs: number, remainingMs: number = durationMs): Timer {
  return { durationMs, remainingMs, endsAt: null };
}

export function syncTimer(timer: Timer, now: number): Timer {
  if (timer.endsAt === null) return timer;
  const left = Math.max(0, timer.endsAt - now);
  if (left > timer.remainingMs) return { ...timer, endsAt: now + timer.remainingMs };
  return { ...timer, remainingMs: left };
}

export function pauseTimer(timer: Timer): Timer {
  return { ...timer, endsAt: null };
}

export function resumeTimer(timer: Timer, now: number): Timer {
  return { ...timer, endsAt: now + timer.remainingMs };
}

export function extendTimer(timer: Timer, extraMs: number): Timer {
  return {
    durationMs: timer.durationMs + extraMs,
    remainingMs: timer.remainingMs + extraMs,
    endsAt: timer.endsAt === null ? null : timer.endsAt + extraMs,
  };
}
