import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ILLUSTRATIONS } from '@/src/data/seed/illustrations';
import { useTheme } from '@/src/theme/ThemeProvider';
import { colors, radii } from '@/src/theme/tokens';
import type { IllustrationKey } from '@/src/domain/types';

export function ExerciseIllustration({
  illustrationKey,
  size = 116,
  backgroundKey,
}: {
  illustrationKey: IllustrationKey;
  size?: number;
  backgroundKey?: keyof typeof colors;
}) {
  const { colors: themeColors } = useTheme();
  const spec = ILLUSTRATIONS[illustrationKey];
  const background = themeColors[backgroundKey ?? spec.background];

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radii.card,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 200 200" aria-hidden>
        <Circle cx={spec.x} cy={spec.y} r={14} fill={colors.ink} />
        <Path
          d={spec.d}
          fill="none"
          stroke={colors.ink}
          strokeWidth={16}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
