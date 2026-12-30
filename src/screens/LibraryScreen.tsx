import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, FlatList, Modal, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { ExerciseFormModal } from '@/src/components/exercises/ExerciseFormModal';
import { Chip, OptionRow } from '@/src/components/ui/Chip';
import { CheckIcon, ICON_COLORS, PlusIcon, SearchIcon } from '@/src/components/ui/Icons';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { StateMessage } from '@/src/components/ui/StateMessage';
import { deleteExercise, listExercises, listRoutineNamesUsingExercise } from '@/src/data/db/repositories';
import {
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUPS,
  filterExercises,
  pickerActionLabel,
} from '@/src/domain/biblioteca';
import type { Exercise } from '@/src/domain/types';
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
  typography,
} from '@/src/theme/tokens';

export function LibraryScreen({ mode }: { mode: 'catalog' | 'picker' }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const filters = useUiStore((state) => state.libraryFilters);
  const setLibraryFilters = useUiStore((state) => state.setLibraryFilters);
  const addExercisesToEditor = useUiStore((state) => state.addExercisesToEditor);

  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [form, setForm] = useState<{ exercise: Exercise | null } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const pendingEdit = useRef<Exercise | null>(null);

  const load = useCallback(async () => {
    try {
      setExercises(await listExercises(db));
      setLoadFailed(false);
    } catch (error) {
      console.warn('No se pudieron cargar los ejercicios', error);
      setLoadFailed(true);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const catalogue = exercises ?? [];
  const filtered = filterExercises(catalogue, filters);
  const extraFilters = [filters.equipment, filters.difficulty].filter((value) => value !== 'Todos').length;
  const tileWidth = Math.floor((width - layout.screenPadding * 2 - layout.libraryColumnGap) / 2);

  const toggleSelection = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const confirmSelection = () => {
    addExercisesToEditor(selected);
    router.back();
  };

  const editCustom = (exercise: Exercise) => {
    setDetail(null);
    if (Platform.OS === 'ios') pendingEdit.current = exercise;
    else setForm({ exercise });
  };

  const openPendingEdit = () => {
    const exercise = pendingEdit.current;
    pendingEdit.current = null;
    if (exercise) setForm({ exercise });
  };

  const removeCustom = async (exercise: Exercise) => {
    const usedIn = await listRoutineNamesUsingExercise(db, exercise.id);
    if (usedIn.length > 0) {
      Alert.alert('No se puede eliminar', `Quítalo primero de: ${usedIn.join(', ')}.`);
      return;
    }
    Alert.alert('¿Eliminar ejercicio?', `«${exercise.name}» se eliminará. Tu historial no cambia.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          deleteExercise(db, exercise.id)
            .then(() => {
              setDetail(null);
              return load();
            })
            .catch((error) => {
              console.warn('No se pudo eliminar el ejercicio', error);
              Alert.alert('No se pudo eliminar', 'Vuelve a intentarlo.');
            });
        },
      },
    ]);
  };

  const importPlaceholder = () => {
    Alert.alert('Importar ejercicios', 'La importación desde archivos estará disponible más adelante.');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <View style={{ paddingHorizontal: layout.screenPadding, paddingTop: layout.contentTop, gap: spacing[14] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[typography.title, { color: colors.ink, flexShrink: 1 }]} accessibilityRole="header">
            Ejercicios
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing[8] }}>
            <PressableScale
              onPress={importPlaceholder}
              accessibilityRole="button"
              style={{
                minHeight: layout.importButtonHeight,
                paddingHorizontal: spacing[18],
                borderRadius: radii.pill,
                backgroundColor: colors.surface,
                justifyContent: 'center',
              }}
            >
              <Text style={[fontStyle(fontSize.base, 700), { color: colors.ink }]}>Importar</Text>
            </PressableScale>
            <PressableScale
              onPress={() => setForm({ exercise: null })}
              accessibilityRole="button"
              accessibilityLabel="Crear ejercicio propio"
              style={{
                width: layout.importButtonHeight,
                height: layout.importButtonHeight,
                borderRadius: radii.pill,
                backgroundColor: colors.ink,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <PlusIcon color={colors.surface} />
            </PressableScale>
          </View>
        </View>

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
          <SearchIcon color={colors.inkSoft} />
          <TextInput
            value={filters.query}
            onChangeText={(query) => setLibraryFilters({ query })}
            placeholder="Buscar ejercicio"
            placeholderTextColor={colors.inkSoft}
            accessibilityLabel="Buscar ejercicio"
            style={[fontStyle(fontSize.base), { flex: 1, color: colors.ink }]}
          />
        </View>

        <View style={{ flexDirection: 'row', gap: spacing[6] }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing[6] }}>
            {(['Todos', ...MUSCLE_GROUPS] as const).map((group) => (
              <Chip
                key={group}
                label={group}
                active={filters.muscleGroup === group}
                onPress={() => setLibraryFilters({ muscleGroup: group })}
              />
            ))}
          </ScrollView>
          <Chip
            label={extraFilters > 0 ? `Filtros (${extraFilters})` : 'Filtros'}
            active={extraFilters > 0}
            onPress={() => setShowFilters(true)}
          />
        </View>
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={filtered}
        numColumns={2}
        keyExtractor={(exercise) => exercise.id}
        extraData={selected}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        columnWrapperStyle={{ gap: layout.libraryColumnGap }}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: spacing[16],
          rowGap: layout.libraryRowGap,
        }}
        renderItem={({ item: exercise }) => {
          const isSelected = selected.includes(exercise.id);
          const background = isSelected ? 'amberMid' : 'surface';
          return (
            <PressableScale
              onPress={() => (mode === 'picker' ? toggleSelection(exercise.id) : setDetail(exercise))}
              accessibilityRole="button"
              accessibilityLabel={`${exercise.name}, ${exercise.muscleGroup}`}
              accessibilityState={mode === 'picker' ? { selected: isSelected } : undefined}
              style={{ width: tileWidth }}
            >
              <View
                style={{
                  height: layout.libraryTileHeight,
                  borderRadius: radii.tile,
                  backgroundColor: palette[background],
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {exercise.imageUri ? (
                  <Image
                    source={{ uri: exercise.imageUri }}
                    style={{ width: tileWidth, height: layout.libraryTileHeight }}
                    contentFit="cover"
                  />
                ) : (
                  <ExerciseIllustration
                    illustrationKey={exercise.illustrationKey}
                    size={layout.libraryTileIllustration}
                    backgroundKey={background}
                  />
                )}
                {isSelected && (
                  <View
                    style={{
                      position: 'absolute',
                      top: spacing[10],
                      right: spacing[10],
                      width: layout.pickerCheck,
                      height: layout.pickerCheck,
                      borderRadius: layout.pickerCheck / 2,
                      backgroundColor: colors.brand,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckIcon color={ICON_COLORS.white} />
                  </View>
                )}
              </View>
              <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink, marginTop: spacing[8] }]}>
                {exercise.name}
              </Text>
              <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft, marginTop: spacing[2] }]}>
                {exercise.muscleGroup}
              </Text>
            </PressableScale>
          );
        }}
        ListEmptyComponent={
          loadFailed ? (
            <StateMessage
              alert
              message="No se pudieron cargar los ejercicios."
              actionLabel="Reintentar"
              onAction={() => void load()}
            />
          ) : exercises === null ? (
            <StateMessage message="Cargando ejercicios…" />
          ) : extraFilters > 0 || filters.muscleGroup !== 'Todos' ? (
            <StateMessage
              message="No hay ejercicios con esos filtros."
              actionLabel="Quitar filtros"
              onAction={() => setLibraryFilters({ muscleGroup: 'Todos', equipment: 'Todos', difficulty: 'Todos' })}
            />
          ) : (
            <StateMessage
              message="No hay ejercicios con ese nombre. Prueba otra palabra o crea el tuyo."
              actionLabel="Crear ejercicio"
              onAction={() => setForm({ exercise: null })}
            />
          )
        }
      />

      {mode === 'picker' && (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.surface }}>
          <View style={{ paddingHorizontal: layout.screenPadding, paddingVertical: spacing[12] }}>
            <PressableScale
              onPress={confirmSelection}
              accessibilityRole="button"
              style={{
                minHeight: layout.libraryCtaHeight,
                borderRadius: radii.button,
                backgroundColor: palette.amber,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={[fontStyle(fontSize.xl, 700), { color: colors.onAccent }]}>
                {pickerActionLabel(selected.length)}
              </Text>
            </PressableScale>
          </View>
        </SafeAreaView>
      )}

      <Sheet visible={!!detail} onClose={() => setDetail(null)} onDismiss={openPendingEdit}>
        {detail && (
          <>
            <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>{detail.name}</Text>
            <Text style={[fontStyle(fontSize.sm, 600), { color: colors.inkSoft }]}>
              {detail.muscleGroup} · {detail.equipment} · {detail.difficulty}
              {detail.unilateral ? ' · Unilateral' : ''}
            </Text>
            {detail.instructions ? (
              <Text style={[fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }), { color: colors.ink }]}>
                {detail.instructions}
              </Text>
            ) : null}
            {detail.isCustom && (
              <View style={{ flexDirection: 'row', gap: spacing[8] }}>
                <Chip label="Editar" active={false} onPress={() => editCustom(detail)} />
                <Chip
                  label="Eliminar"
                  active={false}
                  onPress={() => {
                    removeCustom(detail).catch((error) => {
                      console.warn('No se pudo comprobar el ejercicio', error);
                      Alert.alert('No se pudo eliminar', 'Vuelve a intentarlo.');
                    });
                  }}
                />
              </View>
            )}
          </>
        )}
      </Sheet>

      <Sheet visible={showFilters} onClose={() => setShowFilters(false)}>
        <OptionRow
          label="Equipo"
          options={['Todos', ...EQUIPMENT_OPTIONS] as const}
          value={filters.equipment}
          onChange={(equipment) => setLibraryFilters({ equipment })}
        />
        <OptionRow
          label="Dificultad"
          options={['Todos', ...DIFFICULTY_OPTIONS] as const}
          value={filters.difficulty}
          onChange={(difficulty) => setLibraryFilters({ difficulty })}
        />
        <Chip
          label="Limpiar filtros"
          active={false}
          onPress={() => setLibraryFilters({ equipment: 'Todos', difficulty: 'Todos' })}
        />
      </Sheet>

      {form && (
        <ExerciseFormModal
          visible
          exercise={form.exercise ?? null}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      )}
    </SafeAreaView>
  );
}

function Sheet({
  visible,
  onClose,
  onDismiss,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  onDismiss?: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} onDismiss={onDismiss}>
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: palette.ink,
            opacity: layout.modalOverlayOpacity,
          }}
        />
        <SafeAreaView
          edges={['bottom']}
          style={{
            backgroundColor: colors.canvas,
            borderTopLeftRadius: radii.card,
            borderTopRightRadius: radii.card,
          }}
        >
          <View style={{ padding: spacing[22], gap: spacing[12] }}>
            {children}
            <PressableScale
              onPress={onClose}
              accessibilityRole="button"
              style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.base, 700), { color: colors.ink, textAlign: 'center' }]}>Listo</Text>
            </PressableScale>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
