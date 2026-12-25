import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Flame, Music } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Header from '../components/layout/Header';
import PanderetaIcon from '../components/ui/PanderetaIcon';
import Steps from '../components/ui/Steps';
import { estribillo, getDay, gozos } from '../content/novena';
import { GOZOS_STEP, useNovenaFlow } from '../lib/useNovenaFlow';
import { useSwipe } from '../lib/useSwipe';
import { useWakeLock } from '../lib/useWakeLock';
import { usePandereta } from '../pandereta/usePandereta';

// Se empieza cantando el estribillo; después, cada gozo lo repite al final
const PAGES = [{ label: 'Estribillo', lines: estribillo, opening: true }].concat(
  gozos.map((lines, index) => ({ label: `Gozo ${index + 1}`, lines })),
);

const isTouch = window.matchMedia('(pointer: coarse)').matches;
const HINTS = {
  granted: 'Agita el celular o toca el parche',
  denied: 'Tócala con el dedo. Para agitarla, vuelve a entrar y permite el movimiento.',
  unsupported: isTouch ? 'Tócala con el dedo, en el parche o en el aro' : 'Toca el parche, el aro o la barra espaciadora',
};

const Lines = ({ lines }) =>
  lines.map((line) => (
    <span key={line} className="block">
      {line}
    </span>
  ));

const Chorus = () => (
  <p className="chorus">
    <span className="rubric mb-0.5 block text-[0.86em] not-italic">Todos</span>
    <Lines lines={estribillo} />
  </p>
);

const PanderetaPrompt = ({ status, played, onStart }) => {
  if (!status.sound) {
    return (
      <button type="button" onClick={onStart} className="btn btn-gold">
        Tocar la pandereta
      </button>
    );
  }
  return (
    <p
      role="status"
      className={`max-w-[18.5rem] rounded-3xl bg-sky/85 px-4 py-2 text-center text-[1.06rem] leading-snug text-ink transition-opacity duration-700 ${
        played && status.motion !== 'denied' ? 'opacity-0' : ''
      }`}
    >
      {HINTS[status.motion]}
    </p>
  );
};

const GozosView = () => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const solo = pathname === '/pandereta';
  const day = getDay(params.get('dia'))?.number;
  const query = day ? `?dia=${day}` : '';

  const [page, setPage] = useState(0);
  const lyricsRef = useRef(null);
  const canvasRef = useRef(null);
  const padRef = useRef(null);
  const { status, view, played, pad, start } = usePandereta({ canvasRef, padRef, solo });
  const continueNovena = useNovenaFlow(day);
  useWakeLock();

  const { label, lines, opening } = PAGES[page];
  const isLast = page === PAGES.length - 1;
  const goTo = (next) => {
    if (next < 0 || next >= PAGES.length) return;
    setPage(next);
    lyricsRef.current?.scrollTo(0, 0);
  };
  const swipe = useSwipe({ onNext: () => goTo(page + 1), onPrevious: () => goTo(page - 1) });

  useEffect(() => {
    if (solo) return undefined;
    const onKeyDown = ({ key }) => {
      if (key === 'ArrowRight') setPage((current) => Math.min(current + 1, PAGES.length - 1));
      if (key === 'ArrowLeft') setPage((current) => Math.max(current - 1, 0));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [solo]);

  return (
    <div className="stage" data-solo={solo || undefined} data-opening={opening || undefined}>
      <canvas ref={canvasRef} className="stage-canvas" data-ready={view === 'ready' || undefined} aria-hidden="true" />

      <Header
        back={day ? `/day/${day}` : '/'}
        backLabel={day ? 'Volver a las oraciones' : undefined}
        title={solo ? 'Pandereta' : 'Gozos'}
        caption={solo ? 'Para los gozos de la novena' : opening ? 'Dulce Jesús mío' : `${label} de ${gozos.length}`}
      >
        <Link
          to={`${solo ? '/gozos' : '/pandereta'}${query}`}
          replace
          className="icon-btn"
          aria-label={solo ? 'Ver la letra de los gozos' : 'Ver solo la pandereta'}
        >
          {solo ? <Music className="h-6 w-6" /> : <PanderetaIcon className="h-6 w-6" />}
        </Link>
      </Header>

      {!solo && <Steps labels={PAGES.map((item) => item.label)} current={page} onSelect={goTo} />}

      <section ref={lyricsRef} className="stage-lyrics" {...(solo ? {} : swipe)}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={solo ? 'solo' : page}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="mx-auto w-fit"
          >
            {solo || opening ? (
              <p className="refrain">
                <Lines lines={estribillo} />
              </p>
            ) : (
              <>
                <p className="verse">
                  <Lines lines={lines} />
                </p>
                <Chorus />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      <div ref={padRef} className="stage-pad" role="application" aria-label="Pandereta: toca para que suene" {...pad}>
        {view !== 'ready' && <img src="/assets/images/pandereta.webp" alt="" draggable="false" />}
      </div>

      <div className="stage-controls">
        {!solo && (
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
            className="btn btn-quiet h-14 w-14 shrink-0 !px-0 disabled:opacity-30"
            aria-label="Gozo anterior"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
        )}

        <div className="flex min-h-14 flex-1 items-center justify-center">
          {isLast && !solo ? (
            day ? (
              <button type="button" onClick={() => continueNovena(GOZOS_STEP + 1)} className="btn btn-gold !px-5">
                <Flame className="h-5 w-5" />
                Encender la vela
              </button>
            ) : (
              <Link to="/" className="btn btn-gold !px-5">
                Volver al inicio
              </Link>
            )
          ) : (
            <PanderetaPrompt status={status} played={played} onStart={() => start()} />
          )}
        </div>

        {!solo && (
          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={isLast}
            className="btn btn-quiet h-14 w-14 shrink-0 !px-0 disabled:opacity-30"
            aria-label="Gozo siguiente"
          >
            <ArrowRight className="h-6 w-6" />
          </button>
        )}
      </div>
    </div>
  );
};

export default GozosView;
