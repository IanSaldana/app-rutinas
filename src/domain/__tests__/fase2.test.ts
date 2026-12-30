import { describe, expect, it } from 'vitest';

import { pickerActionLabel } from '@/src/domain/biblioteca';
import { formatWeightInput, parseWeightKg } from '@/src/domain/perfil';
import {
  createDefaultEditorRoutine,
  dragTargetIndex,
  findLastNote,
  formatNoteTitle,
  parseDraft,
  splitHomeRoutines,
  thumbnailColorKey,
  toItemInputs,
} from '@/src/domain/rutinas';
import type { RoutineSummary } from '@/src/domain/rutinas';
import type { Session } from '@/src/domain/types';
import { colors } from '@/src/theme/tokens';

function summary(name: string, sortTimestamp: string, favorite = false): RoutineSummary {
  return {
    routine: { id: name, name, favorite } as RoutineSummary['routine'],
    itemCount: 1,
    durationSec: 60,
    lastUsedAt: null,
    averageRating: null,
    lastNote: null,
    sortTimestamp,
  };
}

describe('parseWeightKg', () => {
  it('convierte libras a kilos y acepta coma decimal', () => {
    expect(parseWeightKg('154', 'lb')).toBe(69.85);
    expect(parseWeightKg('70,5', 'kg')).toBe(70.5);
  });

  it('no inventa un peso a partir de entradas vacías o inválidas', () => {
    expect(parseWeightKg('', 'kg')).toBeNull();
    expect(parseWeightKg('abc', 'kg')).toBeNull();
    expect(parseWeightKg('-5', 'lb')).toBeNull();
  });

  it('formatea el peso al cambiar la unidad sin perder la conversión', () => {
    expect(formatWeightInput(69.85, 'lb')).toBe('154');
    expect(parseWeightKg(formatWeightInput(69.85, 'lb'), 'lb')).toBe(69.85);
  });
});

describe('splitHomeRoutines', () => {
  const rows = [summary('Core', '2026-12-03'), summary('Base', '2026-12-01', true), summary('Piernas', '2026-12-02')];

  it('destaca la favorita sin depender del orden elegido y la saca de la lista', () => {
    const result = splitHomeRoutines(rows, 'recent', '');
    expect(result.featured?.routine.name).toBe('Base');
    expect(result.list.map((item) => item.routine.name)).toEqual(['Core', 'Piernas']);
  });

  it('al buscar mantiene la destacada e incluye su coincidencia en la lista', () => {
    const result = splitHomeRoutines(rows, 'recent', 'base');
    expect(result.featured?.routine.name).toBe('Base');
    expect(result.list.map((item) => item.routine.name)).toEqual(['Base']);
  });
});

describe('editor', () => {
  it('permite arrastrar varios puestos sin salirse de la lista', () => {
    expect(dragTargetIndex(0, 160, 52, 5)).toBe(3);
    expect(dragTargetIndex(2, -900, 52, 5)).toBe(0);
    expect(dragTargetIndex(2, 900, 52, 5)).toBe(4);
  });

  it('recalcula posiciones al guardar y conserva las notas', () => {
    const items = toItemInputs([
      { exerciseId: 'b', workSecOverride: 30, restSecOverride: null, note: 'lento' },
      { exerciseId: 'b', workSecOverride: null, restSecOverride: 0 },
    ]);
    expect(items.map((item) => [item.position, item.note])).toEqual([[0, 'lento'], [1, null]]);
  });

  it('recupera un borrador válido e ignora uno corrupto', () => {
    const draft = { ...createDefaultEditorRoutine('r1'), name: 'Mía' };
    expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
    expect(parseDraft('{')).toBeNull();
    expect(parseDraft('{"id":"r1","name":"x"}')).toBeNull();
    expect(parseDraft('null')).toBeNull();
  });

  it('usa un fondo claro en la miniatura cuando el color guardado es oscuro', () => {
    expect(thumbnailColorKey(colors.ink)).toBe('amberMid');
    expect(thumbnailColorKey(colors.skySoft)).toBe('skySoft');
  });

  it('nombra el botón del selector según la cantidad', () => {
    expect([0, 1, 3].map(pickerActionLabel)).toEqual([
      'Volver a la rutina',
      'Agregar 1 ejercicio',
      'Agregar 3 ejercicios',
    ]);
  });
});

describe('notas de sesión', () => {
  const session = (routineId: string, startedAt: string, note: string | null) =>
    ({ routineId, startedAt, note }) as Session;

  it('toma la última nota no vacía de la misma rutina', () => {
    const found = findLastNote(
      [
        session('r1', '2026-12-20T10:00:00.000Z', 'vieja'),
        session('r1', '2026-12-27T10:00:00.000Z', 'bajar descanso'),
        session('r1', '2026-12-28T10:00:00.000Z', '  '),
        session('r2', '2026-12-29T10:00:00.000Z', 'otra'),
      ],
      'r1',
    );
    expect(found?.note).toBe('bajar descanso');
  });

  it('titula la nota según el día', () => {
    const now = new Date(2026, 11, 29, 12);
    expect(formatNoteTitle(new Date(2026, 11, 28, 12).toISOString(), now)).toBe('Tu nota de ayer');
    expect(formatNoteTitle(new Date(2026, 11, 27, 12).toISOString(), now)).toBe('Tu nota del domingo');
  });
});
