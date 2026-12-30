import { describe, expect, it } from 'vitest';

import { planFeedback } from '@/src/domain/player/feedback';
import {
  checkpointRoutineSnapshot,
  checkpointWeightKg,
  createCheckpoint,
  restorePlayer,
} from '@/src/domain/player/checkpoint';
import { createPlayer, isWarning, sessionTotals, step } from '@/src/domain/player/machine';
import type { PlayerEvent, PlayerState } from '@/src/domain/player/machine';
import { MAX_PENDING_NOTIFICATIONS, planNotifications } from '@/src/domain/player/notifications';
import { buildTimeline } from '@/src/domain/player/timeline';
import type { TimelineRoutine } from '@/src/domain/player/timeline';
import { getPlayerView } from '@/src/domain/player/view';
import { DEFAULT_ALERTS } from '@/src/domain/defaults';

const T0 = 1_000_000;

function routine(
  overrides: Partial<TimelineRoutine> = {},
  ids: string[] = ['a', 'b'],
): TimelineRoutine {
  return {
    workSec: 30,
    restSec: 10,
    rounds: 1,
    restBetweenRoundsSec: 60,
    items: ids.map((exerciseId) => ({
      exerciseId,
      workSecOverride: null,
      restSecOverride: null,
    })),
    ...overrides,
  };
}

function player(value: TimelineRoutine = routine(), unilateral: string[] = []) {
  return createPlayer(
    buildTimeline(
      value,
      unilateral.map((id) => ({ id, unilateral: true })),
    ),
  );
}

function session(initial: PlayerState = player()) {
  let state = initial;
  const log: string[] = [];
  const send = (type: PlayerEvent['type'], second: number) => {
    const result = step(state, { type, now: T0 + second * 1000 });
    state = result.state;
    const cues = result.cues.map((cue) =>
      cue.type === 'countdown' ? `countdown${cue.second}` : cue.type,
    );
    log.push(...cues.map((cue) => `${second}:${cue}`));
    return cues;
  };
  const run = (from: number, to: number) => {
    for (let second = from; second <= to; second += 0.5) send('tick', second);
  };
  return {
    send,
    run,
    log,
    get state() {
      return state;
    },
    get segment() {
      return state.segments[state.index];
    },
  };
}

describe('buildTimeline', () => {
  it('ordena vueltas y sobrescrituras, sin descanso tras el último ejercicio', () => {
    const value = routine({ rounds: 2 });
    value.items = [
      { exerciseId: 'a', workSecOverride: 45, restSecOverride: 5 },
      { exerciseId: 'b', workSecOverride: null, restSecOverride: 99 },
    ];
    expect(
      buildTimeline(value, []).map(
        (s) => `${s.kind}:${s.exerciseId}:${s.durationMs / 1000}:${s.round}`,
      ),
    ).toEqual([
      'countdown:a:3:1',
      'work:a:45:1',
      'rest:b:5:1',
      'work:b:30:1',
      'rest:a:60:2',
      'work:a:45:2',
      'rest:b:5:2',
      'work:b:30:2',
    ]);
  });

  it('omite los descansos de 0 entre ejercicios y entre vueltas', () => {
    const segments = buildTimeline(
      routine({ restSec: 0, restBetweenRoundsSec: 0, rounds: 2 }),
      [],
    );
    expect(segments.map((s) => s.kind)).toEqual(['countdown', 'work', 'work', 'work', 'work']);
  });
});

describe('avisos', () => {
  it('emite la secuencia completa de una sesión', () => {
    const s = session();
    s.send('start', 0);
    s.run(0.5, 73);
    expect(s.log).toEqual([
      '0:countdown3',
      '1:countdown2',
      '2:countdown1',
      '3:start',
      '23:warning',
      '33:rest',
      '40:countdown3',
      '41:countdown2',
      '42:countdown1',
      '43:start',
      '63:warning',
      '73:finish',
    ]);
    expect(s.state.status).toBe('finished');
    expect(s.state.endedEarly).toBe(false);
  });

  it('usa el tono de cambio con descanso 0', () => {
    const s = session(player(routine({ restSec: 0 })));
    s.send('start', 0);
    s.run(0.5, 33);
    expect(s.log.slice(-1)).toEqual(['33:switch']);
  });

  it.each([
    [5, 3],
    [15, 3],
    [16, 10],
  ])('con %i s de trabajo avisa al quedar %i s', (workSec, left) => {
    const s = session(player(routine({ workSec }, ['a'])));
    s.send('start', 0);
    s.run(0.5, 3 + workSec - left - 0.5);
    expect(isWarning(s.state)).toBe(false);
    expect(s.send('tick', 3 + workSec - left)).toEqual(['warning']);
    expect(isWarning(s.state)).toBe(true);
  });

  it('avisa el cambio de lado a la mitad, también si coincide con los 10 s', () => {
    const s = session(player(routine({ workSec: 20 }, ['a']), ['a']));
    s.send('start', 0);
    s.run(0.5, 23);
    expect(s.log.filter((entry) => entry.startsWith('13:'))).toEqual([
      '13:warning',
      '13:sideSwitch',
    ]);
    expect(s.log.filter((entry) => entry.endsWith('sideSwitch'))).toHaveLength(1);
  });
});

describe('pausa', () => {
  it('congela el tiempo y no cuenta la pausa', () => {
    const s = session();
    s.send('start', 0);
    s.send('pause', 1);
    s.send('tick', 500);
    expect(s.state.timer.remainingMs).toBe(2000);
    s.send('resume', 600);
    s.send('tick', 602);
    expect(s.segment.kind).toBe('work');
    s.send('pause', 612);
    s.send('resume', 900);
    s.send('tick', 920);
    expect(s.segment.kind).toBe('rest');
    expect(sessionTotals(s.state).workMs).toBe(30000);
  });
});

describe('saltos', () => {
  it('siguiente en trabajo pasa al descanso y cuenta como omitido', () => {
    const s = session();
    s.send('start', 0);
    s.send('tick', 3);
    expect(s.send('next', 8)).toEqual(['rest']);
    expect(s.segment.kind).toBe('rest');
    s.send('next', 9);
    expect(s.segment).toMatchObject({ kind: 'work', exerciseId: 'b' });
    expect(s.send('next', 10)).toEqual(['finish']);
    expect(sessionTotals(s.state)).toEqual({
      workMs: 6000,
      restMs: 1000,
      completedCount: 0,
      skippedCount: 2,
    });
    expect(s.state.endedEarly).toBe(false);
  });

  it('cuenta una misma actividad una sola vez aunque se repita y se omita después', () => {
    const s = session(player(routine({ restSec: 0 }, ['a', 'a'])));
    s.send('start', 0);
    s.send('tick', 3);
    s.send('tick', 33);
    s.send('next', 34);
    expect(sessionTotals(s.state)).toMatchObject({ completedCount: 1, skippedCount: 0 });
  });

  it('anterior repite el recién hecho en descanso y va al previo en trabajo', () => {
    const s = session();
    s.send('start', 0);
    s.send('tick', 33);
    s.send('previous', 34);
    expect(s.segment).toMatchObject({ kind: 'work', exerciseId: 'a' });
    s.send('previous', 35);
    expect(s.segment).toMatchObject({ kind: 'work', exerciseId: 'a' });
    expect(s.state.timer.remainingMs).toBe(30000);
    s.send('next', 36);
    s.send('next', 37);
    s.send('previous', 38);
    expect(s.segment).toMatchObject({ kind: 'work', exerciseId: 'a' });
    expect(sessionTotals(s.state)).toMatchObject({ completedCount: 1, skippedCount: 0 });
  });

  it('mantiene la pausa al saltar y los ignora durante la cuenta', () => {
    const s = session();
    s.send('start', 0);
    s.send('next', 1);
    s.send('previous', 1);
    expect(s.segment.kind).toBe('countdown');
    s.send('tick', 5);
    s.send('pause', 6);
    expect(s.send('next', 7)).toEqual([]);
    expect(s.state.status).toBe('paused');
    expect(s.state.timer).toMatchObject({ remainingMs: 10000, endsAt: null });
  });

  it('suma 10 s solo en descanso, también en pausa', () => {
    const s = session();
    s.send('start', 0);
    s.send('addRest', 4);
    expect(s.state.timer.durationMs).toBe(30000);
    s.send('tick', 33);
    s.send('pause', 35);
    s.send('addRest', 36);
    expect(s.state.timer).toMatchObject({ remainingMs: 18000, durationMs: 20000 });
  });

  it('salir marca la sesión como incompleta', () => {
    const s = session();
    s.send('start', 0);
    s.send('exit', 10);
    expect(s.state).toMatchObject({ status: 'finished', endedEarly: true, endedAt: T0 + 10000 });
    expect(sessionTotals(s.state).workMs).toBe(7000);
  });
});

describe('reloj', () => {
  it('no acumula desfase en 30 minutos con ticks irregulares', () => {
    const s = session(player(routine({ workSec: 100, restSec: 20, rounds: 10 })));
    const total = 3 + 10 * (100 + 20 + 100) + 9 * 60;
    s.send('start', 0);
    for (let second = 0.337; second < total; second += 0.737) s.send('tick', second);
    expect(s.state.status).toBe('running');
    s.send('tick', total + 0.5);
    expect(s.state.endedAt).toBe(T0 + total * 1000);
    expect(sessionTotals(s.state)).toMatchObject({ workMs: 2_000_000, completedCount: 2 });
  });

  it('tras 2 minutos fuera muestra la fase correcta sin avisos atrasados', () => {
    const s = session(player(routine({ rounds: 3 })));
    s.send('start', 0);
    expect(s.send('tick', 123)).toEqual([]);
    expect(s.segment).toMatchObject({ kind: 'rest', betweenRounds: true, round: 2 });
    expect(s.state.timer.remainingMs).toBe(10000);
  });

  it('no salta ni se congela si el reloj retrocede', () => {
    const s = session();
    s.send('start', 0);
    s.send('tick', 13);
    s.send('tick', -3600);
    expect(s.state.timer.remainingMs).toBe(20000);
    s.send('tick', -3595);
    expect(s.state.timer.remainingMs).toBe(15000);
  });
});

describe('vista del reproductor', () => {
  it('describe cada fase y el progreso', () => {
    const s = session(player(routine({ rounds: 2 }), ['b']));
    s.send('start', 0);
    s.send('tick', 33);
    expect(getPlayerView(s.state)).toMatchObject({
      phase: 'rest',
      label: 'Descanso',
      exerciseNumber: 2,
      exerciseCount: 2,
      round: 1,
      rounds: 2,
      workTotal: 4,
      workDone: 1,
      workCurrent: null,
    });
    s.send('tick', 57);
    expect(getPlayerView(s.state)).toMatchObject({ phase: 'work', sideSwitch: false, workCurrent: 1 });
    s.send('tick', 58);
    expect(getPlayerView(s.state).sideSwitch).toBe(true);
    s.send('tick', 62);
    expect(getPlayerView(s.state).sideSwitch).toBe(false);
    s.send('tick', 63);
    expect(getPlayerView(s.state)).toMatchObject({ phase: 'warning', seconds: 10 });
    s.send('pause', 64);
    expect(getPlayerView(s.state).label).toBe('En pausa');
  });
});

describe('recuperación', () => {
  const ids = { routineId: 'r1', sessionId: 's1' };

  it('vuelve en pausa en la fase y el tiempo guardados', () => {
    const s = session();
    s.send('start', 0);
    s.send('tick', 33);
    s.send('addRest', 35);
    const saved = createCheckpoint(s.state, ids, T0 + 35000, 69.85, '{"version":1}')!;
    expect(saved).toMatchObject({ ...ids, segmentIndex: 2, remainingMs: 18000 });
    expect(checkpointWeightKg(saved)).toBe(69.85);
    expect(checkpointRoutineSnapshot(saved)).toBe('{"version":1}');

    const restored = restorePlayer(saved)!;
    expect(restored.status).toBe('paused');
    expect(restored.timer).toEqual({ durationMs: 20000, remainingMs: 18000, endsAt: null });

    const resumed = session(restored);
    resumed.send('tick', 9000);
    resumed.send('resume', 9000);
    resumed.send('tick', 9048);
    expect(resumed.state.status).toBe('finished');
    expect(sessionTotals(resumed.state)).toEqual({
      workMs: 60000,
      restMs: 20000,
      completedCount: 2,
      skippedCount: 0,
    });
  });

  it('no guarda sesiones sin empezar o terminadas', () => {
    const s = session();
    expect(createCheckpoint(s.state, ids, T0)).toBeNull();
    s.send('start', 0);
    s.send('exit', 1);
    expect(createCheckpoint(s.state, ids, T0)).toBeNull();
  });

  it('rechaza checkpoints corruptos', () => {
    const s = session();
    s.send('start', 0);
    const saved = createCheckpoint(s.state, ids, T0)!;
    for (const broken of [
      { timelineJson: '{' },
      { timelineJson: 'null' },
      { timelineJson: '{"version":1,"segments":[{}]}' },
      { segmentIndex: 99 },
      { remainingMs: 999_999 },
    ]) {
      expect(restorePlayer({ ...saved, ...broken })).toBeNull();
    }
  });
});

describe('avisos', () => {
  const alerts = { ...DEFAULT_ALERTS, voice: true };

  it('elige un solo aviso cuando coinciden y respeta los interruptores', () => {
    const cues = [{ type: 'warning' }, { type: 'sideSwitch' }] as const;
    expect(planFeedback([...cues], alerts, 'work', 'Zancada')).toEqual({
      sound: 'sideSwitch',
      haptic: 'sideSwitch',
      speech: 'Cambia de lado',
    });
    expect(
      planFeedback([...cues], { ...alerts, sideSwitch: false, vibration: false }, 'work', 'Zancada'),
    ).toEqual({ sound: 'warning', haptic: null, speech: null });
  });

  it('anuncia el ejercicio en la cuenta inicial, el descanso y el cambio sin descanso', () => {
    const count = [{ type: 'countdown' as const, second: 3 }];
    expect(planFeedback(count, alerts, 'countdown', 'Plancha').speech).toBe('Empieza con Plancha');
    expect(planFeedback(count, alerts, 'rest', 'Plancha').speech).toBeNull();
    expect(planFeedback([{ type: 'rest' }], alerts, 'rest', 'Plancha').speech).toBe(
      'Siguiente: Plancha',
    );
    expect(planFeedback([{ type: 'switch' }], alerts, 'work', 'Plancha').speech).toBe('Plancha');
  });
});

describe('planNotifications', () => {
  const nameOf = (id: string) => id.toUpperCase();
  const plan = (state: PlayerState, now: number, alerts = DEFAULT_ALERTS) =>
    planNotifications(state, now, alerts, nameOf).map(({ at, title }) => [(at - T0) / 1000, title]);

  it('programa los cambios de fase restantes desde el tiempo actual', () => {
    const s = session(player(routine({ rounds: 2 })));
    s.send('start', 0);
    s.send('tick', 13);
    expect(plan(s.state, T0 + 13_000)).toEqual([
      [33, 'Descanso de 10 s'],
      [43, 'A trabajar: B'],
      [73, 'Descanso de 60 s'],
      [133, 'A trabajar: A'],
      [163, 'Descanso de 10 s'],
      [173, 'A trabajar: B'],
      [203, 'Rutina terminada'],
    ]);
    expect(plan(s.state, T0 + 13_000, { ...DEFAULT_ALERTS, rest: false, finish: false })).toEqual([
      [43, 'A trabajar: B'],
      [133, 'A trabajar: A'],
      [173, 'A trabajar: B'],
    ]);
  });

  it('cuenta el descanso ampliado y no programa nada en pausa', () => {
    const s = session();
    s.send('start', 0);
    s.send('tick', 34);
    s.send('addRest', 34);
    expect(plan(s.state, T0 + 34_000)[0]).toEqual([53, 'A trabajar: B']);
    s.send('pause', 35);
    expect(plan(s.state, T0 + 35_000)).toEqual([]);
  });

  it('respeta el límite de notificaciones pendientes de iOS', () => {
    const s = session(player(routine({ rounds: 40 })));
    s.send('start', 0);
    expect(planNotifications(s.state, T0, DEFAULT_ALERTS, nameOf)).toHaveLength(
      MAX_PENDING_NOTIFICATIONS,
    );
  });
});
