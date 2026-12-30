import { useFonts } from 'expo-font';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Suspense, useEffect, useState } from 'react';
import 'react-native-reanimated';

import { DATABASE_NAME, migrateDbIfNeeded } from '@/src/data/db/client';
import { getProfile } from '@/src/data/db/repositories';
import { OnboardingScreen } from '@/src/screens/OnboardingScreen';
import { cancelPhaseNotifications } from '@/src/services/notifications';
import { ThemeProvider } from '@/src/theme/ThemeProvider';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

function RootContent() {
  const db = useSQLiteContext();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    void cancelPhaseNotifications();
  }, []);

  useEffect(() => {
    let active = true;
    getProfile(db).then((profile) => {
      if (active) setOnboardingDone(profile.onboardingDone);
    });
    return () => {
      active = false;
    };
  }, [db]);

  if (onboardingDone === null) return null;

  return (
    <ThemeProvider>
      {!onboardingDone ? (
        <OnboardingScreen onDone={() => setOnboardingDone(true)} />
      ) : (
        <Stack screenOptions={{ headerShown: false, orientation: 'portrait_up' }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="editor" />
          <Stack.Screen name="seleccion-ejercicios" />
          <Stack.Screen name="preparacion" />
          <Stack.Screen name="reproductor" options={{ orientation: 'landscape', gestureEnabled: false }} />
          <Stack.Screen name="resumen" options={{ gestureEnabled: false }} />
          <Stack.Screen name="sesion/[id]" />
        </Stack>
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
