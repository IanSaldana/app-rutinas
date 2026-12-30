import Svg, { Circle, Path } from 'react-native-svg';

import { ILLUSTRATIONS } from '@/src/data/seed/illustrations';
import { stroke } from '@/src/theme/tokens';
import type { IllustrationKey } from '@/src/domain/types';

export function IllustrationSilhouette({
  illustrationKey,
  size,
  color,
  floorColor,
}: {
  illustrationKey: IllustrationKey;
  size: number;
  color: string;
  floorColor?: string;
}) {
  const spec = ILLUSTRATIONS[illustrationKey];
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${stroke.illustrationViewBox} ${stroke.illustrationViewBox}`}
      aria-hidden
    >
      {floorColor && (
        <Path d="M14 184H186" stroke={floorColor} strokeWidth={stroke.floor} strokeLinecap="round" />
      )}
      <Circle cx={spec.x} cy={spec.y} r={stroke.illustrationHeadRadius} fill={color} />
      <Path
        d={spec.d}
        fill="none"
        stroke={color}
        strokeWidth={stroke.illustration}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
