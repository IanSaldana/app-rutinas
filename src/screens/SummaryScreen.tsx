import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatDuration } from '@/src/domain/defaults';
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

export function SummaryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    workSec?: string;
    restSec?: string;
    completed?: string;
    skipped?: string;
  }>();
  const workSec = Number(params.workSec) || 0;
  const restSec = Number(params.restSec) || 0;
  const rows = [
    ['Tiempo total', formatDuration(workSec + restSec)],
    ['Tiempo activo', formatDuration(workSec)],
    ['Descanso', formatDuration(restSec)],
    ['Ejercicios completados', String(Number(params.completed) || 0)],
    ['Ejercicios omitidos', String(Number(params.skipped) || 0)],
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView contentContainerStyle={{ padding: layout.screenPadding, gap: spacing[16] }}>
        <Text accessibilityRole="header" style={[typography.title, { color: colors.ink }]}>
          Resumen
        </Text>
        <View>
          {rows.map(([label, value]) => (
            <View
              key={label}
              accessible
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
              <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]}>{label}</Text>
              <Text style={[fontStyle(fontSize.base), tabular, { color: colors.inkSoft }]}>{value}</Text>
            </View>
          ))}
        </View>
        <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft }]}>
          Vista provisional: esta sesión todavía no se guarda en el historial.
        </Text>
      </ScrollView>
      <View style={{ paddingHorizontal: layout.screenPadding, paddingBottom: spacing[12] }}>
        <Pressable
          onPress={() => router.dismissAll()}
          accessibilityRole="button"
          style={{
            minHeight: geometry.buttonHeight,
            borderRadius: radii.cta,
            backgroundColor: palette.amber,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.cta, { color: palette.ink }]}>Volver al inicio</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
