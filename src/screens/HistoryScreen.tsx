import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { listSessions } from '@/src/data/db/repositories';
import { formatDuration } from '@/src/domain/defaults';
import { buildCalendarDays, buildHistoryWeeks, localDateKey, sessionDateKey } from '@/src/domain/history';
import type { Session } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors as palette,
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

type HistoryView = 'list' | 'calendar';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

function sessionSubtitle(session: Session): string {
  const date = new Date(session.startedAt);
  const day = Number.isNaN(date.getTime())
    ? 'Fecha desconocida'
    : date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const calories = session.calories === null ? '' : ` · ${session.calories} kcal aprox.`;
  const incomplete = session.incomplete ? ' · Incompleta' : '';
  return `${day}${calories}${incomplete}`;
}

function SessionRow({ session, onPress }: { session: Session; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${session.routineName}, ${sessionSubtitle(session)}, ${formatDuration(session.totalSec)}`}
      style={{
        minHeight: layout.historySessionRowHeight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing[12],
        borderTopWidth: stroke.divider,
        borderTopColor: colors.border,
      }}
    >
      <View style={{ flex: 1, gap: spacing[4] }}>
        <Text numberOfLines={1} style={[fontStyle(fontSize.lg, 600), { color: colors.ink }]}>
          {session.routineName}
        </Text>
        <Text numberOfLines={2} style={[typography.label, { color: colors.inkSoft }]}>
          {sessionSubtitle(session)}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: spacing[4] }}>
        <Text style={[fontStyle(fontSize.lg, 700), tabular, { color: colors.ink }]}>
          {formatDuration(session.totalSec)}
        </Text>
        <Text style={[typography.label, { color: colors.inkSoft }]}>
          {session.rating === null ? 'Sin calificar' : `${session.rating} de 5 estrellas`}
        </Text>
      </View>
    </Pressable>
  );
}

export function HistoryScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useTheme();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyView, setHistoryView] = useState<HistoryView>('list');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string | null>(() => localDateKey(new Date()));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      listSessions(db)
        .then((items) => {
          if (active) {
            setSessions(items);
            setError(null);
          }
        })
        .catch((cause: unknown) => {
          console.warn('No se pudo cargar el historial', cause);
          if (active) setError('No se pudo cargar el historial.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [db]),
  );

  const weekSummary = useMemo(() => buildHistoryWeeks(sessions), [sessions]);
  const maximumMinutes = Math.max(1, ...weekSummary.weeks.map((week) => week.minutes));
  const days = useMemo(() => buildCalendarDays(month), [month]);
  const sessionsByDate = useMemo(() => {
    const groups = new Map<string, Session[]>();
    for (const session of sessions) {
      const key = sessionDateKey(session);
      if (!key) continue;
      const group = groups.get(key) ?? [];
      group.push(session);
      groups.set(key, group);
    }
    return groups;
  }, [sessions]);
  const visibleSessions =
    historyView === 'calendar'
      ? selectedDate
        ? sessionsByDate.get(selectedDate) ?? []
        : []
      : sessions;
  const monthLabel = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  const changeMonth = (delta: number) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(nextMonth);
    setSelectedDate(null);
  };

  const openSession = (session: Session) => {
    router.push({ pathname: '/sesion/[id]', params: { id: session.id } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: layout.screenPadding,
          paddingTop: spacing[24],
          paddingBottom: spacing[24],
          gap: spacing[24],
        }}
      >
        <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
          Historial
        </Text>

        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing[8] }}>
            <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
              Minutos por semana
            </Text>
            <Text style={[fontStyle(fontSize.md), { color: colors.inkSoft }]}>
              Racha: {weekSummary.streakWeeks} {weekSummary.streakWeeks === 1 ? 'semana' : 'semanas'}
            </Text>
          </View>
          <View
            style={{
              height: layout.weekChartHeight,
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: spacing[8],
              marginTop: spacing[14],
            }}
          >
            {weekSummary.weeks.map((week, index) => (
              <View key={week.label} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                <Text style={[fontStyle(fontSize.sm, 700), tabular, { color: colors.ink, marginBottom: spacing[6] }]}>
                  {week.minutes}
                </Text>
                <View
                  accessibilityLabel={`${week.label}: ${week.minutes} minutos`}
                  style={{
                    width: '100%',
                    maxWidth: layout.weekBarActive,
                    height: Math.max(
                      spacing[4],
                      (week.minutes / maximumMinutes) * layout.weekBarMaxHeight,
                    ),
                    borderRadius: radii.md,
                    backgroundColor: index === weekSummary.weeks.length - 1 ? palette.amber : colors.ink,
                  }}
                />
                <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing[6] }]}>
                  {week.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', padding: spacing[4], borderRadius: radii.pill, backgroundColor: colors.surface }}>
          {([
            ['list', 'Lista'],
            ['calendar', 'Calendario'],
          ] as const).map(([view, label]) => {
            const active = historyView === view;
            return (
              <Pressable
                key={view}
                onPress={() => setHistoryView(view)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  minHeight: geometry.touchMin,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radii.pill,
                  backgroundColor: active ? colors.ink : colors.surface,
                }}
              >
                <Text style={[typography.bodyBold, { color: active ? colors.surface : colors.ink }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {historyView === 'calendar' && (
          <View style={{ gap: spacing[12] }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable
                onPress={() => changeMonth(-1)}
                accessibilityRole="button"
                accessibilityLabel="Mes anterior"
                style={{ width: geometry.touchMin, height: geometry.touchMin, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={[fontStyle(fontSize.display, 400), { color: colors.ink }]}>‹</Text>
              </Pressable>
              <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
                {monthLabel}
              </Text>
              <Pressable
                onPress={() => changeMonth(1)}
                accessibilityRole="button"
                accessibilityLabel="Mes siguiente"
                style={{ width: geometry.touchMin, height: geometry.touchMin, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={[fontStyle(fontSize.display, 400), { color: colors.ink }]}>›</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {WEEKDAYS.map((day) => (
                <Text
                  key={day}
                  style={[
                    typography.captionBold,
                    { flex: 1, height: layout.historyDayHeight, color: colors.inkSoft, textAlign: 'center', textAlignVertical: 'center' },
                  ]}
                >
                  {day}
                </Text>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {days.map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={{ width: '14.2857%', height: layout.historyDayHeight }} />;
                }
                const key = localDateKey(date);
                const count = sessionsByDate.get(key)?.length ?? 0;
                const selected = selectedDate === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setSelectedDate(key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}${count ? `, ${count} ${count === 1 ? 'sesión' : 'sesiones'}` : ', sin sesiones'}`}
                    accessibilityState={{ selected }}
                    style={{
                      width: '14.2857%',
                      height: layout.historyDayHeight,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      style={{
                        width: geometry.touchMin,
                        height: geometry.touchMin,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: radii.round,
                        backgroundColor: selected ? colors.ink : colors.canvas,
                      }}
                    >
                      <Text style={[typography.body, { color: selected ? colors.surface : colors.ink }]}>
                        {date.getDate()}
                      </Text>
                      {count > 0 && (
                        <View
                          style={{
                            position: 'absolute',
                            bottom: spacing[4],
                            width: spacing[4],
                            height: spacing[4],
                            borderRadius: radii.round,
                            backgroundColor: selected ? palette.amber : palette.amberDeep,
                          }}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {selectedDate && (
              <Text style={[typography.label, { color: colors.inkSoft }]}>
                {selectedDate === localDateKey(new Date())
                  ? 'Sesiones de hoy'
                  : new Date(`${selectedDate}T12:00:00`).toLocaleDateString('es-ES', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
              </Text>
            )}
          </View>
        )}

        <View>
          <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink, marginBottom: spacing[8] }]}>
            {historyView === 'calendar' ? 'Sesiones del día' : 'Sesiones'}
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={[typography.body, { color: colors.ink }]}>
              {error}
            </Text>
          ) : loading ? (
            <Text style={[typography.body, { color: colors.inkSoft }]}>Cargando historial…</Text>
          ) : visibleSessions.length > 0 ? (
            visibleSessions.map((session) => (
              <SessionRow key={session.id} session={session} onPress={() => openSession(session)} />
            ))
          ) : (
            <Text style={[typography.body, { color: colors.inkSoft, paddingVertical: spacing[12] }]}>
              {historyView === 'calendar'
                ? selectedDate
                  ? 'No hay sesiones en este día.'
                  : `No hay sesiones en ${monthLabel}. Selecciona un día para consultar.`
                : 'Tus sesiones guardadas aparecerán aquí.'}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
