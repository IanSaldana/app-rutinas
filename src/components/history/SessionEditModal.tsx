import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Modal, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/src/components/ui/Chip';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { StepperRow } from '@/src/components/ui/StepperRow';
import { updateSessionDetails } from '@/src/data/db/repositories';
import { correctSession, plannedExerciseCount } from '@/src/domain/sessions';
import type { Session } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontSize, fontStyle, geometry, layout, radii, spacing, typography } from '@/src/theme/tokens';

const RATINGS = [1, 2, 3, 4, 5];

export function SessionEditModal({
  session,
  onClose,
  onSaved,
}: {
  session: Session;
  onClose: () => void;
  onSaved: () => void;
}) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const planned = plannedExerciseCount(session);
  const [completed, setCompleted] = useState(session.completedCount);
  const [incomplete, setIncomplete] = useState(session.incomplete);
  const [rating, setRating] = useState(session.rating);
  const [note, setNote] = useState(session.note ?? '');
  const [saving, setSaving] = useState(false);
  const corrected = correctSession(session, completed, incomplete);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateSessionDetails(db, session.id, { ...corrected, rating, note: note.trim() || null });
      onSaved();
    } catch (error) {
      console.warn('No se pudo actualizar la sesión', error);
      Alert.alert('No se pudo guardar', 'Vuelve a intentarlo.');
      setSaving(false);
    }
  };

  const buttonStyle = {
    minHeight: geometry.buttonHeight,
    borderRadius: radii.cta,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top', 'bottom']}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: layout.screenPadding, gap: spacing[16] }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={[typography.title, { color: colors.ink, flexShrink: 1 }]}>
              Editar sesión
            </Text>
            <PressableScale
              onPress={onClose}
              accessibilityRole="button"
              style={{ minWidth: geometry.touchMin, minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.base, 600), { color: colors.inkSoft }]}>Cerrar</Text>
            </PressableScale>
          </View>
          <Text style={[typography.body, { color: colors.inkSoft }]}>{session.routineName}</Text>

          <View>
            <StepperRow
              label="Ejercicios completados"
              displayValue={`${corrected.completedCount} de ${planned}`}
              onDecrease={() => setCompleted(corrected.completedCount - 1)}
              onIncrease={() => setCompleted(corrected.completedCount + 1)}
            />
            <Text style={[typography.label, { color: colors.inkSoft, marginTop: spacing[8] }]}>
              {corrected.skippedCount} omitidos. El tiempo y las calorías registrados no cambian.
            </Text>
          </View>
          <PressableScale
            onPress={() => {
              setCompleted(planned);
              setIncomplete(false);
            }}
            accessibilityRole="button"
            style={[buttonStyle, { backgroundColor: colors.surface }]}
          >
            <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink }]}>Marcar todo como completado</Text>
          </PressableScale>
          <View
            style={{
              minHeight: geometry.touchMin,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing[12],
            }}
          >
            <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]}>Sesión incompleta</Text>
            <Switch value={incomplete} onValueChange={setIncomplete} accessibilityLabel="Sesión incompleta" />
          </View>

          <View style={{ gap: spacing[8] }}>
            <Text style={[typography.bodyBold, { color: colors.ink }]}>Calificación</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[8] }}>
              {RATINGS.map((value) => (
                <Chip
                  key={value}
                  label={`${value} ★`}
                  active={rating === value}
                  onPress={() => setRating(rating === value ? null : value)}
                />
              ))}
            </View>
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Nota (opcional)"
            placeholderTextColor={colors.inkSoft}
            accessibilityLabel="Nota"
            style={[
              fontStyle(fontSize.base, 400, 100, { lineHeight: layout.bodyLineHeight }),
              {
                minHeight: layout.summaryNoteHeight,
                borderRadius: radii.field,
                backgroundColor: colors.surface,
                padding: spacing[16],
                color: colors.ink,
                textAlignVertical: 'top',
              },
            ]}
          />
          <PressableScale
            onPress={() => void save()}
            accessibilityRole="button"
            style={[buttonStyle, { backgroundColor: colors.ink }]}
          >
            <Text style={[typography.cta, { color: colors.surface }]}>Guardar cambios</Text>
          </PressableScale>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
