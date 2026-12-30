import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Reanimated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { PressableScale } from '@/src/components/ui/PressableScale';
import { getSession, updateSessionFeedback } from '@/src/data/db/repositories';
import { formatDuration } from '@/src/domain/defaults';
import { plannedExerciseCount } from '@/src/domain/sessions';
import type { Session } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors as palette,
  fontSize,
  fontStyle,
  geometry,
  layout,
  motion,
  radii,
  spacing,
  stroke,
  tabular,
  typography,
} from '@/src/theme/tokens';

function RatingStar({
  selected,
  index,
  reducedMotion,
  onPress,
}: {
  selected: boolean;
  index: number;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const rest = selected ? 1 : layout.ratingStarRest;
  const scale = useRef(new Animated.Value(rest)).current;

  useEffect(() => {
    if (reducedMotion) {
      scale.setValue(rest);
      return;
    }
    Animated.timing(scale, {
      toValue: rest,
      duration: motion.star,
      delay: index * motion.starStagger,
      useNativeDriver: true,
    }).start();
  }, [index, reducedMotion, rest, scale]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${index + 1} ${index === 0 ? 'estrella' : 'estrellas'}`}
      accessibilityState={{ selected }}
      style={{
        width: spacing[60],
        height: spacing[60],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Svg width={layout.starSize} height={layout.starSize} viewBox="0 0 24 24" aria-hidden>
          <Path
            d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"
            fill={selected ? palette.amber : colors.surface}
            stroke={selected ? colors.ink : colors.inkSoft}
            strokeWidth={stroke.star}
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

export function SummaryScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, reducedMotion } = useTheme();
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!sessionId) {
      setError('No se encontró la sesión.');
      setLoading(false);
      return () => {
        active = false;
      };
    }
    setLoading(true);
    getSession(db, sessionId)
      .then((found) => {
        if (!active) return;
        setSession(found);
        setRating(found?.rating ?? 0);
        setNote(found?.note ?? '');
        if (!found) setError('No se encontró la sesión.');
        else setError(null);
      })
      .catch((cause: unknown) => {
        console.warn('No se pudo cargar el resumen', cause);
        if (active) setError('No se pudo cargar el resumen de la sesión.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [db, sessionId]);

  const save = async () => {
    if (!session || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateSessionFeedback(db, session.id, rating || null, note.trim() || null);
      router.replace('/(tabs)/historial');
    } catch (cause) {
      console.warn('No se pudo guardar la calificación', cause);
      setError('No se pudo guardar la calificación. Vuelve a intentarlo.');
      setSaving(false);
    }
  };

  if (loading || !session) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding }}>
          <Text style={[typography.body, { color: colors.ink }]}>{error ?? 'Cargando resumen…'}</Text>
          {error && (
            <Pressable
              onPress={() => router.replace('/(tabs)/historial')}
              accessibilityRole="button"
              style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[typography.bodyBold, { color: colors.ink }]}>Ir al historial</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const plannedCount = plannedExerciseCount(session);
  const openSettings = async () => {
    try {
      await updateSessionFeedback(db, session.id, rating || null, note.trim() || null);
    } catch (cause) {
      console.warn('No se pudo guardar el borrador de la calificación', cause);
    }
    router.push('/(tabs)/ajustes');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <StatusBar style="dark" />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            backgroundColor: palette.amber,
            paddingHorizontal: layout.screenPadding,
            paddingTop: insets.top + spacing[20],
            paddingBottom: spacing[26],
            borderBottomLeftRadius: radii.header,
            borderBottomRightRadius: radii.header,
          }}
        >
          <Text
            accessibilityRole="header"
            style={[fontStyle(fontSize.title, 600), { color: palette.ink }]}
          >
            {session.incomplete ? `Sesión incompleta: ${session.routineName}` : `Terminaste ${session.routineName}`}
          </Text>
          <Reanimated.Text
            entering={ZoomIn.duration(motion.celebration)}
            style={[typography.result, { color: palette.ink, marginTop: spacing[14] }]}
          >
            {formatDuration(session.totalSec)}
          </Reanimated.Text>
          <View
            accessible
            accessibilityLabel={`${formatDuration(session.workSec)} de trabajo y ${formatDuration(session.restSec)} de descanso`}
            style={{
              height: spacing[14],
              flexDirection: 'row',
              marginTop: spacing[18],
              overflow: 'hidden',
              borderRadius: radii.pillSm,
            }}
          >
            <View
              style={{
                flex: Math.max(1, session.workSec),
                backgroundColor: palette.ink,
              }}
            />
            <View
              style={{
                flex: Math.max(1, session.restSec),
                backgroundColor: palette.surface,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing[10] }}>
            <Text style={[typography.body, { color: palette.ink }]}>
              <Text style={typography.bodyBold}>{formatDuration(session.workSec)}</Text> de trabajo
            </Text>
            <Text style={[typography.body, { color: palette.ink }]}>
              <Text style={typography.bodyBold}>{formatDuration(session.restSec)}</Text> de descanso
            </Text>
          </View>
        </View>

        <Reanimated.View
          entering={FadeInDown.duration(motion.celebration).delay(motion.fast)}
          style={{ paddingHorizontal: layout.screenPadding, paddingTop: spacing[22], gap: spacing[22] }}
        >
          <View style={{ flexDirection: 'row', gap: spacing[16] }}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.stat, { color: colors.ink }]}>
                {session.calories === null ? '— kcal' : `${session.calories} kcal`}
              </Text>
              {session.calories === null ? (
                <Pressable
                  onPress={() => void openSettings()}
                  accessibilityRole="button"
                  style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
                >
                  <Text style={[typography.label, { color: colors.inkSoft }]}>
                    Ingresa tu peso en Ajustes para estimar próximas sesiones.
                  </Text>
                </Pressable>
              ) : (
                <Text style={[typography.label, { color: colors.inkSoft, marginTop: spacing[4] }]}>
                  Aproximado, según tu peso y la intensidad.
                </Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.stat, { color: colors.ink }]}>
                {session.completedCount} de {plannedCount}
              </Text>
              <Text style={[typography.label, { color: colors.inkSoft, marginTop: spacing[4] }]}>
                Ejercicios completados
                {session.skippedCount > 0 ? ` · ${session.skippedCount} omitidos` : ''}
              </Text>
            </View>
          </View>

          <View style={{ gap: spacing[4] }}>
            <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
              ¿Qué te pareció la rutina?
            </Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -spacing[6] }}>
              {[1, 2, 3, 4, 5].map((value) => (
                <RatingStar
                  key={value}
                  index={value - 1}
                  selected={value <= rating}
                  reducedMotion={reducedMotion}
                  onPress={() => setRating(value)}
                />
              ))}
            </View>
          </View>

          <View>
            <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
              Nota para la próxima vez
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={500}
              textAlignVertical="top"
              accessibilityLabel="Nota para la próxima vez"
              placeholder="Escribe un recordatorio para tu próxima sesión."
              placeholderTextColor={colors.inkSoft}
              style={[
                fontStyle(fontSize.base, 400, 100, { lineHeight: layout.noteLineHeight }),
                {
                  minHeight: layout.summaryNoteHeight,
                  marginTop: spacing[10],
                  borderRadius: radii.noteCorner,
                  borderTopRightRadius: radii.tile,
                  borderBottomRightRadius: radii.tile,
                  borderBottomLeftRadius: radii.tile,
                  backgroundColor: colors.surface,
                  color: colors.ink,
                  padding: spacing[14],
                },
              ]}
            />
          </View>
          {error && (
            <Text accessibilityRole="alert" style={[typography.label, { color: colors.ink }]}>
              {error}
            </Text>
          )}
        </Reanimated.View>

        <View
          style={{
            marginTop: 'auto',
            paddingHorizontal: layout.screenPadding,
            paddingTop: spacing[16],
            paddingBottom: Math.max(insets.bottom, spacing[12]),
          }}
        >
          <PressableScale
            onPress={() => void save()}
            disabled={saving}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving }}
            style={{
              minHeight: geometry.buttonHeight,
              borderRadius: radii.cta,
              backgroundColor: colors.brand,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: saving ? layout.disabledOpacity : 1,
            }}
          >
            <Text style={[typography.cta, { color: colors.onBrand }]}>
              {saving ? 'Guardando…' : 'Guardar sesión'}
            </Text>
          </PressableScale>
        </View>
      </ScrollView>
    </View>
  );
}
