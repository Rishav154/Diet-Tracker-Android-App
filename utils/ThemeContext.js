import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from './theme';

const PREF_KEY = '@diet_tracker:theme_pref'; // 'light' | 'dark' | 'system'

const ThemeContext = createContext();

/**
 * ThemeProvider
 *
 * - On first launch, follows system appearance.
 * - User can override with toggleTheme() which cycles: system → light → dark → system.
 * - Persists user preference to AsyncStorage.
 */
export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme(); // 'light' | 'dark' | null
  const [pref, setPref] = useState('system');   // 'system' | 'light' | 'dark'
  const [loaded, setLoaded] = useState(false);

  // Load saved preference
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(PREF_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setPref(saved);
        }
      } catch (e) {
        // ignore
      }
      setLoaded(true);
    })();
  }, []);

  // Resolve actual mode
  const resolvedMode = useMemo(() => {
    if (pref === 'system') return systemScheme === 'dark' ? 'dark' : 'light';
    return pref;
  }, [pref, systemScheme]);

  const theme = resolvedMode === 'dark' ? darkTheme : lightTheme;

  const isDark = resolvedMode === 'dark';

  // Toggle: system → dark → light → system
  const toggleTheme = async () => {
    let next;
    if (pref === 'system') next = 'dark';
    else if (pref === 'dark') next = 'light';
    else next = 'system';

    setPref(next);
    try {
      await AsyncStorage.setItem(PREF_KEY, next);
    } catch (e) {
      // ignore
    }
  };

  // Provide a way to explicitly set the pref
  const setThemePref = async (value) => {
    setPref(value);
    try {
      await AsyncStorage.setItem(PREF_KEY, value);
    } catch (e) {
      // ignore
    }
  };

  const value = useMemo(() => ({
    theme,
    isDark,
    pref,
    toggleTheme,
    setThemePref,
    loaded,
  }), [theme, isDark, pref, loaded]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * Hook to consume the current theme.
 * Returns { theme, isDark, pref, toggleTheme, setThemePref }
 */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
