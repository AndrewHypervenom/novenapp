import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Maximize2, Minimize2, Moon, Sun, X } from 'lucide-react';
import { useFontSize } from '../../context/FontSizeContext';
import { useTheme } from '../../context/ThemeContext';

const THEMES = [
  { dark: true, label: 'Noche', Icon: Moon },
  { dark: false, label: 'Alba', Icon: Sun },
];

const FullscreenButton = () => {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  // iPhone no permite pantalla completa a las páginas web
  if (!document.fullscreenEnabled) return null;

  const Icon = active ? Minimize2 : Maximize2;
  const toggle = () => {
    const request = active ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    request.catch(() => {});
  };

  return (
    <button type="button" onClick={toggle} className="btn btn-quiet mt-3 w-full">
      <Icon className="h-5 w-5" />
      {active ? 'Salir de pantalla completa' : 'Pantalla completa'}
    </button>
  );
};

const ReadingSettings = () => {
  const { fontSize, canIncrease, canDecrease, increaseFontSize, decreaseFontSize } = useFontSize();
  const { isDarkMode, setIsDarkMode } = useTheme();

  return (
    <Dialog.Root>
      <Dialog.Trigger className="icon-btn font-missal text-[1.35rem] font-semibold" aria-label="Letra y tema">
        <span aria-hidden="true">Aa</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content className="sheet" aria-describedby={undefined}>
          <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-ink/20" />
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-missal text-2xl font-medium">Letra y tema</Dialog.Title>
            <Dialog.Close className="icon-btn -mr-2" aria-label="Cerrar">
              <X className="h-6 w-6" />
            </Dialog.Close>
          </div>

          <p className="prayer flex min-h-[6.5rem] items-center justify-center py-2 text-center italic !text-gold">
            Dulce Jesús mío, mi Niño adorado
          </p>

          <div className="flex items-center justify-between rounded-full bg-ink/[0.08] p-1.5">
            <button
              type="button"
              onClick={decreaseFontSize}
              disabled={!canDecrease}
              className="icon-btn h-12 w-20 font-missal text-lg font-semibold"
              aria-label="Letra más pequeña"
            >
              A−
            </button>
            <span className="text-lg font-medium" aria-live="polite">
              {fontSize} %
            </span>
            <button
              type="button"
              onClick={increaseFontSize}
              disabled={!canIncrease}
              className="icon-btn h-12 w-20 font-missal text-2xl font-semibold"
              aria-label="Letra más grande"
            >
              A+
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-full bg-ink/[0.08] p-1.5">
            {THEMES.map(({ dark, label, Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => setIsDarkMode(dark)}
                aria-pressed={isDarkMode === dark}
                className={`flex h-12 items-center justify-center gap-2 rounded-full text-lg font-bold transition-colors ${
                  isDarkMode === dark ? 'bg-ink text-panel' : 'text-ink'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>

          <FullscreenButton />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default ReadingSettings;
