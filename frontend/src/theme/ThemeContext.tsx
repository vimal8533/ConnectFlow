import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type VisualMode = 'standard' | 'shimmer';

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  visualMode: VisualMode;
  setTheme: (theme: ThemePreference) => void;
  setVisualMode: (mode: VisualMode) => void;
}

const THEME_STORAGE_KEY = 'connectflow.theme';
const VISUAL_MODE_STORAGE_KEY = 'connectflow.visualMode';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
}

function readStoredVisualMode(): VisualMode {
  if (typeof window === 'undefined') return 'standard';
  const stored = window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY);
  if (stored === 'standard' || stored === 'shimmer') return stored;
  return 'standard';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(readStoredTheme);
  const [visualMode, setVisualModeState] = useState<VisualMode>(readStoredVisualMode);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-visual', visualMode);
  }, [visualMode]);

  const setTheme = (nextTheme: ThemePreference) => {
    setThemeState(nextTheme);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  };

  const setVisualMode = (nextMode: VisualMode) => {
    setVisualModeState(nextMode);
    window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, nextMode);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        visualMode,
        setTheme,
        setVisualMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
