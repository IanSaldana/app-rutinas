import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { formatDuration } from '@/src/domain/defaults';
import type { Timer } from '@/src/domain/player/timer';
import { fontSize, fontStyle, geometry, spacing, typography } from '@/src/theme/tokens';
import type { PhaseTheme } from '@/src/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function TimerRing({
  size,
  timer,
  segmentIndex,
  seconds,
  label,
  theme,
  reducedMotion,
}: {
  size: number;
  timer: Timer;
  segmentIndex: number;
  seconds: number;
  label: string;
  theme: PhaseTheme;
  reducedMotion: boolean;
}) {
  const { endsAt, durationMs } = timer;
  const staticMs = reducedMotion ? seconds * 1000 : endsAt === null ? timer.remainingMs : null;
  const progress = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(progress);
    const leftMs = staticMs ?? Math.max(0, (endsAt ?? 0) - Date.now());
    progress.value = Math.min(1, leftMs / durationMs);
    if (staticMs === null) {
      progress.value = withTiming(0, {
        duration: leftMs,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      });
    }
  }, [progress, staticMs, endsAt, durationMs, segmentIndex]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: geometry.ringDasharray * (1 - progress.value),
  }));

  const scale = size / geometry.ringSize;
  const center = geometry.ringViewBox / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${geometry.ringViewBox} ${geometry.ringViewBox}`}
        style={{ transform: [{ rotate: '-90deg' }] }}
        aria-hidden
      >
        <Circle
          cx={center}
          cy={center}
          r={geometry.ringRadius}
          fill="none"
          stroke={theme.track}
          strokeWidth={geometry.ringStroke}
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={geometry.ringRadius}
          fill="none"
          stroke={theme.ring}
          strokeWidth={geometry.ringStroke}
          strokeLinecap="round"
          strokeDasharray={geometry.ringDasharray}
          animatedProps={animatedProps}
        />
      </Svg>
      <View
        accessible
        accessibilityRole="timer"
        accessibilityLabel={`${label}. Quedan ${seconds} segundos`}
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing[4],
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            typography.timer,
            {
              color: theme.fg,
              fontSize: fontSize.timer * scale,
              lineHeight: fontSize.timer * scale,
            },
          ]}
        >
          {formatDuration(seconds)}
        </Text>
        <Text allowFontScaling={false} style={[fontStyle(fontSize.xl, 600), { color: theme.fg }]}>
          {label}
        </Text>
      </View>
    </View>
  );
}
