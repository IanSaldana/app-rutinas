import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Modal, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, OptionRow } from '@/src/components/ui/Chip';
import { ExerciseVisual } from '@/src/components/ui/ExerciseVisual';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { insertExercise, updateExercise } from '@/src/data/db/repositories';
import { DIFFICULTY_OPTIONS, EQUIPMENT_OPTIONS, MUSCLE_GROUPS } from '@/src/domain/biblioteca';
import { DEFAULT_MET, MET_LIMITS, parseMet } from '@/src/domain/ejercicios';
import type { Difficulty, Equipment, Exercise, MuscleGroup } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontStyle, fontSize, geometry, layout, radii, spacing, typography } from '@/src/theme/tokens';

export function ExerciseFormModal({
  visible,
  exercise,
  onClose,
  onSaved,
}: {
  visible: boolean;
  exercise: Exercise | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [name, setName] = useState(exercise?.name ?? '');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>(exercise?.muscleGroup ?? 'Piernas');
  const [equipment, setEquipment] = useState<Equipment>(exercise?.equipment ?? 'Sin equipo');
  const [difficulty, setDifficulty] = useState<Difficulty>(exercise?.difficulty ?? 'Fácil');
  const [met, setMet] = useState(String(exercise?.met ?? DEFAULT_MET));
  const [unilateral, setUnilateral] = useState(exercise?.unilateral ?? false);
  const [instructions, setInstructions] = useState(exercise?.instructions ?? '');
  const [imageUri, setImageUri] = useState<string | null>(exercise?.imageUri ?? null);
  const [saving, setSaving] = useState(false);
  const illustrationKey = exercise?.illustrationKey ?? 'neutro';

  const pickImage = async (source: 'camera' | 'library') => {
    try {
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
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Falta el nombre', 'Escribe un nombre para tu ejercicio.');
      return;
    }
    const metValue = parseMet(met);
    if (metValue === null) {
      Alert.alert('Revisa la intensidad', `El MET debe ser un número entre ${MET_LIMITS.min} y ${MET_LIMITS.max}.`);
      return;
    }
    const data = {
      name: trimmed,
      muscleGroup,
      equipment,
      difficulty,
      met: metValue,
      unilateral,
      instructions: instructions.trim(),
      illustrationKey,
      imageUri,
    };
    setSaving(true);
    try {
      if (exercise) await updateExercise(db, { id: exercise.id, ...data });
      else await insertExercise(db, { id: `custom-${Date.now()}`, ...data, isCustom: true, favorite: false });
      onSaved();
    } catch (error) {
      console.warn('No se pudo guardar el ejercicio', error);
      Alert.alert('No se pudo guardar', 'Vuelve a intentarlo.');
      setSaving(false);
    }
  };

  const fieldStyle = {
    minHeight: layout.searchHeight,
    borderRadius: radii.field,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[16],
    color: colors.ink,
  };
  const labelStyle = [fontStyle(fontSize.sm, 600), { color: colors.inkSoft }];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top', 'bottom']}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: layout.screenPadding, gap: spacing[16] }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={[typography.title, { color: colors.ink, flexShrink: 1 }]}>
              {exercise ? 'Editar ejercicio' : 'Nuevo ejercicio'}
            </Text>
            <PressableScale
              onPress={onClose}
              accessibilityRole="button"
              style={{ minWidth: geometry.touchMin, minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.base, 600), { color: colors.inkSoft }]}>Cerrar</Text>
            </PressableScale>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nombre del ejercicio"
            placeholderTextColor={colors.inkSoft}
            accessibilityLabel="Nombre del ejercicio"
            style={[fontStyle(fontSize.base, 600), fieldStyle]}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[8] }}>
            {(['camera', 'library'] as const).map((source) => (
              <PressableScale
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
              </PressableScale>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[12] }}>
            <ExerciseVisual
              imageUri={imageUri}
              illustrationKey={illustrationKey}
              size={layout.newExercisePreview}
              radius="lg"
            />
            {imageUri && <Chip label="Quitar foto" active={false} onPress={() => setImageUri(null)} />}
          </View>

          <OptionRow label="Músculo" options={MUSCLE_GROUPS} value={muscleGroup} onChange={setMuscleGroup} />
          <OptionRow label="Equipo" options={EQUIPMENT_OPTIONS} value={equipment} onChange={setEquipment} />
          <OptionRow label="Dificultad" options={DIFFICULTY_OPTIONS} value={difficulty} onChange={setDifficulty} />

          <View style={{ gap: spacing[8] }}>
            <Text style={labelStyle}>Intensidad (MET), se usa para estimar calorías</Text>
            <TextInput
              value={met}
              onChangeText={setMet}
              keyboardType="decimal-pad"
              accessibilityLabel="Intensidad en MET"
              style={[fontStyle(fontSize.base, 600), fieldStyle]}
            />
          </View>
          <View
            style={{
              minHeight: geometry.touchMin,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing[12],
            }}
          >
            <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]}>
              Unilateral (un lado y luego el otro)
            </Text>
            <Switch value={unilateral} onValueChange={setUnilateral} accessibilityLabel="Unilateral" />
          </View>
          <View style={{ gap: spacing[8] }}>
            <Text style={labelStyle}>Instrucciones (opcional)</Text>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              multiline
              accessibilityLabel="Instrucciones"
              style={[
                fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }),
                fieldStyle,
                { paddingVertical: spacing[12], textAlignVertical: 'top' },
              ]}
            />
          </View>

          <PressableScale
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
          </PressableScale>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
