import { createContext, useContext, useEffect, useState } from 'react';
import { readStored, store } from '../lib/storage';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  // La novena se reza de noche: sin preferencia guardada, arranca en modo oscuro.
  // index.html aplica la misma regla antes de pintar, para que no parpadee.
  const [isDarkMode, setIsDarkMode] = useState(() => readStored('theme') !== 'light');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDarkMode ? '#04071a' : '#bed0f0');
    store('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode((current) => !current);

  return (
    <ThemeContext.Provider value={{ isDarkMode, setIsDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
