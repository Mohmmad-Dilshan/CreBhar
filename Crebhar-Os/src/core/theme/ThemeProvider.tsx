import * as SystemUI from 'expo-system-ui';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform, useColorScheme } from 'react-native';

import { loadThemeMode, saveThemeMode } from '../storage/preferences';
import { palettes, resolveThemeMode, THEME_MODES } from './tokens';
import type { ResolvedTheme, ThemeColors, ThemeMode } from './types';

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  colors: ThemeColors;
  isReady: boolean;
  setMode: (nextMode: ThemeMode) => void;
  cycleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadThemeMode().then((saved) => {
      if (!active) return;
      setModeState(saved);
      setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const resolved = useMemo(() => resolveThemeMode(mode, systemScheme), [mode, systemScheme]);
  const colors = useMemo(() => palettes[resolved], [resolved]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [colors.bg]);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    void saveThemeMode(nextMode);
  }, []);

  const cycleMode = useCallback(() => {
    setModeState((prev) => {
      const idx = THEME_MODES.indexOf(prev);
      const next = THEME_MODES[(idx + 1) % THEME_MODES.length] ?? 'light';
      void saveThemeMode(next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolved, colors, isReady, setMode, cycleMode }),
    [mode, resolved, colors, isReady, setMode, cycleMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
