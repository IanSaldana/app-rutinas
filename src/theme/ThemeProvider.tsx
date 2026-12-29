import { useSQLiteContext } from 'expo-sqlite';
import { AccessibilityInfo } from 'react-native';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { getProfile, updateProfile } from '@/src/data/db/repositories';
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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    getProfile(db).then((profile) => {
      if (active) setModeState(profile.theme);
    });
    return () => {
      active = false;
    };
  }, [db]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    void updateProfile(db, { theme: next });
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
