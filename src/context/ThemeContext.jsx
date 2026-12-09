import { createContext, useContext, useEffect, useState } from 'react';
import { paintSystemBars } from '../lib/native.js';

// Tema: 'system' | 'light' | 'dark'. El atributo data-theme se pone ANTES de re-renderizar,
// así las gráficas leen ya los colores nuevos de las variables CSS.
const KEY = 'mg_theme';
const CHROME = { light: '#1c1b1a', dark: '#0e0e0e' };
const mq = window.matchMedia?.('(prefers-color-scheme: dark)');

const readPref = () => localStorage.getItem(KEY) || 'system';
const resolve = pref => (pref === 'dark' || (pref === 'system' && mq?.matches) ? 'dark' : 'light');

function applyTheme(pref) {
  const theme = resolve(pref);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', CHROME[theme]);
  paintSystemBars(theme);
  return theme;
}

const ThemeContext = createContext({ pref: 'system', theme: 'light', setPref: () => {} });

export function ThemeProvider({ children }) {
  const [pref, setPrefState] = useState(readPref);
  const [theme, setTheme] = useState(() => applyTheme(readPref()));

  const setPref = p => {
    localStorage.setItem(KEY, p);
    setTheme(applyTheme(p));
    setPrefState(p);
  };

  // En "Sistema" sigue al modo oscuro del móvil en vivo
  useEffect(() => {
    if (pref !== 'system' || !mq) return;
    const onChange = () => setTheme(applyTheme('system'));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  return <ThemeContext.Provider value={{ pref, theme, setPref }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
