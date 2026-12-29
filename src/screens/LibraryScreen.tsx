import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { ExerciseVisual } from '@/src/components/ui/ExerciseVisual';
import { CheckIcon, ICON_COLORS, PlusIcon, SearchIcon } from '@/src/components/ui/Icons';
import { insertExercise, listExercises } from '@/src/data/db/repositories';
import {
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  MUSCLE_GROUPS,
  filterExercises,
  pickerActionLabel,
} from '@/src/domain/biblioteca';
import type { Difficulty, Equipment, Exercise, MuscleGroup } from '@/src/domain/types';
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

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const load = useCallback(async () => {
    setExercises(await listExercises(db));
  }, [db]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = filterExercises(exercises, filters);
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

  const importPlaceholder = () => {
    Alert.alert('Importar ejercicios', 'La importación desde archivos estará disponible en la Fase 5.');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <View style={{ paddingHorizontal: layout.screenPadding, paddingTop: layout.contentTop, gap: spacing[14] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[typography.title, { color: colors.ink, flexShrink: 1 }]} accessibilityRole="header">
            Ejercicios
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing[8] }}>
            <Pressable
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
            </Pressable>
            <Pressable
              onPress={() => setShowNew(true)}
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
            </Pressable>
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
          <SearchIcon color={colors.inkMuted} />
          <TextInput
            value={filters.query}
            onChangeText={(query) => setLibraryFilters({ query })}
            placeholder="Buscar ejercicio"
            placeholderTextColor={colors.inkMuted}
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

      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: layout.screenPadding, paddingTop: spacing[16] }}
      >
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: layout.libraryColumnGap,
            rowGap: layout.libraryRowGap,
          }}
        >
          {filtered.map((exercise) => {
            const isSelected = selected.includes(exercise.id);
            const background = isSelected ? 'amberMid' : 'surface';
            return (
              <Pressable
                key={exercise.id}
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
                    backgroundColor: colors[background],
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
                        backgroundColor: palette.ink,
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
              </Pressable>
            );
          })}
        </View>

        {exercises.length > 0 && filtered.length === 0 && (
          <Text style={[fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }), { color: colors.ink }]}>
            {extraFilters > 0 || filters.muscleGroup !== 'Todos'
              ? 'No hay ejercicios con esos filtros.'
              : 'No hay ejercicios con ese nombre. Prueba otra palabra o importa tu lista.'}
          </Text>
        )}
      </ScrollView>

      {mode === 'picker' && (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.surface }}>
          <View style={{ paddingHorizontal: layout.screenPadding, paddingVertical: spacing[12] }}>
            <Pressable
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
              <Text style={[fontStyle(fontSize.xl, 700), { color: palette.ink }]}>
                {pickerActionLabel(selected.length)}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      )}

      <Sheet visible={!!detail} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <Text style={[typography.title, { color: colors.ink }]}>{detail.name}</Text>
            <Text style={[fontStyle(fontSize.sm, 600), { color: colors.inkSoft }]}>
              {detail.muscleGroup} · {detail.equipment} · {detail.difficulty}
            </Text>
            {detail.instructions ? (
              <Text style={[fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }), { color: colors.ink }]}>
                {detail.instructions}
              </Text>
            ) : null}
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

      <NewExerciseModal
        visible={showNew}
        onClose={() => setShowNew(false)}
        onSaved={() => {
          setShowNew(false);
          void load();
        }}
      />
    </SafeAreaView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        minHeight: layout.chipHeight,
        minWidth: geometry.touchMin,
        paddingHorizontal: spacing[14],
        borderRadius: radii.pill,
        backgroundColor: active ? colors.ink : colors.borderSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[fontStyle(fontSize.sm, 600), { color: active ? colors.surface : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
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
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.base, 700), { color: colors.ink, textAlign: 'center' }]}>Listo</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function NewExerciseModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Piernas');
  const [equipment, setEquipment] = useState<Equipment>('Sin equipo');
  const [difficulty, setDifficulty] = useState<Difficulty>('Fácil');
  const [imageUri, setImageUri] = useState<string | null>(null);

  const pickImage = async (source: 'camera' | 'library') => {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso necesario', 'Activa el acceso a la cámara o a tus fotos para añadir una imagen.');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      aspect: [1, 1],
      quality: layout.imageQuality,
    };
    try {
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync({ ...options, mediaTypes: ['images'] });
      if (result.canceled || !result.assets[0]) return;
      const dir = new Directory(Paths.document, 'exercises');
      if (!dir.exists) dir.create();
      const destination = new File(dir, `custom-${Date.now()}.jpg`);
      await new File(result.assets[0].uri).copy(destination);
      setImageUri(destination.uri);
    } catch {
      Alert.alert('No se pudo añadir la imagen', 'Prueba con otra foto.');
    }
  };

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Falta el nombre', 'Escribe un nombre para tu ejercicio.');
      return;
    }
    await insertExercise(db, {
      id: `custom-${Date.now()}`,
      name: trimmed,
      muscleGroup,
      equipment,
      difficulty,
      met: 4,
      unilateral: false,
      instructions: '',
      illustrationKey: 'sentadilla',
      imageUri,
      isCustom: true,
      favorite: false,
    });
    setName('');
    setImageUri(null);
    onSaved();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top', 'bottom']}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: layout.screenPadding, gap: spacing[16] }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[typography.title, { color: colors.ink, flexShrink: 1 }]}>Nuevo ejercicio</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.base, 600), { color: colors.inkSoft }]}>Cerrar</Text>
            </Pressable>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nombre del ejercicio"
            placeholderTextColor={colors.inkMuted}
            accessibilityLabel="Nombre del ejercicio"
            style={[
              fontStyle(fontSize.base, 600),
              {
                minHeight: layout.searchHeight,
                borderRadius: radii.field,
                backgroundColor: colors.surface,
                paddingHorizontal: spacing[16],
                color: colors.ink,
              },
            ]}
          />
          <View style={{ flexDirection: 'row', gap: spacing[8] }}>
            {(['camera', 'library'] as const).map((source) => (
              <Pressable
                key={source}
                onPress={() => void pickImage(source)}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: geometry.buttonHeight,
                  borderRadius: radii.field,
                  backgroundColor: colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[fontStyle(fontSize.sm, 600), { color: colors.ink }]}>
                  {source === 'camera' ? 'Cámara' : 'Galería'}
                </Text>
              </Pressable>
            ))}
          </View>
          {imageUri && (
            <ExerciseVisual
              imageUri={imageUri}
              illustrationKey="sentadilla"
              size={layout.newExercisePreview}
              radius="lg"
            />
          )}

          <OptionRow label="Músculo" options={MUSCLE_GROUPS} value={muscleGroup} onChange={setMuscleGroup} />
          <OptionRow label="Equipo" options={EQUIPMENT_OPTIONS} value={equipment} onChange={setEquipment} />
          <OptionRow label="Dificultad" options={DIFFICULTY_OPTIONS} value={difficulty} onChange={setDifficulty} />

          <Pressable
            onPress={() => void save()}
            accessibilityRole="button"
            style={{
              minHeight: geometry.buttonHeight,
              borderRadius: radii.cta,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[typography.cta, { color: colors.surface }]}>Guardar ejercicio</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function OptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing[8] }}>
      <Text style={[fontStyle(fontSize.sm, 600), { color: colors.inkSoft }]}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[6] }}>
        {options.map((option) => (
          <Chip key={option} label={option} active={option === value} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}
