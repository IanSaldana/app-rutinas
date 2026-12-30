import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { CloseIcon } from '@/src/components/ui/Icons';
import {
  colors,
  fontSize,
  fontStyle,
  geometry,
  layout,
  motion,
  radii,
  spacing,
  typography,
} from '@/src/theme/tokens';

const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;

export function CountdownOverlay({
  seconds,
  exerciseName,
  paused,
  onPause,
  onResume,
  onExit,
  paddingX,
}: {
  seconds: number;
  exerciseName: string;
  paused: boolean;
  onPause: () => void;
  onResume: () => void;
  onExit: () => void;
  paddingX: number;
}) {
  const { width, height } = useWindowDimensions();
  const vertical = height > width;
  const numberSize = Math.min(
    fontSize.countdown,
    (vertical ? width : height) * layout.countdownHeightRatio,
  );

  return (
    <View style={[fill, { backgroundColor: colors.ink }]}>
      <Pressable
        style={fill}
        onPress={onPause}
        disabled={paused}
        accessibilityRole="button"
        accessibilityLabel="Pausar la cuenta regresiva"
      />
      <View
        pointerEvents="box-none"
        style={{
          flex: 1,
          flexDirection: vertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: vertical ? 'center' : 'space-between',
          gap: spacing[24],
          paddingHorizontal: Math.max(paddingX, layout.countdownPaddingX),
        }}
      >
        <View
          pointerEvents="box-none"
          style={{
            flexShrink: 1,
            maxWidth: layout.countdownColumnWidth,
            alignItems: 'flex-start',
            gap: spacing[14],
          }}
        >
          <Text style={[fontStyle(fontSize.title), { color: colors.steel }]}>Empieza con</Text>
          <Text
            numberOfLines={3}
            maxFontSizeMultiplier={layout.playerMaxFontScale}
            style={[typography.overlayTitle, { color: colors.surface }]}
          >
            {exerciseName}
          </Text>
          {paused && (
            <Pressable
              onPress={onResume}
              accessibilityRole="button"
              style={{
                marginTop: spacing[14],
                minHeight: geometry.buttonHeight,
                paddingHorizontal: spacing[32],
                borderRadius: radii.cta,
                backgroundColor: colors.amber,
                justifyContent: 'center',
              }}
            >
              <Text style={[fontStyle(fontSize.title, 700), { color: colors.ink }]}>Comenzar</Text>
            </Pressable>
          )}
        </View>
        <Animated.Text
          key={seconds}
          entering={ZoomIn.duration(motion.fast)}
          allowFontScaling={false}
          accessibilityLiveRegion="assertive"
          style={[
            typography.countdown,
            {
              pointerEvents: 'none',
              textAlign: 'center',
              color: colors.amber,
              fontSize: numberSize,
              lineHeight: numberSize,
              minWidth: vertical ? undefined : Math.min(layout.countdownNumberWidth, numberSize),
            },
          ]}
        >
          {Math.max(1, seconds)}
        </Animated.Text>
      </View>
      {paused && (
        <Pressable
          onPress={onExit}
          accessibilityRole="button"
          accessibilityLabel="Salir de la rutina"
          style={{
            position: 'absolute',
            top: layout.playerPaddingTop,
            right: paddingX,
            width: geometry.touchMin,
            height: geometry.touchMin,
            borderRadius: radii.pill,
            backgroundColor: colors.navy,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CloseIcon color={colors.surface} />
        </Pressable>
      )}
    </View>
  );
}

export function FinishedOverlay({ onSummary }: { onSummary: () => void }) {
  return (
    <Animated.View
      entering={FadeIn.duration(motion.phase)}
      accessibilityViewIsModal
      style={[
        fill,
        {
          backgroundColor: colors.amber,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing[28],
          paddingHorizontal: spacing[24],
        },
      ]}
    >
      <Animated.Text
        entering={ZoomIn.duration(motion.celebration)}
        accessibilityRole="header"
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[typography.finishedTitle, { color: colors.ink }]}
      >
        Rutina terminada
      </Animated.Text>
      <Pressable
        onPress={onSummary}
        accessibilityRole="button"
        style={{
          minHeight: geometry.buttonHeight,
          paddingHorizontal: spacing[32],
          borderRadius: radii.cta,
          backgroundColor: colors.ink,
          justifyContent: 'center',
        }}
      >
        <Text style={[fontStyle(fontSize.title, 700), { color: colors.surface }]}>Ver resumen</Text>
      </Pressable>
    </Animated.View>
  );
}
