import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronLeftIcon, ICON_COLORS } from '@/src/components/ui/Icons';
import { IllustrationSilhouette } from '@/src/components/ui/IllustrationSilhouette';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { StateMessage } from '@/src/components/ui/StateMessage';
import {
  clearCheckpoint,
  getCheckpoint,
  getRoutineWithItems,
  listExercises,
  listSessions,
  markRoutineStarted,
} from '@/src/data/db/repositories';
import { formatDuration } from '@/src/domain/defaults';
import { restorePlayer } from '@/src/domain/player/checkpoint';
import {
  cloneRoutineToEditor,
  computeRoutineDurationSec,
  findLastNote,
  formatNoteTitle,
} from '@/src/domain/rutinas';
import type { Exercise, RoutineWithItems, Session } from '@/src/domain/types';
import { requestNotificationPermission } from '@/src/services/notifications';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors as palette,
  fontStyle,
  fontSize,
  geometry,
  layout,
  radii,
  spacing,
  stroke,
  tabular,
  typography,
} from '@/src/theme/tokens';

const MUSIC_SERVICES = ['Spotify', 'Apple Music', 'YouTube Music'];

export function PreparationScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const routeId = typeof params.id === 'string' ? params.id : undefined;
  const { colors } = useTheme();

  const [routine, setRoutine] = useState<RoutineWithItems | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [canContinue, setCanContinue] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const { fontScale } = useWindowDimensions();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoadFailed(false);
      Promise.all([
        routeId ? getRoutineWithItems(db, routeId) : null,
        listExercises(db),
        listSessions(db),
        routeId ? getCheckpoint(db, routeId) : null,
      ])
        .then(([found, catalogue, history, checkpoint]) => {
          if (!active) return;
          setRoutine(found);
          setExercises(catalogue);
          setSessions(history);
          setCanContinue(checkpoint !== null && restorePlayer(checkpoint) !== null);
          setLoaded(true);
        })
        .catch((error) => {
          console.warn('No se pudo cargar la rutina', error);
          if (active) setLoadFailed(true);
        });
      return () => {
        active = false;
      };
    }, [db, routeId, reload]),
  );

  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const durationSec = routine ? computeRoutineDurationSec(cloneRoutineToEditor(routine)) : 0;
  const lastNote = routine ? findLastNote(sessions, routine.id) : null;

  const start = async (resume: boolean) => {
    if (!routine) return;
    if (!resume) {
      await clearCheckpoint(db, routine.id);
      await markRoutineStarted(db, routine.id, new Date().toISOString());
    }
    await requestNotificationPermission().catch((error) => console.warn('Sin permiso de avisos', error));
    router.push({
      pathname: '/reproductor',
      params: resume ? { id: routine.id, continue: '1' } : { id: routine.id },
    });
  };

  const startSafely = (resume: boolean) => {
    start(resume).catch((error) => {
      console.warn('No se pudo iniciar la rutina', error);
      Alert.alert('No se pudo iniciar la rutina', 'Vuelve a intentarlo.');
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <StatusBar style="light" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing[16] }}>
        <View
          style={{
            minHeight: layout.prepHeaderHeight,
            backgroundColor: colors.brand,
            borderBottomLeftRadius: radii.header,
            borderBottomRightRadius: radii.header,
            justifyContent: 'space-between',
            paddingTop: insets.top,
            overflow: 'hidden',
          }}
        >
          {routine && (
            <View style={{ position: 'absolute', right: -spacing[10], bottom: 0 }}>
              <IllustrationSilhouette
                illustrationKey={routine.iconKey}
                size={layout.prepIllustration}
                color={colors.onBrand}
              />
            </View>
          )}
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={{
              marginLeft: spacing[14],
              width: geometry.touchMin,
              height: geometry.touchMin,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeftIcon color={ICON_COLORS.white} />
          </Pressable>
          <View
            style={{
              paddingLeft: spacing[24],
              paddingBottom: spacing[26],
              width: fontScale > layout.largeTextScale ? '100%' : layout.prepTitleWidth,
            }}
          >
            <Text
              style={[typography.title, { lineHeight: layout.prepTitleLineHeight, color: colors.onBrand }]}
              accessibilityRole="header"
              numberOfLines={3}
            >
              {routine?.name ?? 'Preparación'}
            </Text>
            {routine && (
              <Text style={[fontStyle(fontSize.base), { color: colors.onBrandMuted, marginTop: spacing[10] }]}>
                {formatDuration(durationSec)} en {routine.rounds} {routine.rounds === 1 ? 'vuelta' : 'vueltas'}
              </Text>
            )}
          </View>
        </View>

        <View style={{ paddingHorizontal: layout.screenPadding, paddingTop: spacing[20], gap: spacing[16] }}>
          {lastNote && (
            <View
              style={{
                backgroundColor: colors.amberSoft,
                borderRadius: radii.tile,
                borderTopLeftRadius: radii.noteCorner,
                paddingVertical: spacing[14],
                paddingHorizontal: spacing[16],
              }}
            >
              <Text style={[fontStyle(fontSize.sm, 700), { color: colors.onAccent }]}>{formatNoteTitle(lastNote.at)}</Text>
              <Text
                style={[
                  fontStyle(fontSize.base, 400, 100, { lineHeight: layout.noteLineHeight }),
                  { color: colors.onAccent, marginTop: spacing[4] },
                ]}
              >
                {lastNote.note}
              </Text>
            </View>
          )}

          {routine && (
            <>
              <View>
                {routine.items.map((item) => (
                  <View
                    key={item.id}
                    accessible
                    style={{
                      minHeight: layout.prepRowHeight,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: spacing[12],
                      borderBottomWidth: stroke.divider,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]}>
                      {byId.get(item.exerciseId)?.name ?? 'Ejercicio'}
                    </Text>
                    <Text style={[fontStyle(fontSize.base), tabular, { color: colors.inkSoft }]}>
                      {formatDuration(item.workSecOverride ?? routine.workSec)}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={{ gap: spacing[8] }}>
                <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft }]}>Música</Text>
                <View style={{ flexDirection: 'row', gap: spacing[8] }}>
                  {MUSIC_SERVICES.map((service) => (
                    <View
                      key={service}
                      accessible
                      accessibilityRole="button"
                      accessibilityState={{ disabled: true }}
                      style={{
                        flex: 1,
                        minHeight: layout.musicButtonHeight,
                        borderRadius: radii.lg,
                        backgroundColor: colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingHorizontal: spacing[4],
                      }}
                    >
                      <Text style={[fontStyle(fontSize.sm, 600), { color: colors.inkSoft, textAlign: 'center' }]}>
                        {service}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft }]}>
                  La música estará disponible más adelante.
                </Text>
              </View>
            </>
          )}

          {loadFailed && (
            <StateMessage
              alert
              message="No se pudo cargar la rutina."
              actionLabel="Reintentar"
              onAction={() => setReload((value) => value + 1)}
            />
          )}

          {loaded && !routine && (
            <StateMessage
              message="No se encontró la rutina."
              actionLabel="Volver a tus rutinas"
              onAction={() => router.dismissAll()}
            />
          )}

          {routine && routine.items.length === 0 && (
            <StateMessage
              message="Esta rutina todavía no tiene ejercicios."
              actionLabel="Agregar ejercicios"
              onAction={() => router.push({ pathname: '/editor', params: { id: routine.id } })}
            />
          )}
        </View>
      </ScrollView>

      {routine && routine.items.length > 0 && (
        <SafeAreaView edges={['bottom']}>
          <View style={{ paddingHorizontal: layout.screenPadding, paddingBottom: spacing[12], gap: spacing[8] }}>
            <PressableScale
              onPress={() => startSafely(canContinue)}
              accessibilityRole="button"
              style={{
                minHeight: geometry.buttonHeight,
                borderRadius: radii.cta,
                backgroundColor: palette.amber,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.cta, { color: colors.onAccent }]}>
                {canContinue ? 'Continuar rutina' : 'Iniciar rutina'}
              </Text>
            </PressableScale>
            {canContinue && (
              <PressableScale
                onPress={() => startSafely(false)}
                accessibilityRole="button"
                style={{ minHeight: geometry.touchMin, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={[typography.bodyBold, { color: colors.ink }]}>Empezar de nuevo</Text>
              </PressableScale>
            )}
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}
