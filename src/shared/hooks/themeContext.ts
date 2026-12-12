import { createContext, useContext } from 'react';

export type TemaApp = 'light' | 'dark';

export type ThemeContextValue = {
  tema: TemaApp;
  isDark: boolean;
  definirTema: (tema: TemaApp) => void;
  alternarTema: () => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  }
  return ctx;
}
