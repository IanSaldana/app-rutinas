import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getSession } from '@/src/data/db/repositories';
import { formatDuration } from '@/src/domain/defaults';
import { parseRoutineSnapshot } from '@/src/domain/sessions';
import type { RoutineSnapshot } from '@/src/domain/sessions';
import type { Session } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  fontSize,
  fontStyle,
  geometry,
  layout,
  radii,
  spacing,
  stroke,
  tabular,
  typography,
} from '@/src/theme/tokens';

export function SessionDetailScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [snapshot, setSnapshot] = useState<RoutineSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (!id) {
        setError('No se encontró la sesión.');
        setLoading(false);
        return () => {
          active = false;
        };
      }
      setLoading(true);
      getSession(db, id)
        .then((found) => {
          if (!active) return;
          setSession(found);
          setSnapshot(found ? parseRoutineSnapshot(found.routineSnapshotJson) : null);
          setError(found ? null : 'No se encontró la sesión.');
        })
        .catch((cause: unknown) => {
          console.warn('No se pudo cargar el detalle de la sesión', cause);
          if (active) setError('No se pudo cargar el detalle de la sesión.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [db, id]),
  );

  if (!session) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding, gap: spacing[12] }}>
          <Text style={[typography.body, { color: colors.ink }]}>{loading ? 'Cargando sesión…' : error}</Text>
          {!loading && (
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
            >
              <Text style={[typography.bodyBold, { color: colors.ink }]}>Volver</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const date = new Date(session.startedAt);
  const dateLabel = Number.isNaN(date.getTime())
    ? 'Fecha desconocida'
    : date.toLocaleString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingBottom: spacing[24],
          gap: spacing[20],
        }}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver al historial"
          style={{ minHeight: geometry.touchMin, justifyContent: 'center', alignSelf: 'flex-start' }}
        >
          <Text style={[typography.bodyBold, { color: colors.ink }]}>‹ Historial</Text>
        </Pressable>
        <View style={{ gap: spacing[4] }}>
          <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
            {session.routineName}
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft }]}>{dateLabel}</Text>
          {session.incomplete && (
            <Text style={[typography.bodyBold, { color: colors.ink }]}>Sesión incompleta</Text>
          )}
        </View>
        <View
          style={{
            padding: spacing[16],
            borderRadius: radii.tile,
            backgroundColor: colors.surface,
            gap: spacing[12],
          }}
        >
          {[
            ['Tiempo total', session.totalSec],
            ['Tiempo activo', session.workSec],
            ['Tiempo de descanso', session.restSec],
          ].map(([label, seconds]) => (
            <View
              key={String(label)}
              style={{
                minHeight: geometry.touchMin,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottomWidth: stroke.divider,
                borderBottomColor: colors.border,
              }}
            >
              <Text style={[typography.body, { color: colors.ink }]}>{label}</Text>
              <Text style={[fontStyle(fontSize.base, 700), tabular, { color: colors.ink }]}>
                {formatDuration(Number(seconds))}
              </Text>
            </View>
          ))}
          <Text style={[typography.body, { color: colors.ink }]}>
            {session.completedCount} ejercicios completados · {session.skippedCount} omitidos
          </Text>
          <Text style={[typography.body, { color: colors.ink }]}>
            {session.calories === null ? 'Calorías no disponibles' : `${session.calories} kcal aprox.`}
          </Text>
          <Text style={[typography.body, { color: colors.ink }]}>
            {session.rating === null ? 'Sin calificar' : `${session.rating} de 5 estrellas`}
          </Text>
          {session.note && (
            <View style={{ padding: spacing[14], borderRadius: radii.tile, backgroundColor: colors.canvas }}>
              <Text style={[typography.labelBold, { color: colors.inkSoft }]}>Nota</Text>
              <Text style={[typography.body, { color: colors.ink, marginTop: spacing[4] }]}>
                {session.note}
              </Text>
            </View>
          )}
        </View>
        <View style={{ gap: spacing[8] }}>
          <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
            Rutina guardada
          </Text>
          {!snapshot ? (
            <Text style={[typography.body, { color: colors.inkSoft }]}>
              No se pudo leer la copia de esta rutina.
            </Text>
          ) : (
            <View style={{ paddingHorizontal: spacing[16], borderRadius: radii.tile, backgroundColor: colors.surface }}>
              <Text style={[typography.label, { color: colors.inkSoft, paddingTop: spacing[12] }]}>
                {snapshot.routine.rounds} {snapshot.routine.rounds === 1 ? 'vuelta' : 'vueltas'}
              </Text>
              {snapshot.items.map(({ id: itemId, exercise, workSecOverride }, index) => (
                <View
                  key={itemId}
                  style={{
                    minHeight: geometry.touchMin,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: spacing[12],
                    borderBottomWidth: stroke.divider,
                    borderBottomColor: colors.border,
                  }}
                >
                  <Text style={[typography.body, { flex: 1, color: colors.ink }]}>
                    {index + 1}. {exercise.name}
                  </Text>
                  <Text style={[typography.body, tabular, { color: colors.inkSoft }]}>
                    {formatDuration(workSecOverride ?? snapshot.routine.workSec)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
