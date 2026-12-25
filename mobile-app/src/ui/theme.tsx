import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { tokens, type Tokens } from '@/config/tokens';
import type { LineColor } from '@/api/types';
import { usePrefs } from '@/lib/prefs';

type Theme = { c: Tokens; dark: boolean; /** What is written on a full field of a line's colour. */ on: (line: LineColor) => string };
const Context = createContext<Theme | null>(null);
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { theme } = usePrefs(), system = useColorScheme(), dark = theme === 'system' ? system === 'dark' : theme === 'dark';
  const value = useMemo<Theme>(() => { const c: Tokens = dark ? tokens.dark : tokens.light; return { c, dark, on: (line) => (line === 'aubergine' ? c.onAubergine : c.onLine) }; }, [dark]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useTheme(): Theme { const t = useContext(Context); if (!t) throw new Error('useTheme needs a ThemeProvider'); return t; }
