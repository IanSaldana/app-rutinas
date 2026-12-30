import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/src/components/ui/PressableScale';
import { getProfile, updateProfile } from '@/src/data/db/repositories';
import { formatWeightInput, parseWeightKg } from '@/src/domain/perfil';
import type { AlertConfig, AlertEvent, Profile } from '@/src/domain/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors as palette,
  fontSize,
  fontStyle,
  geometry,
  layout,
  radii,
  spacing,
  typography,
} from '@/src/theme/tokens';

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

const WEEKLY_GOALS = [1, 2, 3, 4, 5, 6, 7] as const;

export function SettingsScreen() {
  const db = useSQLiteContext();
  const { colors, mode, setMode } = useTheme();
  const [alerts, setAlerts] = useState<AlertConfig | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getProfile(db)
        .then((profile) => {
          if (!active) return;
          setProfile(profile);
          setAlerts(profile.alerts);
          setWeight(profile.weightKg === null ? '' : formatWeightInput(profile.weightKg, profile.unit));
          setUnit(profile.unit);
          setWeeklyGoal(profile.weeklyGoal);
          setProfileError(null);
          setProfileSaved(false);
        })
        .catch((error: unknown) => {
          console.warn('No se pudieron cargar los datos del perfil', error);
          if (active) setProfileError('No se pudieron cargar los datos del perfil.');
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

  const changeUnit = (nextUnit: 'kg' | 'lb') => {
    if (nextUnit === unit) return;
    const kg = parseWeightKg(weight, unit);
    if (weight.trim() && kg === null) {
      setProfileError('Ingresa un peso válido antes de cambiar la unidad.');
      return;
    }
    setWeight(kg === null ? '' : formatWeightInput(kg, nextUnit));
    setUnit(nextUnit);
    setProfileError(null);
    setProfileSaved(false);
  };

  const saveProfile = async () => {
    if (!profile || savingProfile) return;
    const weightKg = parseWeightKg(weight, unit);
    if (weight.trim() && weightKg === null) {
      setProfileError('Ingresa un peso válido mayor que cero, o deja el campo vacío.');
      setProfileSaved(false);
      return;
    }
    setSavingProfile(true);
    setProfileError(null);
    setProfileSaved(false);
    try {
      const saved = await updateProfile(db, { weightKg, unit, weeklyGoal });
      setProfile(saved);
      setProfileSaved(true);
    } catch (error) {
      console.warn('No se pudieron guardar los datos del perfil', error);
      setProfileError('No se pudieron guardar los cambios. Vuelve a intentarlo.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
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
        <View style={{ gap: spacing[8] }}>
          <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
            Apariencia
          </Text>
          <View
            style={{
              flexDirection: 'row',
              padding: spacing[4],
              borderRadius: radii.pill,
              backgroundColor: colors.surface,
            }}
          >
            {([['light', 'Claro'], ['dark', 'Oscuro']] as const).map(([value, label]) => {
              const active = mode === value;
              return (
                <PressableScale
                  key={value}
                  onPress={() => setMode(value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tema ${label.toLowerCase()}`}
                  accessibilityState={{ selected: active }}
                  style={{
                    flex: 1,
                    minHeight: geometry.touchMin,
                    borderRadius: radii.pill,
                    backgroundColor: active ? colors.ink : colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={[typography.bodyBold, { color: active ? colors.surface : colors.ink }]}>
                    {label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>
        <View style={{ gap: spacing[8] }}>
          <Text accessibilityRole="header" style={[typography.bodyBold, { color: colors.ink }]}>
            Tus datos
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: radii.tile,
              paddingVertical: spacing[2],
              paddingHorizontal: spacing[14],
              gap: spacing[8],
            }}
          >
            <View
              style={{
                minHeight: layout.settingsRowHeight,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing[8],
              }}
            >
              <Text style={[typography.body, { color: colors.ink }]}>Peso</Text>
              <TextInput
                value={weight}
                onChangeText={(value) => {
                  setWeight(value);
                  setProfileSaved(false);
                }}
                placeholder="Sin registrar"
                placeholderTextColor={colors.inkSoft}
                keyboardType="decimal-pad"
                accessibilityLabel="Peso corporal"
                style={[
                  fontStyle(fontSize.base, 700),
                  {
                    flex: 1,
                    minWidth: 0,
                    minHeight: layout.settingsRowHeight,
                    color: colors.ink,
                    textAlign: 'right',
                  },
                ]}
              />
              {(['kg', 'lb'] as const).map((option) => {
                const active = unit === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => changeUnit(option)}
                    accessibilityRole="button"
                    accessibilityLabel={`Unidad ${option}`}
                    accessibilityState={{ selected: active }}
                    style={{
                      width: layout.onboardingUnitWidth,
                      minHeight: geometry.touchMin,
                      borderRadius: radii.field,
                      backgroundColor: active ? colors.ink : colors.chip,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={[typography.bodyBold, { color: active ? colors.surface : colors.ink }]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[typography.label, { color: colors.inkSoft }]}>
              Se usa solo para estimar las calorías. Puedes dejarlo vacío.
            </Text>
            <View style={{ gap: spacing[8] }}>
              <Text style={[typography.body, { color: colors.ink }]}>Objetivo semanal</Text>
              <View style={{ flexDirection: 'row', gap: spacing[2], marginHorizontal: -spacing[8] }}>
                {WEEKLY_GOALS.map((goal) => {
                  const active = weeklyGoal === goal;
                  return (
                    <Pressable
                      key={goal}
                      onPress={() => {
                        setWeeklyGoal(goal);
                        setProfileSaved(false);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${goal} sesiones por semana`}
                      accessibilityState={{ selected: active }}
                      style={{
                        flex: 1,
                        minWidth: geometry.touchMin,
                        minHeight: geometry.touchMin,
                        borderRadius: radii.lg,
                        backgroundColor: active ? colors.ink : colors.chip,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={[typography.bodyBold, { color: active ? colors.surface : colors.ink }]}>
                        {goal}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {(profileError || profileSaved) && (
              <Text
                accessibilityRole={profileError ? 'alert' : 'text'}
                style={[typography.label, { color: profileError ? colors.ink : colors.inkSoft }]}
              >
                {profileError ?? 'Cambios guardados.'}
              </Text>
            )}
            <Pressable
              onPress={() => void saveProfile()}
              disabled={savingProfile || !profile}
              accessibilityRole="button"
              accessibilityState={{ disabled: savingProfile || !profile }}
              style={{
                minHeight: geometry.touchMin,
                justifyContent: 'center',
                opacity: savingProfile || !profile ? layout.disabledOpacity : 1,
              }}
            >
              <Text style={[typography.bodyBold, { color: colors.ink }]}>
                {savingProfile ? 'Guardando…' : 'Guardar cambios'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
