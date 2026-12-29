import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ILLUSTRATIONS } from '@/src/data/seed/illustrations';
import { useTheme } from '@/src/theme/ThemeProvider';
import { colors, radii, stroke } from '@/src/theme/tokens';
import type { AppColor } from '@/src/theme/tokens';
import type { IllustrationKey } from '@/src/domain/types';

export function ExerciseIllustration({
  illustrationKey,
  size = 116,
  backgroundKey,
  radius = 'card',
  strokeWidth,
}: {
  illustrationKey: IllustrationKey;
  size?: number;
  backgroundKey?: AppColor;
  radius?: keyof typeof radii;
  strokeWidth?: number;
}) {
  const { colors: themeColors } = useTheme();
  const spec = ILLUSTRATIONS[illustrationKey];
  const background = themeColors[backgroundKey ?? spec.background];

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radii[radius],
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${stroke.illustrationViewBox} ${stroke.illustrationViewBox}`} aria-hidden>
        <Circle cx={spec.x} cy={spec.y} r={stroke.illustrationHeadRadius} fill={colors.ink} />
        <Path
          d={spec.d}
          fill="none"
          stroke={colors.ink}
          strokeWidth={strokeWidth ?? stroke.illustration}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
