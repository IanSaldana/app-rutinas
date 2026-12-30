import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { updateProfile } from '@/src/data/db/repositories';
import { parseWeightKg } from '@/src/domain/perfil';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  fontStyle,
  fontSize,
  geometry,
  layout,
  motion,
  radii,
  spacing,
  typography,
} from '@/src/theme/tokens';

const GOALS = [1, 2, 3, 4, 5, 6, 7];

export function OnboardingScreen({ onDone }: { onDone: () => void }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const finish = async (saveWeight: boolean) => {
    if (saving) return;
    const weightKg = saveWeight ? parseWeightKg(weight, unit) : null;
    if (saveWeight && weight.trim() && weightKg === null) {
      setError('Ingresa un peso válido mayor que cero, o deja el campo vacío.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateProfile(db, { weightKg, unit, weeklyGoal, onboardingDone: true });
      onDone();
    } catch (cause) {
      console.warn('No se pudo guardar el perfil', cause);
      setError('No se pudieron guardar tus datos. Vuelve a intentarlo.');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.sky }} edges={['top', 'bottom']}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: layout.onboardingPadding,
          paddingTop: layout.contentTop,
          paddingBottom: layout.onboardingPadding + spacing[10],
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeIn.duration(motion.phase)}
          style={{ alignItems: 'center', marginTop: spacing[12] }}
        >
          <ExerciseIllustration
            illustrationKey="zancada"
            size={layout.onboardingIllustration}
            backgroundKey="sky"
          />
        </Animated.View>
        <Animated.Text
          entering={FadeInDown.duration(motion.phase)}
          accessibilityRole="header"
          style={[
            typography.hero,
            { lineHeight: layout.onboardingTitleLineHeight, color: colors.onAccent, marginTop: spacing[12] },
          ]}
        >
          Prepara tu primera rutina
        </Animated.Text>

        <Animated.View
          entering={FadeInDown.duration(motion.phase).delay(motion.listStagger)}
          style={{ marginTop: spacing[28] }}
        >
          <Text style={[fontStyle(fontSize.lg, 600), { color: colors.onAccent }]}>Tu peso</Text>
          <View style={{ flexDirection: 'row', gap: spacing[8], marginTop: spacing[8] }}>
            <TextInput
              value={weight}
              onChangeText={(value) => {
                setWeight(value);
                setError(null);
              }}
              placeholder="70"
              placeholderTextColor={colors.inkSoft}
              keyboardType="decimal-pad"
              accessibilityLabel="Tu peso"
              style={[
                fontStyle(fontSize.stat, 700),
                {
                  flex: 1,
                  minWidth: 0,
                  minHeight: layout.onboardingWeightHeight,
                  borderRadius: radii.field,
                  backgroundColor: colors.surface,
                  paddingHorizontal: spacing[18],
                  color: colors.ink,
                },
              ]}
            />
            {(['kg', 'lb'] as const).map((option) => {
              const active = unit === option;
              return (
                <PressableScale
                  key={option}
                  onPress={() => setUnit(option)}
                  accessibilityRole="button"
                  accessibilityLabel={`Unidad ${option}`}
                  accessibilityState={{ selected: active }}
                  style={{
                    width: layout.onboardingUnitWidth,
                    minHeight: layout.onboardingWeightHeight,
                    borderRadius: radii.field,
                    backgroundColor: active ? colors.ink : colors.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={[
                      fontStyle(fontSize.lg, 700),
                      { color: active ? colors.surface : colors.ink },
                    ]}
                  >
                    {option}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
          <Text
            style={[
              fontStyle(fontSize.md, 400, 100, { lineHeight: layout.bodyLineHeight }),
              { color: colors.onAccent, marginTop: spacing[8] },
            ]}
          >
            Lo usamos solo para estimar las calorías.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(motion.phase).delay(motion.listStagger * 2)}
          style={{ marginTop: spacing[26] }}
        >
          <Text style={[fontStyle(fontSize.lg, 600), { color: colors.onAccent }]}>
            Sesiones por semana
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: spacing[2],
              marginTop: spacing[8],
            }}
          >
            {GOALS.map((goal) => {
              const active = weeklyGoal === goal;
              return (
                <PressableScale
                  key={goal}
                  onPress={() => setWeeklyGoal(goal)}
                  accessibilityRole="button"
                  accessibilityLabel={`${goal} sesiones por semana`}
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    minHeight: layout.onboardingGoalHeight,
                    borderRadius: radii.lg,
                    backgroundColor: active ? colors.ink : colors.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={[
                      fontStyle(fontSize.xl, 700),
                      { color: active ? colors.surface : colors.ink },
                    ]}
                  >
                    {goal}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </Animated.View>

        <View style={{ marginTop: 'auto', gap: spacing[4], paddingTop: spacing[28] }}>
          {error && (
            <Text accessibilityRole="alert" style={[typography.labelBold, { color: colors.onAccent }]}>
              {error}
            </Text>
          )}
          <PressableScale
            onPress={() => void finish(true)}
            accessibilityRole="button"
            style={{
              minHeight: geometry.buttonHeight,
              borderRadius: radii.cta,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[typography.cta, { color: colors.surface }]}>Continuar</Text>
          </PressableScale>
          <PressableScale
            onPress={() => void finish(false)}
            accessibilityRole="button"
            style={{
              minHeight: geometry.touchMin,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[fontStyle(fontSize.base, 600), { color: colors.onAccent }]}>Ahora no</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
