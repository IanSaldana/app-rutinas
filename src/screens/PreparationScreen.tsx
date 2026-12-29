import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronLeftIcon, ICON_COLORS } from '@/src/components/ui/Icons';
import { IllustrationSilhouette } from '@/src/components/ui/IllustrationSilhouette';
import { getRoutineWithItems, listExercises, listSessions, markRoutineStarted } from '@/src/data/db/repositories';
import { formatDuration } from '@/src/domain/defaults';
import {
  cloneRoutineToEditor,
  computeRoutineDurationSec,
  findLastNote,
  formatNoteTitle,
} from '@/src/domain/rutinas';
import type { Exercise, RoutineWithItems, Session } from '@/src/domain/types';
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
  const params = useLocalSearchParams<{ id?: string | string[]; continue?: string | string[] }>();
  const routeId = typeof params.id === 'string' ? params.id : undefined;
  const isContinue = params.continue === '1';
  const { colors } = useTheme();

  const [routine, setRoutine] = useState<RoutineWithItems | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      routeId ? getRoutineWithItems(db, routeId) : null,
      listExercises(db),
      listSessions(db),
    ]).then(([found, catalogue, history]) => {
      if (!active) return;
      setRoutine(found);
      setExercises(catalogue);
      setSessions(history);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [db, routeId]);

  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const durationSec = routine ? computeRoutineDurationSec(cloneRoutineToEditor(routine)) : 0;
  const lastNote = routine ? findLastNote(sessions, routine.id) : null;
  const actionLabel = isContinue ? 'Continuar rutina' : 'Iniciar rutina';

  const start = async () => {
    if (!routine) return;
    await markRoutineStarted(db, routine.id, new Date().toISOString());
    Alert.alert(actionLabel, 'El reproductor de entrenamiento estará disponible en la Fase 3.', [
      { text: 'Entendido', onPress: () => router.back() },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: spacing[16] }}>
        <View
          style={{
            minHeight: layout.prepHeaderHeight,
            backgroundColor: palette.ink,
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
                color={palette.surface}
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
              width: layout.prepTitleWidth + spacing[24],
            }}
          >
            <Text
              style={[typography.title, { lineHeight: layout.prepTitleLineHeight, color: palette.surface }]}
              accessibilityRole="header"
              numberOfLines={3}
            >
              {routine?.name ?? 'Preparación'}
            </Text>
            {routine && (
              <Text style={[fontStyle(fontSize.base), { color: palette.steel, marginTop: spacing[10] }]}>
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
              <Text style={[fontStyle(fontSize.sm, 700), { color: palette.ink }]}>{formatNoteTitle(lastNote.at)}</Text>
              <Text
                style={[
                  fontStyle(fontSize.base, 400, 100, { lineHeight: layout.noteLineHeight }),
                  { color: palette.ink, marginTop: spacing[4] },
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

          {loaded && !routine && (
            <Text style={[fontStyle(fontSize.base), { color: colors.inkSoft }]}>No se encontró la rutina.</Text>
          )}
        </View>
      </ScrollView>

      {routine && (
        <SafeAreaView edges={['bottom']}>
          <View style={{ paddingHorizontal: layout.screenPadding, paddingBottom: spacing[12] }}>
            <Pressable
              onPress={() => void start()}
              accessibilityRole="button"
              style={{
                minHeight: geometry.buttonHeight,
                borderRadius: radii.cta,
                backgroundColor: palette.amber,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.cta, { color: palette.ink }]}>{actionLabel}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}
