import { describe, expect, it } from 'vitest';

import { parseMet } from '@/src/domain/ejercicios';
import { correctSession, plannedExerciseCount } from '@/src/domain/sessions';
import type { Session } from '@/src/domain/types';

describe('parseMet', () => {
  it('acepta coma o punto dentro del rango', () => {
    expect(parseMet(' 4,5 ')).toBe(4.5);
    expect(parseMet('1')).toBe(1);
    expect(parseMet('20')).toBe(20);
  });

  it('rechaza vacío, texto y valores fuera de rango', () => {
    for (const input of ['', 'abc', '0', '0,9', '21', '-3', '1e1']) {
      expect(parseMet(input)).toBeNull();
    }
  });
});

describe('correctSession', () => {
  const session = {
    routineSnapshotJson: '',
    completedCount: 2,
    skippedCount: 2,
    incomplete: true,
  } as Session;

  it('quita omitidos al subir los completados, sin pasar del total', () => {
    expect(correctSession(session, 9, false)).toEqual({
      completedCount: 4,
      skippedCount: 0,
      incomplete: false,
    });
    expect(correctSession(session, 3, true).skippedCount).toBe(1);
  });

  it('no baja de cero ni inventa omitidos', () => {
    expect(correctSession(session, -1, true)).toMatchObject({ completedCount: 0, skippedCount: 2 });
  });
});

describe('plannedExerciseCount', () => {
  const session = (routineSnapshotJson: string) =>
    ({ routineSnapshotJson, completedCount: 2, skippedCount: 1 }) as Session;

  it('cuenta ejercicios distintos, sin multiplicar por vueltas', () => {
    const snapshot = JSON.stringify({
      version: 1,
      routine: { id: 'r', name: 'Fuerza', workSec: 60, rounds: 3 },
      items: ['a', 'b', 'a'].map((id, index) => ({
        id: `item-${index}`,
        workSecOverride: null,
        exercise: { id, name: id },
      })),
    });
    expect(plannedExerciseCount(session(snapshot))).toBe(2);
  });

  it('usa completados más omitidos si no hay copia legible', () => {
    expect(plannedExerciseCount(session('no es json'))).toBe(3);
  });
});
