import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { updateProfile } from '@/src/data/db/repositories';
import { parseWeightKg } from '@/src/domain/perfil';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  fontStyle,
  fontWidth,
  fontSize,
  geometry,
  layout,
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

  const finish = async (saveWeight: boolean) => {
    const weightKg = saveWeight ? parseWeightKg(weight, unit) : null;
    await updateProfile(db, { weightKg, unit, weeklyGoal, onboardingDone: true });
    onDone();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.sky }} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: layout.onboardingPadding,
          paddingTop: layout.contentTop,
          paddingBottom: layout.onboardingPadding + spacing[10],
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: 'center', marginTop: spacing[12] }}>
          <ExerciseIllustration
            illustrationKey="zancada"
            size={layout.onboardingIllustration}
            backgroundKey="sky"
          />
        </View>
        <Text
          style={[
            fontStyle(fontSize.hero, 700, fontWidth.display, {
              lineHeight: layout.onboardingTitleLineHeight,
              letterSpacing: -0.76,
            }),
            { color: colors.ink, marginTop: spacing[12] },
          ]}
        >
          Prepara tu primera rutina
        </Text>

        <View style={{ marginTop: spacing[28] }}>
          <Text style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]}>Tu peso</Text>
          <View style={{ flexDirection: 'row', gap: spacing[8], marginTop: spacing[8] }}>
            <TextInput
              value={weight}
              onChangeText={setWeight}
              placeholder="70"
              placeholderTextColor={colors.inkMuted}
              keyboardType="decimal-pad"
              accessibilityLabel="Tu peso"
              style={[
                fontStyle(fontSize.stat, 700),
                {
                  flex: 1,
                  minWidth: 0,
                  height: layout.onboardingWeightHeight,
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
                <Pressable
                  key={option}
                  onPress={() => setUnit(option)}
                  accessibilityRole="button"
                  accessibilityLabel={`Unidad ${option}`}
                  accessibilityState={{ selected: active }}
                  style={{
                    width: layout.onboardingUnitWidth,
                    height: layout.onboardingWeightHeight,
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
                </Pressable>
              );
            })}
          </View>
          <Text
            style={[
              fontStyle(fontSize.md, 400, 100, { lineHeight: layout.bodyLineHeight }),
              { color: colors.ink, marginTop: spacing[8] },
            ]}
          >
            Lo usamos solo para estimar las calorías.
          </Text>
        </View>

        <View style={{ marginTop: spacing[26] }}>
          <Text style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]}>
            Sesiones por semana
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: spacing[6],
              marginTop: spacing[8],
            }}
          >
            {GOALS.map((goal) => {
              const active = weeklyGoal === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => setWeeklyGoal(goal)}
                  accessibilityRole="button"
                  accessibilityLabel={`${goal} sesiones por semana`}
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    height: layout.onboardingGoalHeight,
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
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ marginTop: 'auto', gap: spacing[4], paddingTop: spacing[28] }}>
          <Pressable
            onPress={() => void finish(true)}
            accessibilityRole="button"
            style={{
              height: geometry.buttonHeight,
              borderRadius: radii.cta,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[typography.cta, { color: colors.surface }]}>Continuar</Text>
          </Pressable>
          <Pressable
            onPress={() => void finish(false)}
            accessibilityRole="button"
            style={{
              height: geometry.touchMin,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink }]}>Ahora no</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
