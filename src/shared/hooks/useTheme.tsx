import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ThemeContext, type TemaApp } from './themeContext';

const STORAGE_KEY = 'rodavolt_theme';

function lerTemaInicial(): TemaApp {
  if (typeof window === 'undefined') return 'light';
  try {
    const salvo = window.localStorage.getItem(STORAGE_KEY);
    if (salvo === 'dark' || salvo === 'light') return salvo;
  } catch {
    // ignora erro de privacidade
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function aplicarTemaNoDom(tema: TemaApp) {
  if (typeof document === 'undefined') return;
  const isDark = tema === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#040812' : '#2389FF');
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<TemaApp>(() => lerTemaInicial());

  useEffect(() => {
    aplicarTemaNoDom(tema);
    try {
      window.localStorage.setItem(STORAGE_KEY, tema);
    } catch {
      // ignora erro de privacidade
    }
  }, [tema]);

  const definirTema = useCallback((novo: TemaApp) => {
    setTema(novo);
  }, []);

  const alternarTema = useCallback(() => {
    setTema((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ThemeContext.Provider value={{ tema, isDark: tema === 'dark', definirTema, alternarTema }}>
      {children}
    </ThemeContext.Provider>
  );
}
