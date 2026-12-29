import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseVisual } from '@/src/components/ui/ExerciseVisual';
import { MoreIcon, PlayIcon, PlusIcon, SearchIcon } from '@/src/components/ui/Icons';
import { IllustrationSilhouette } from '@/src/components/ui/IllustrationSilhouette';
import { restoreExampleRoutines } from '@/src/data/db/client';
import {
  deleteRoutine,
  getCheckpoint,
  getProfile,
  listExercises,
  listRoutineItems,
  listRoutines,
  listSessions,
  upsertCheckpoint,
  upsertRoutine,
} from '@/src/data/db/repositories';
import { shareRoutine } from '@/src/data/shareRoutine';
import {
  buildRoutineSummaries,
  buildWeeklySummary,
  cloneRoutineToEditor,
  duplicateEditorRoutine,
  formatMinutes,
  formatRelativeDay,
  splitHomeRoutines,
  thumbnailColorKey,
  toItemInputs,
} from '@/src/domain/rutinas';
import type { RoutineSort, RoutineSummary } from '@/src/domain/rutinas';
import type { Profile, RoutineWithItems, Session, SessionCheckpoint } from '@/src/domain/types';
import { useUiStore } from '@/src/state/uiStore';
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
  typography,
} from '@/src/theme/tokens';

const SORT_OPTIONS: { key: RoutineSort; label: string }[] = [
  { key: 'recent', label: 'Recientes' },
  { key: 'favorites', label: 'Favoritas' },
  { key: 'duration', label: 'Duración' },
];

type UndoEntry = {
  routine: RoutineWithItems;
  checkpoint: SessionCheckpoint | null;
};

function routineDetails(summary: RoutineSummary): string {
  return [
    summary.lastUsedAt ? `Última vez: ${formatRelativeDay(summary.lastUsedAt)}` : null,
    summary.averageRating !== null ? `★ ${summary.averageRating.toLocaleString('es-ES')}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function HomeScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useTheme();
  const homeQuery = useUiStore((state) => state.homeQuery);
  const homeSort = useUiStore((state) => state.homeSort);
  const setHomeQuery = useUiStore((state) => state.setHomeQuery);
  const setHomeSort = useUiStore((state) => state.setHomeSort);

  const [routines, setRoutines] = useState<RoutineWithItems[] | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [interrupted, setInterrupted] = useState<RoutineWithItems | null>(null);
  const [undo, setUndo] = useState<UndoEntry | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    const [routineRows, sessionRows, currentProfile] = await Promise.all([
      listRoutines(db),
      listSessions(db),
      getProfile(db),
    ]);
    const withItems = await Promise.all(
      routineRows.map(async (routine) => ({
        ...routine,
        items: await listRoutineItems(db, routine.id),
      })),
    );
    let active: RoutineWithItems | null = null;
    for (const routine of withItems) {
      if (await getCheckpoint(db, routine.id)) {
        active = routine;
        break;
      }
    }
    setRoutines(withItems);
    setSessions(sessionRows);
    setProfile(currentProfile);
    setInterrupted(active);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    },
    [],
  );

  const { featured, list } = splitHomeRoutines(
    buildRoutineSummaries(routines ?? [], sessions),
    homeSort,
    homeQuery,
  );
  const weekly = buildWeeklySummary(sessions, profile ?? { weeklyGoal: 4 });
  const hasAny = (routines?.length ?? 0) > 0;
  const streak =
    weekly.streakWeeks === 0
      ? ''
      : ` · Racha: ${weekly.streakWeeks} ${weekly.streakWeeks === 1 ? 'semana' : 'semanas'}`;

  const edit = (id: string) => router.push({ pathname: '/editor', params: { id } });
  const start = (id: string) => router.push({ pathname: '/preparacion', params: { id } });

  const duplicate = async (routine: RoutineWithItems) => {
    const copy = duplicateEditorRoutine(cloneRoutineToEditor(routine), `rutina-${Date.now()}`);
    await upsertRoutine(
      db,
      { ...copy, musicService: routine.musicService, musicPlaylist: routine.musicPlaylist, lastStartedAt: null },
      toItemInputs(copy.items),
    );
    await load();
  };

  const toggleFavorite = async (routine: RoutineWithItems) => {
    await upsertRoutine(db, { ...routine, favorite: !routine.favorite }, toItemInputs(routine.items));
    await load();
  };

  const exportRoutine = async (routine: RoutineWithItems) => {
    await shareRoutine(routine, await listExercises(db));
  };

  const remove = async (routine: RoutineWithItems) => {
    const checkpoint = await getCheckpoint(db, routine.id);
    await deleteRoutine(db, routine.id);
    setUndo({ routine, checkpoint });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), layout.undoDurationMs);
    await load();
  };

  const undoDelete = async () => {
    if (!undo) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo(null);
    await upsertRoutine(db, undo.routine, toItemInputs(undo.routine.items));
    if (undo.checkpoint) await upsertCheckpoint(db, undo.checkpoint);
    await load();
  };

  const restoreExamples = async () => {
    await restoreExampleRoutines(db);
    await load();
  };

  const openActions = (id: string) => {
    const routine = routines?.find((item) => item.id === id);
    if (!routine) return;
    Alert.alert(routine.name, undefined, [
      { text: 'Editar', onPress: () => edit(id) },
      { text: 'Duplicar', onPress: () => void duplicate(routine) },
      {
        text: routine.favorite ? 'Quitar favorita' : 'Marcar favorita',
        onPress: () => void toggleFavorite(routine),
      },
      { text: 'Exportar', onPress: () => void exportRoutine(routine) },
      { text: 'Eliminar', style: 'destructive', onPress: () => void remove(routine) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: layout.screenPadding,
          paddingTop: layout.contentTop,
          paddingBottom: layout.libraryBottomPadding,
          gap: spacing[20],
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[typography.title, { color: colors.ink, flexShrink: 1 }]} accessibilityRole="header">
            Tus rutinas
          </Text>
          <Pressable
            onPress={() => router.push('/editor')}
            accessibilityRole="button"
            accessibilityLabel="Crear rutina"
            style={{
              width: layout.addButton,
              height: layout.addButton,
              borderRadius: layout.addButton / 2,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PlusIcon color={colors.surface} />
          </Pressable>
        </View>

        {interrupted && (
          <Pressable
            onPress={() => router.push({ pathname: '/preparacion', params: { id: interrupted.id, continue: '1' } })}
            accessibilityRole="button"
            style={{
              backgroundColor: colors.amberSoft,
              borderRadius: radii.tile,
              padding: spacing[14],
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: spacing[12],
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={[fontStyle(fontSize.base, 700), { color: palette.ink }]}>Continuar rutina</Text>
              <Text style={[fontStyle(fontSize.sm), { color: palette.navyMuted, marginTop: spacing[2] }]}>
                {interrupted.name}
              </Text>
            </View>
            <PlayIcon color={palette.ink} />
          </Pressable>
        )}

        <View
          style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing[20] }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]}>
              {weekly.sessionsCount} de {weekly.weeklyGoal} sesiones
            </Text>
            <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft, marginTop: spacing[4] }]}>
              {weekly.minutes} min esta semana{streak}
            </Text>
          </View>
          <View
            accessible
            accessibilityLabel={`Minutos por día: ${weekly.bars.map((bar) => `${bar.label} ${bar.minutes}`).join(', ')}`}
            style={{ flexDirection: 'row', gap: spacing[8], alignItems: 'flex-end' }}
          >
            {weekly.bars.map((bar) => (
              <View key={bar.label} style={{ alignItems: 'center', gap: spacing[6] }}>
                <View
                  style={{
                    width: layout.weekBarWidth,
                    height: bar.active ? layout.weekBarActive : layout.weekBarInactive,
                    borderRadius: radii.sm,
                    backgroundColor: bar.active ? colors.ink : colors.borderStrong,
                  }}
                />
                <Text style={[fontStyle(fontSize.xs), { color: colors.inkSoft }]}>{bar.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {featured && (
          <View
            style={{
              backgroundColor: palette.ink,
              borderRadius: radii.button,
              minHeight: layout.featuredHeight,
              padding: spacing[22],
              justifyContent: 'space-between',
              gap: spacing[14],
              overflow: 'hidden',
            }}
          >
            <View style={{ position: 'absolute', right: -spacing[6], top: spacing[4] }}>
              <IllustrationSilhouette
                illustrationKey={featured.routine.iconKey}
                size={layout.featuredIllustration}
                color={palette.surface}
              />
            </View>
            <Pressable
              onPress={() => edit(featured.routine.id)}
              accessibilityRole="button"
              accessibilityHint="Abre el editor"
              style={{ width: layout.featuredTitleWidth }}
            >
              <Text
                style={[typography.cardTitle, { lineHeight: layout.featuredTitleLineHeight, color: palette.surface }]}
                numberOfLines={2}
              >
                {featured.routine.name}
              </Text>
              <Text
                style={[
                  fontStyle(fontSize.md, 400, 100, { lineHeight: layout.featuredSubtitleLineHeight }),
                  { color: palette.steel, marginTop: spacing[10] },
                ]}
              >
                {formatMinutes(featured.durationSec)}, {featured.itemCount} ejercicios
                {routineDetails(featured) ? `\n${routineDetails(featured)}` : ''}
              </Text>
            </Pressable>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Pressable
                onPress={() => start(featured.routine.id)}
                accessibilityRole="button"
                accessibilityLabel={`Iniciar ${featured.routine.name}`}
                style={{
                  minHeight: layout.featuredCtaHeight,
                  paddingHorizontal: layout.featuredCtaPadding,
                  borderRadius: radii.buttonSm,
                  backgroundColor: palette.amber,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing[10],
                }}
              >
                <PlayIcon color={palette.ink} />
                <Text style={[fontStyle(fontSize.lg, 700), { color: palette.ink }]}>Iniciar</Text>
              </Pressable>
              <Pressable
                onPress={() => openActions(featured.routine.id)}
                accessibilityRole="button"
                accessibilityLabel={`Más opciones de ${featured.routine.name}`}
                style={{
                  width: geometry.touchMin,
                  height: geometry.touchMin,
                  borderRadius: radii.pill,
                  backgroundColor: palette.navy,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MoreIcon color={palette.surface} />
              </Pressable>
            </View>
          </View>
        )}

        {hasAny && (
          <View style={{ gap: spacing[10] }}>
            <View
              style={{
                minHeight: layout.searchHeight,
                borderRadius: radii.field,
                backgroundColor: colors.surface,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: spacing[16],
                gap: spacing[10],
              }}
            >
              <SearchIcon color={colors.inkMuted} />
              <TextInput
                value={homeQuery}
                onChangeText={setHomeQuery}
                placeholder="Buscar rutina"
                placeholderTextColor={colors.inkMuted}
                accessibilityLabel="Buscar rutina"
                style={[fontStyle(fontSize.base), { flex: 1, color: colors.ink }]}
              />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[6] }}>
              {SORT_OPTIONS.map((option) => {
                const active = homeSort === option.key;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setHomeSort(option.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ordenar por ${option.label.toLowerCase()}`}
                    accessibilityState={{ selected: active }}
                    style={{
                      minHeight: layout.chipHeight,
                      paddingHorizontal: spacing[14],
                      borderRadius: radii.pill,
                      backgroundColor: active ? colors.ink : colors.borderSoft,
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[fontStyle(fontSize.sm, 600), { color: active ? colors.surface : colors.ink }]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {list.length > 0 && (
          <View>
            {list.map((summary) => {
              const routine = summary.routine;
              const details = routineDetails(summary);
              return (
                <View
                  key={routine.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing[14],
                    paddingVertical: spacing[10],
                    borderTopWidth: stroke.divider,
                    borderTopColor: colors.border,
                  }}
                >
                  <ExerciseVisual
                    imageUri={routine.imageUri}
                    illustrationKey={routine.iconKey}
                    backgroundKey={thumbnailColorKey(routine.color)}
                    size={layout.rowThumbnail}
                    radius="field"
                  />
                  <Pressable
                    onPress={() => edit(routine.id)}
                    accessibilityRole="button"
                    accessibilityHint="Abre el editor"
                    style={{ flex: 1, minWidth: 0, minHeight: geometry.touchMin }}
                  >
                    <Text style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]} numberOfLines={2}>
                      {routine.name}
                    </Text>
                    <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft, marginTop: spacing[4] }]}>
                      {formatMinutes(summary.durationSec)}, {summary.itemCount} ejercicios
                    </Text>
                    {details ? (
                      <Text style={[fontStyle(fontSize.xs), { color: colors.inkSoft, marginTop: spacing[2] }]}>
                        {details}
                      </Text>
                    ) : null}
                  </Pressable>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable
                      onPress={() => openActions(routine.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Más opciones de ${routine.name}`}
                      style={{
                        width: geometry.touchMin,
                        height: geometry.touchMin,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MoreIcon color={colors.inkSoft} />
                    </Pressable>
                    <Pressable
                      onPress={() => start(routine.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Iniciar ${routine.name}`}
                      style={{
                        width: layout.addButton,
                        height: layout.addButton,
                        borderRadius: layout.addButton / 2,
                        backgroundColor: colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <PlayIcon color={colors.ink} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {routines !== null && !hasAny && (
          <View style={{ backgroundColor: colors.surface, borderRadius: radii.card, padding: spacing[22], gap: spacing[14] }}>
            <Text style={[typography.title, { color: colors.ink }]}>Empieza con una rutina</Text>
            <Text
              style={[fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }), { color: colors.inkSoft }]}
            >
              Todavía no tienes rutinas. Puedes crear la tuya o probar las rutinas de ejemplo.
            </Text>
            <Pressable
              onPress={() => void restoreExamples()}
              accessibilityRole="button"
              style={{
                minHeight: geometry.buttonHeight,
                borderRadius: radii.cta,
                backgroundColor: colors.ink,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[typography.cta, { color: colors.surface }]}>Usar rutinas de ejemplo</Text>
            </Pressable>
          </View>
        )}

        {homeQuery.trim() !== '' && hasAny && list.length === 0 && (
          <Text style={[fontStyle(fontSize.base), { color: colors.inkSoft, textAlign: 'center' }]}>
            No hay rutinas con ese nombre.
          </Text>
        )}
      </ScrollView>

      {undo && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            position: 'absolute',
            left: layout.screenPadding,
            right: layout.screenPadding,
            bottom: spacing[12],
            minHeight: layout.undoBarHeight,
            borderRadius: radii.tile,
            backgroundColor: palette.ink,
            paddingHorizontal: spacing[16],
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing[12],
          }}
        >
          <Text style={[fontStyle(fontSize.sm), { flex: 1, color: palette.surface }]} numberOfLines={2}>
            «{undo.routine.name}» eliminada
          </Text>
          <Pressable
            onPress={() => void undoDelete()}
            accessibilityRole="button"
            style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
          >
            <Text style={[fontStyle(fontSize.base, 700), { color: palette.amber }]}>Deshacer</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
