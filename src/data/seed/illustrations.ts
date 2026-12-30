import type { IllustrationKey } from '@/src/domain/types';
import type { AppColor } from '@/src/theme/tokens';

export type IllustrationSpec = {
  x: number;
  y: number;
  d: string;
  background: AppColor;
};

export const ILLUSTRATIONS: Record<IllustrationKey, IllustrationSpec> = {
  neutro: {
    x: 100,
    y: 30,
    d: 'M100 60V112M100 112L84 172M100 112L116 172M100 68L72 110M100 68L128 110',
    background: 'surface',
  },
  sentadilla: {
    x: 116,
    y: 46,
    d: 'M104 74L72 118L118 126L104 172H122M104 76L152 84',
    background: 'amberMid',
  },
  'salto-tijera': {
    x: 100,
    y: 30,
    d: 'M100 60V110M100 110L70 172M100 110L130 172M100 62L62 28M100 62L138 28',
    background: 'surface',
  },
  plancha: {
    x: 34,
    y: 112,
    d: 'M56 128L110 138L172 170M56 128V170H34',
    background: 'skySoft',
  },
  flexiones: {
    x: 30,
    y: 104,
    d: 'M54 118L114 141L172 170M54 118V172',
    background: 'surface',
  },
  zancada: {
    x: 100,
    y: 28,
    d: 'M100 58V108M100 108L142 118V172H158M100 108L84 152L42 168M100 64L124 86L150 78',
    background: 'border',
  },
  escalador: {
    x: 32,
    y: 84,
    d: 'M56 100L120 114L176 170M120 114L86 134L108 160M56 100V172H44',
    background: 'surface',
  },
  'puente-gluteos': {
    x: 34,
    y: 158,
    d: 'M56 160L104 124L142 108V172H158M56 164L98 172',
    background: 'border',
  },
};
