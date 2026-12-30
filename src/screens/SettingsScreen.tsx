import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfile, updateProfile } from '@/src/data/db/repositories';
import type { AlertConfig, AlertEvent } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import { colors as palette, layout, radii, spacing, typography } from '@/src/theme/tokens';

const GROUPS: { title: string; rows: { key: AlertEvent; label: string }[] }[] = [
  {
    title: 'Avisos durante la rutina',
    rows: [
      { key: 'sounds', label: 'Sonidos' },
      { key: 'vibration', label: 'Vibración' },
      { key: 'voice', label: 'Voz con el próximo ejercicio' },
    ],
  },
  {
    title: 'Cuándo avisar',
    rows: [
      { key: 'countdown', label: 'Cuenta regresiva' },
      { key: 'start', label: 'Inicio del ejercicio' },
      { key: 'tenSeconds', label: 'Aviso a los 10 segundos' },
      { key: 'rest', label: 'Descanso' },
      { key: 'finish', label: 'Fin de la rutina' },
      { key: 'sideSwitch', label: 'Cambio de lado' },
    ],
  },
];

export function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [alerts, setAlerts] = useState<AlertConfig | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getProfile(db).then((profile) => {
        if (active) setAlerts(profile.alerts);
      });
      return () => {
        active = false;
      };
    }, [db]),
  );

  const toggle = (key: AlertEvent) => {
    if (!alerts) return;
    const next = { ...alerts, [key]: !alerts[key] };
    setAlerts(next);
    updateProfile(db, { alerts: next }).catch((error: unknown) =>
      console.warn('No se pudieron guardar los avisos', error),
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: layout.screenPadding,
          paddingTop: spacing[24],
          paddingBottom: spacing[24],
          gap: spacing[20],
        }}
      >
        <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
          Ajustes
        </Text>
        {alerts &&
          GROUPS.map((group) => (
            <View key={group.title} style={{ gap: spacing[8] }}>
              <Text
                accessibilityRole="header"
                style={[typography.bodyBold, { color: colors.ink }]}
              >
                {group.title}
              </Text>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: radii.tile,
                  paddingVertical: spacing[2],
                  paddingHorizontal: spacing[18],
                }}
              >
                {group.rows.map(({ key, label }) => (
                  <Pressable
                    key={key}
                    onPress={() => toggle(key)}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: alerts[key] }}
                    accessibilityLabel={label}
                    style={{
                      minHeight: layout.settingsRowHeight,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: spacing[12],
                    }}
                  >
                    <Text style={[typography.body, { flex: 1, color: colors.ink }]}>{label}</Text>
                    <View
                      pointerEvents="none"
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      <Switch
                        value={alerts[key]}
                        trackColor={{ false: palette.chipMuted, true: colors.ink }}
                        ios_backgroundColor={palette.chipMuted}
                        thumbColor={colors.surface}
                      />
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
