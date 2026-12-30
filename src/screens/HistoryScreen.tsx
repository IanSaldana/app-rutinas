import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SessionEditModal } from '@/src/components/history/SessionEditModal';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { StateMessage } from '@/src/components/ui/StateMessage';
import { deleteSession, listSessions } from '@/src/data/db/repositories';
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

function SessionRow({
  session,
  onPress,
  onEdit,
  onDelete,
}: {
  session: Session;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const swipeable = useRef<SwipeableMethods>(null);
  const run = (action: () => void) => {
    swipeable.current?.close();
    action();
  };
  return (
    <ReanimatedSwipeable
      ref={swipeable}
      overshootLeft={false}
      renderLeftActions={() => (
        <View style={{ flexDirection: 'row' }}>
          {(
            [
              ['Editar', colors.brand, colors.onBrand, onEdit],
              ['Eliminar', palette.amber, colors.onAccent, onDelete],
            ] as const
          ).map(([label, background, color, action]) => (
            <Pressable
              key={label}
              onPress={() => run(action)}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${session.routineName}`}
              style={{
                minWidth: layout.historyActionWidth,
                paddingHorizontal: spacing[8],
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: background,
              }}
            >
              <Text style={[typography.bodyBold, { color }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${session.routineName}, ${sessionSubtitle(session)}, ${formatDuration(session.totalSec)}`}
        accessibilityActions={[
          { name: 'edit', label: 'Editar' },
          { name: 'delete', label: 'Eliminar' },
        ]}
        onAccessibilityAction={(event) => run(event.nativeEvent.actionName === 'edit' ? onEdit : onDelete)}
        style={{
          minHeight: layout.historySessionRowHeight,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing[12],
          borderTopWidth: stroke.divider,
          borderTopColor: colors.border,
          backgroundColor: colors.canvas,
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
    </ReanimatedSwipeable>
  );
}

export function HistoryScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useTheme();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [historyView, setHistoryView] = useState<HistoryView>('list');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string | null>(() => localDateKey(new Date()));
  const [editing, setEditing] = useState<Session | null>(null);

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
    }, [db, reload]),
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

  const confirmDelete = (session: Session) => {
    Alert.alert('¿Eliminar sesión?', `Se borrará "${session.routineName}" del historial.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          deleteSession(db, session.id)
            .then(() => setReload((value) => value + 1))
            .catch((cause: unknown) => {
              console.warn('No se pudo eliminar la sesión', cause);
              Alert.alert('No se pudo eliminar', 'Vuelve a intentarlo.');
            });
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={error || loading ? [] : visibleSessions}
        keyExtractor={(session) => session.id}
        renderItem={({ item }) => (
          <SessionRow
            session={item}
            onPress={() => openSession(item)}
            onEdit={() => setEditing(item)}
            onDelete={() => confirmDelete(item)}
          />
        )}
        contentContainerStyle={{
          paddingHorizontal: layout.screenPadding,
          paddingTop: spacing[24],
          paddingBottom: spacing[24],
        }}
        ListEmptyComponent={
          error ? (
            <StateMessage alert message={error} actionLabel="Reintentar" onAction={() => setReload((value) => value + 1)} />
          ) : loading ? (
            <StateMessage message="Cargando historial…" />
          ) : historyView === 'calendar' ? (
            <StateMessage
              message={
                selectedDate
                  ? 'No hay sesiones en este día.'
                  : `No hay sesiones en ${monthLabel}. Selecciona un día para consultar.`
              }
            />
          ) : (
            <StateMessage
              message="Tus sesiones guardadas aparecerán aquí."
              actionLabel="Elegir una rutina"
              onAction={() => router.navigate('/(tabs)')}
            />
          )
        }
        ListHeaderComponent={
          <View style={{ gap: spacing[24], paddingBottom: spacing[8] }}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
          Historial
        </Text>

        <View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing[8] }}>
            <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
              Minutos por semana
            </Text>
            <Text style={[fontStyle(fontSize.md), { color: colors.inkSoft }]}>
              Racha: {weekSummary.streakWeeks} {weekSummary.streakWeeks === 1 ? 'semana' : 'semanas'}
            </Text>
          </View>
          <View
            style={{
              minHeight: layout.weekChartHeight,
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: spacing[8],
              marginTop: spacing[14],
            }}
          >
            {weekSummary.weeks.map((week, index) => (
              <View
                key={week.label}
                accessible
                accessibilityLabel={`${week.label}: ${week.minutes} minutos`}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
              >
                <Text style={[fontStyle(fontSize.sm, 700), tabular, { color: colors.ink, marginBottom: spacing[6] }]}>
                  {week.minutes}
                </Text>
                <View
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
              <PressableScale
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
              </PressableScale>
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
                <Text allowFontScaling={false} style={[fontStyle(fontSize.display, 400), { color: colors.ink }]}>‹</Text>
              </Pressable>
              <Text accessibilityRole="header" style={[typography.bodyBold, { flexShrink: 1, color: colors.ink }]}>
                {monthLabel}
              </Text>
              <Pressable
                onPress={() => changeMonth(1)}
                accessibilityRole="button"
                accessibilityLabel="Mes siguiente"
                style={{ width: geometry.touchMin, height: geometry.touchMin, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text allowFontScaling={false} style={[fontStyle(fontSize.display, 400), { color: colors.ink }]}>›</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {WEEKDAYS.map((day) => (
                <View
                  key={day}
                  style={{ flex: 1, minHeight: layout.historyDayHeight, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={[typography.captionBold, { color: colors.inkSoft }]}>{day}</Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {days.map((date, index) => {
                if (!date) {
                  return <View key={`empty-${index}`} style={{ width: layout.calendarDayWidth, height: layout.historyDayHeight }} />;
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
                      width: layout.calendarDayWidth,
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
                      <Text
                        maxFontSizeMultiplier={layout.largeTextScale}
                        style={[typography.body, { color: selected ? colors.surface : colors.ink }]}
                      >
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

            <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
              {historyView === 'calendar' ? 'Sesiones del día' : 'Sesiones'}
            </Text>
          </View>
        }
      />
      {editing && (
        <SessionEditModal
          session={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setReload((value) => value + 1);
          }}
        />
      )}
    </SafeAreaView>
  );
}
