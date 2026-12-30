import { useFonts } from 'expo-font';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Suspense, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import 'react-native-reanimated';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/src/data/db/client';
import { getProfile } from '@/src/data/db/repositories';
import { OnboardingScreen } from '@/src/screens/OnboardingScreen';
import { cancelPhaseNotifications } from '@/src/services/notifications';
import { ThemeProvider, useTheme } from '@/src/theme/ThemeProvider';
import { colors as palette, geometry, spacing, typography } from '@/src/theme/tokens';
import type { Profile } from '@/src/domain/types';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

function AppNavigator() {
  const { colors, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          orientation: 'portrait_up',
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="editor" />
        <Stack.Screen name="seleccion-ejercicios" />
        <Stack.Screen name="preparacion" />
        <Stack.Screen name="reproductor" options={{ orientation: 'landscape', gestureEnabled: false }} />
        <Stack.Screen name="resumen" options={{ gestureEnabled: false }} />
        <Stack.Screen name="sesion/[id]" />
      </Stack>
    </>
  );
}

function RootContent() {
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<Pick<Profile, 'onboardingDone' | 'theme'> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    void cancelPhaseNotifications();
  }, []);

  useEffect(() => {
    let active = true;
    setFailed(false);
    getProfile(db)
      .then((found) => {
        if (active) setProfile(found);
      })
      .catch((error: unknown) => {
        console.warn('No se pudo leer el perfil', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [db, attempt]);

  if (failed) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: palette.canvas }}>
        <Pressable
          onPress={() => setAttempt((value) => value + 1)}
          accessibilityRole="button"
          style={{ minHeight: geometry.touchMin, justifyContent: 'center', padding: spacing[24] }}
        >
          <Text style={[typography.bodyBold, { color: palette.ink, textAlign: 'center' }]}>
            No se pudieron cargar tus datos. Toca para reintentar.
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!profile) return null;

  return (
    <ThemeProvider initialMode={profile.theme}>
      {!profile.onboardingDone ? (
        <OnboardingScreen onDone={() => setProfile({ ...profile, onboardingDone: true })} />
      ) : (
        <AppNavigator />
      )}
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Archivo: require('../assets/fonts/Archivo-Variable.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Suspense fallback={null}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDbIfNeeded} useSuspense>
          <RootContent />
        </SQLiteProvider>
      </Suspense>
    </GestureHandlerRootView>
  );
}
