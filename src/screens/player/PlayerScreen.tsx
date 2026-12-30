import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, { FadeInRight, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountdownOverlay, FinishedOverlay } from '@/src/components/player/PlayerOverlays';
import { TimerRing } from '@/src/components/player/TimerRing';
import { CloseIcon, NextIcon, PauseResumeIcon, PreviousIcon } from '@/src/components/ui/Icons';
import { IllustrationSilhouette } from '@/src/components/ui/IllustrationSilhouette';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { sessionTotals } from '@/src/domain/player/machine';
import { getPlayerView } from '@/src/domain/player/view';
import { lockLandscape } from '@/src/services/orientation';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors,
  fontSize,
  fontStyle,
  geometry,
  layout,
  motion,
  phaseThemes,
  radii,
  spacing,
  typography,
} from '@/src/theme/tokens';
import { usePlayerSession } from './usePlayerSession';

function useDimmedControls(paused: boolean) {
  const [idle, setIdle] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wake = useCallback(() => {
    setIdle(false);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setIdle(true), motion.controlsIdle);
  }, []);

  useEffect(() => {
    wake();
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      subscription.remove();
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, [wake]);

  return { dimmed: idle && !paused && !screenReader, wake };
}

export function PlayerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { reducedMotion } = useTheme();
  const params = useLocalSearchParams<{ id?: string; continue?: string }>();
  const { state, stateRef, exercises, failed, dispatch, flush, saveSession } = usePlayerSession(
    params.id,
    params.continue === '1',
  );
  const [illustrationBox, setIllustrationBox] = useState({ width: 0, height: 0 });
  const [ringBox, setRingBox] = useState({ width: 0, height: 0 });
  const [savingSession, setSavingSession] = useState(false);

  useKeepAwake();
  useEffect(() => lockLandscape(), []);

  const paused = state?.status === 'paused';
  const { dimmed, wake } = useDimmedControls(paused);
  const view = state ? getPlayerView(state) : null;
  const theme = phaseThemes[view?.phase ?? 'work'];
  const exercise = view ? exercises.get(view.segment.exerciseId) : undefined;
  const name = exercise?.name ?? 'Ejercicio';
  const nextImage = view?.nextExerciseId ? exercises.get(view.nextExerciseId)?.imageUri : null;

  useEffect(() => {
    if (nextImage) Image.prefetch(nextImage).catch(() => {});
  }, [nextImage]);

  const announcement =
    state && view && state.status !== 'finished'
      ? view.segment.kind === 'countdown'
        ? `${Math.max(1, view.seconds)}`
        : `${view.label}. ${view.segment.kind === 'rest' ? 'Siguiente: ' : ''}${name}`
      : null;

  useEffect(() => {
    if (announcement) AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);

  const sideSwitch = view?.sideSwitch ?? false;
  useEffect(() => {
    if (sideSwitch) AccessibilityInfo.announceForAccessibility('Cambia de lado');
  }, [sideSwitch]);

  const leave = useCallback(() => {
    dispatch('exit');
    const nothingDone = !stateRef.current || sessionTotals(stateRef.current).workMs === 0;
    async function saveAndClose() {
      try {
        if (!nothingDone) await saveSession();
        await flush();
        router.dismissAll();
      } catch (error) {
        console.warn('No se pudo guardar la sesión incompleta', error);
        Alert.alert(
          'No se pudo guardar',
          'La sesión incompleta no quedó en el historial.',
          [
            { text: 'Reintentar', onPress: () => void saveAndClose() },
            {
              text: 'Salir sin guardar',
              style: 'destructive',
              onPress: () => router.dismissAll(),
            },
          ],
        );
      }
    }
    void saveAndClose();
  }, [dispatch, flush, router, saveSession, stateRef]);

  const confirmExit = useCallback(() => {
    const wasRunning = stateRef.current?.status === 'running';
    dispatch('pause');
    const nothingDone = !stateRef.current || sessionTotals(stateRef.current).workMs === 0;
    Alert.alert(
      '¿Salir de la rutina?',
      nothingDone
        ? 'Todavía no hay progreso, así que no se guardará en el historial.'
        : 'La sesión se guardará en el historial como incompleta.',
      [
        {
          text: 'Seguir',
          style: 'cancel',
          onPress: () => {
            if (wasRunning) dispatch('resume');
          },
        },
        { text: 'Salir', style: 'destructive', onPress: () => void leave() },
      ],
      { cancelable: false },
    );
  }, [dispatch, leave, stateRef]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!stateRef.current) router.dismissAll();
      else if (stateRef.current.status === 'finished') return true;
      else confirmExit();
      return true;
    });
    return () => subscription.remove();
  }, [confirmExit, router, stateRef]);

  const fade = reducedMotion ? 0 : motion.phase;
  const backgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: withTiming(theme.bg, { duration: fade }),
  }));
  const panelStyle = useAnimatedStyle(() => ({
    backgroundColor: withTiming(theme.panel, { duration: fade }),
  }));
  const controlsStyle = useAnimatedStyle(() => ({
    opacity: withTiming(dimmed ? layout.playerDimOpacity : 1, { duration: motion.normal }),
  }));

  const paddingX = Math.max(layout.playerPaddingX, insets.left, insets.right);

  if (!state || !view) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.ink,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing[16],
        }}
      >
        <StatusBar hidden />
        {failed && (
          <>
            <Text style={[fontStyle(fontSize.lg, 600), { color: colors.surface }]}>
              No se pudo iniciar la rutina.
            </Text>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              style={{
                minHeight: geometry.touchMin,
                justifyContent: 'center',
                paddingHorizontal: spacing[24],
                borderRadius: radii.pill,
                backgroundColor: colors.amber,
              }}
            >
              <Text style={[typography.bodyBold, { color: colors.ink }]}>Volver</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  const vertical = height > width;
  const controlsSpace = layout.playerPause + spacing[16];
  const ringSize = Math.max(
    0,
    Math.min(geometry.ringSize, ringBox.height, ringBox.width - controlsSpace),
  );
  const illustrationSize = Math.max(
    0,
    Math.min(layout.playerIllustration, illustrationBox.width, illustrationBox.height),
  );
  const measure = (set: typeof setRingBox) => (event: LayoutChangeEvent) => {
    const { width: boxWidth, height: boxHeight } = event.nativeEvent.layout;
    set({ width: boxWidth, height: boxHeight });
  };

  const showSummary = async () => {
    if (savingSession) return;
    setSavingSession(true);
    try {
      const session = await saveSession();
      router.replace({ pathname: '/resumen', params: { sessionId: session.id } });
    } catch (error) {
      console.warn('No se pudo guardar la sesión', error);
      Alert.alert('No se pudo guardar', 'La sesión no quedó en el historial. Inténtalo de nuevo.');
      setSavingSession(false);
    }
  };

  const roundButton = {
    width: layout.playerControl,
    height: layout.playerControl,
    borderRadius: layout.playerControl / 2,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  const isCountdown = view.segment.kind === 'countdown';
  const covered = isCountdown || state.status === 'finished';
  const slideIn = reducedMotion
    ? undefined
    : FadeInRight.duration(motion.phase).withInitialValues({
        transform: [{ translateX: layout.playerSlide }],
      });
  const progressText = `Ejercicio ${view.exerciseNumber} de ${view.exerciseCount}, vuelta ${view.round} de ${view.rounds}`;

  return (
    <Animated.View style={[{ flex: 1 }, backgroundStyle]} onTouchStart={wake}>
      <StatusBar hidden />
      <View
        accessibilityElementsHidden={covered}
        importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
        style={{
          flex: 1,
          paddingHorizontal: paddingX,
          paddingTop: Math.max(layout.playerPaddingTop, insets.top),
          paddingBottom: Math.max(layout.playerPaddingBottom, insets.bottom),
          gap: spacing[10],
        }}
      >
        <View
          style={{
            minHeight: layout.playerHeaderHeight,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing[24],
          }}
        >
          <Animated.Text
            key={state.index}
            entering={slideIn}
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={layout.playerMaxFontScale}
            style={[typography.title, { flex: 1, color: theme.fg }]}
          >
            {view.segment.kind === 'rest' ? `Siguiente: ${name}` : name}
          </Animated.Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[16] }}>
            {!vertical && (
              <Text
                maxFontSizeMultiplier={layout.playerMaxFontScale}
                style={[fontStyle(fontSize.base), { color: theme.fg }]}
              >
                {progressText}
              </Text>
            )}
            <Animated.View style={controlsStyle}>
              <Pressable
                onPress={confirmExit}
                accessibilityRole="button"
                accessibilityLabel="Salir de la rutina"
                style={{
                  width: geometry.touchMin,
                  height: geometry.touchMin,
                  borderRadius: radii.pill,
                  backgroundColor: theme.panel,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloseIcon color={theme.fg} />
              </Pressable>
            </Animated.View>
          </View>
        </View>
        {vertical && (
          <Text style={[fontStyle(fontSize.base), { color: theme.fg }]}>{progressText}</Text>
        )}

        <View style={{ flex: 1, flexDirection: vertical ? 'column' : 'row', gap: spacing[24] }}>
          <Animated.View
            style={[{ flex: 1, borderRadius: radii.button, overflow: 'hidden' }, panelStyle]}
          >
            <Animated.View
              key={state.index}
              entering={slideIn}
              accessible
              accessibilityRole="image"
              accessibilityLabel={name}
              onLayout={measure(setIllustrationBox)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
            >
              {exercise?.imageUri ? (
                <Image
                  source={{ uri: exercise.imageUri }}
                  contentFit="cover"
                  style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
                />
              ) : (
                <IllustrationSilhouette
                  illustrationKey={exercise?.illustrationKey ?? 'sentadilla'}
                  size={illustrationSize}
                  color={theme.fg}
                  floorColor={theme.track}
                />
              )}
            </Animated.View>
            {view.sideSwitch && (
              <View
                accessibilityLiveRegion="polite"
                style={{
                  position: 'absolute',
                  left: spacing[16],
                  top: spacing[16],
                  backgroundColor: theme.fg,
                  paddingVertical: spacing[8],
                  paddingHorizontal: spacing[14],
                  borderRadius: radii.pillSm,
                }}
              >
                <Text style={[typography.bodyBold, { color: theme.bg }]}>Cambia de lado</Text>
              </View>
            )}
          </Animated.View>

          <View
            onLayout={measure(setRingBox)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing[16],
            }}
          >
            <TimerRing
              size={ringSize}
              timer={state.timer}
              segmentIndex={state.index}
              seconds={view.seconds}
              label={view.label}
              theme={theme}
              reducedMotion={reducedMotion}
            />
            <Animated.View style={[{ alignItems: 'center', gap: spacing[12] }, controlsStyle]}>
              <PressableScale
                onPress={() => dispatch('previous')}
                accessibilityRole="button"
                accessibilityLabel="Ejercicio anterior"
                style={[roundButton, { backgroundColor: theme.panel }]}
              >
                <PreviousIcon color={theme.fg} />
              </PressableScale>
              <PressableScale
                onPress={() => dispatch(paused ? 'resume' : 'pause')}
                accessibilityRole="button"
                accessibilityLabel={paused ? 'Reanudar' : 'Pausar'}
                style={[
                  roundButton,
                  {
                    width: layout.playerPause,
                    height: layout.playerPause,
                    borderRadius: radii.round,
                    backgroundColor: theme.fg,
                  },
                ]}
              >
                <PauseResumeIcon color={theme.bg} paused={paused} />
              </PressableScale>
              <PressableScale
                onPress={() => dispatch('next')}
                accessibilityRole="button"
                accessibilityLabel="Siguiente"
                style={[roundButton, { backgroundColor: theme.panel }]}
              >
                <NextIcon color={theme.fg} />
              </PressableScale>
            </Animated.View>
          </View>
        </View>

        <View
          style={{
            minHeight: layout.playerFooterHeight,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing[16],
          }}
        >
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`${view.workDone} de ${view.workTotal} ejercicios superados`}
            style={{ flex: 1, flexDirection: 'row', gap: layout.playerBarGap }}
          >
            {view.workTotal <= layout.playerMaxSegments ? (
              Array.from({ length: view.workTotal }, (_, index) => (
                <View
                  key={index}
                  style={{
                    flex: 1,
                    height: layout.playerBarHeight,
                    borderRadius: layout.playerBarRadius,
                    backgroundColor:
                      index < view.workDone
                        ? theme.fg
                        : index === view.workCurrent
                          ? theme.ring
                          : theme.track,
                  }}
                />
              ))
            ) : (
              <View
                style={{
                  flex: 1,
                  height: layout.playerBarHeight,
                  borderRadius: layout.playerBarRadius,
                  backgroundColor: theme.track,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${(view.workDone / view.workTotal) * 100}%`,
                    height: '100%',
                    backgroundColor: theme.fg,
                  }}
                />
              </View>
            )}
          </View>
          {view.segment.kind === 'rest' && (
            <Animated.View style={controlsStyle}>
              <Pressable
                onPress={() => dispatch('addRest')}
                accessibilityRole="button"
                accessibilityLabel="Sumar 10 segundos al descanso"
                style={{
                  minHeight: geometry.touchMin,
                  paddingHorizontal: spacing[18],
                  borderRadius: radii.pill,
                  backgroundColor: theme.fg,
                  justifyContent: 'center',
                }}
              >
                <Text
                  maxFontSizeMultiplier={layout.playerMaxFontScale}
                  style={[typography.bodyBold, { color: theme.bg }]}
                >
                  Sumar 10 s
                </Text>
              </Pressable>
            </Animated.View>
          )}
        </View>
      </View>

      {isCountdown && state.status !== 'finished' && (
        <CountdownOverlay
          seconds={view.seconds}
          exerciseName={name}
          paused={paused}
          onPause={() => dispatch('pause')}
          onResume={() => dispatch('resume')}
          onExit={confirmExit}
          paddingX={paddingX}
        />
      )}
      {state.status === 'finished' && !state.endedEarly && (
        <FinishedOverlay onSummary={showSummary} />
      )}
    </Animated.View>
  );
}
