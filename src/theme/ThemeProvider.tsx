import { useSQLiteContext } from 'expo-sqlite';
import { AccessibilityInfo, Appearance } from 'react-native';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { updateProfile } from '@/src/data/db/repositories';
import { colors, darkColors } from './tokens';
import type { ThemeColors } from './tokens';

export type ThemeMode = 'light' | 'dark';

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  reducedMotion: boolean;
  setMode: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

export function ThemeProvider({
  initialMode,
  children,
}: {
  initialMode: ThemeMode;
  children: ReactNode;
}) {
  const db = useSQLiteContext();
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    Appearance.setColorScheme(mode);
  }, [mode]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    updateProfile(db, { theme: next }).catch((error: unknown) =>
      console.warn('No se pudo guardar el tema', error),
    );
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? darkColors : colors,
      reducedMotion,
      setMode,
    }),
    [mode, reducedMotion],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return value;
}
