import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, Text, View } from 'react-native';

import { getSeedStats, listExercises, listRoutines } from '@/src/data/db/repositories';
import { ExerciseIllustration } from '@/src/components/ExerciseIllustration';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontStyle, fontSize, radii, spacing, typography } from '@/src/theme/tokens';
import type { Exercise, Routine, SeedStats } from '@/src/domain/types';

export function SeedSummary({ title }: { title: string }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [stats, setStats] = useState<SeedStats | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([getSeedStats(db), listRoutines(db), listExercises(db)]).then(
      ([nextStats, nextRoutines, nextExercises]) => {
        if (!active) return;
        setStats(nextStats);
        setRoutines(nextRoutines);
        setExercises(nextExercises);
      },
    );
    return () => {
      active = false;
    };
  }, [db]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing[20], paddingTop: spacing[24], paddingBottom: spacing[32] }}>
        <Text style={[typography.title, { color: colors.ink }]}>{title}</Text>
        <View
          style={{
            marginTop: spacing[20],
            padding: spacing[16],
            borderRadius: radii.card,
            backgroundColor: colors.surface,
          }}
        >
          <Text style={[fontStyle(fontSize.lg, 700), { color: colors.ink }]}>Base de datos</Text>
          <Text style={[fontStyle(fontSize.base), { color: colors.inkSoft, marginTop: spacing[8] }]}>
            {stats
              ? `${stats.exercises} ejercicios · ${stats.routines} rutinas · ${stats.routineItems} ítems`
              : 'Cargando…'}
          </Text>
          <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft, marginTop: spacing[4] }]}>
            {stats ? `Peso: ${stats.profile?.weightKg ?? 'sin definir'} kg · Objetivo: ${stats.profile?.weeklyGoal} sesiones/semana` : ''}
          </Text>
        </View>
        <View style={{ marginTop: spacing[20], gap: spacing[12] }}>
          {routines.map((routine) => (
            <View
              key={routine.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[14],
                padding: spacing[12],
                borderRadius: radii.card,
                backgroundColor: colors.surface,
              }}
            >
              <ExerciseIllustration illustrationKey={routine.iconKey} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]}>
                  {routine.name}
                </Text>
                <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft, marginTop: spacing[2] }]}>
                  {routine.workSec}s trabajo · {routine.restSec}s descanso · {routine.rounds} vueltas
                </Text>
              </View>
            </View>
          ))}
        </View>
        {exercises.length > 0 && (
          <View style={{ marginTop: spacing[20], alignItems: 'center' }}>
            <ExerciseIllustration illustrationKey={exercises[0].illustrationKey} size={116} />
            <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink, marginTop: spacing[8] }]}>
              {exercises[0].name}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
