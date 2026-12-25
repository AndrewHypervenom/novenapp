import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, Flame } from 'lucide-react';
import { Navigate, useParams } from 'react-router-dom';
import Header from '../components/layout/Header';
import Steps from '../components/ui/Steps';
import { getDay, novenaOrder, prayers, responses } from '../content/novena';
import { useProgress } from '../context/ProgressContext';
import { GOZOS_STEP, useNovenaFlow } from '../lib/useNovenaFlow';
import { useSwipe } from '../lib/useSwipe';
import { useWakeLock } from '../lib/useWakeLock';
import { wakePandereta } from '../pandereta/usePandereta';

const buildSteps = (day) =>
  novenaOrder.map((id) => {
    if (id === 'gozos') return { id, title: 'Gozos' };
    if (id === 'dia') {
      return {
        id,
        title: day.title,
        intro: `Oración para el ${day.number} de diciembre`,
        paragraphs: day.paragraphs,
        rubric: { text: 'Se hace la petición' },
      };
    }
    return prayers.find((prayer) => prayer.id === id);
  });

// Lo que se responde al terminar la oración, con el texto a la mano
const Rubric = ({ text, response }) => {
  if (!response) return <p className="rubric mt-8 text-[1.35rem]">{text}</p>;

  return (
    <details className="group mt-8">
      <summary className="rubric flex min-h-11 cursor-pointer list-none items-center gap-2 text-[1.35rem] [&::-webkit-details-marker]:hidden">
        {text}
        <ChevronDown className="h-5 w-5 shrink-0 transition-transform duration-300 group-open:rotate-180" />
      </summary>
      <p className="prayer pt-2">{responses[response].text}</p>
    </details>
  );
};

const Reader = ({ day }) => {
  const steps = useMemo(() => buildSteps(day), [day]);
  const { stepOf } = useProgress();
  const goTo = useNovenaFlow(day.number);
  useWakeLock();

  // Al volver de los gozos se retoma la oración anterior
  const saved = Math.min(stepOf(day.number), steps.length - 1);
  const current = saved === GOZOS_STEP ? Math.max(0, saved - 1) : saved;
  const step = steps[current];
  const next = steps[current + 1];

  const forward = () => {
    if (current + 1 === GOZOS_STEP) wakePandereta();
    goTo(current + 1);
  };
  const backward = () => current > 0 && goTo(current - 1);
  const swipe = useSwipe({ onNext: forward, onPrevious: backward });

  return (
    <div className="min-h-dvh pb-40" {...swipe}>
      <div className="sticky top-0 z-20 bg-gradient-to-b from-[rgb(var(--sky-top))] from-80% to-transparent pb-3">
        <Header back="/" title={`${day.ordinal} día`} caption={`${day.number} de diciembre`} />
        <Steps labels={steps.map(({ title }) => title)} current={current} onSelect={goTo} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.article
          key={step.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="mx-auto max-w-2xl px-6 pt-5"
        >
          {step.intro && <p className="rubric mb-1 text-xl">{step.intro}</p>}
          <h1 className="headline mb-7 text-[clamp(2.5rem,11.4vw,4.4rem)]">{step.title}</h1>
          <div className="prayer">
            {step.paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'drop-cap' : undefined}>
                {paragraph}
              </p>
            ))}
          </div>
          {step.rubric && <Rubric {...step.rubric} />}
        </motion.article>
      </AnimatePresence>

      <footer className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-sky from-55% to-transparent pt-10">
        <div className="pointer-events-auto mx-auto flex max-w-2xl gap-3 px-5 pb-5">
          <button
            type="button"
            onClick={backward}
            disabled={current === 0}
            className="btn btn-quiet w-16 shrink-0 bg-panel !px-0 disabled:opacity-40"
            aria-label="Anterior"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <button type="button" onClick={forward} className="btn btn-gold min-w-0 flex-1 !px-6">
            <span className="truncate">{next ? (next.short ?? next.title) : 'Encender la vela'}</span>
            {next ? <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={2.5} /> : <Flame className="h-5 w-5 shrink-0" />}
          </button>
        </div>
      </footer>
    </div>
  );
};

const DayView = () => {
  const { dayNumber } = useParams();
  const day = getDay(dayNumber);
  if (!day) return <Navigate to="/" replace />;
  return <Reader key={day.number} day={day} />;
};

export default DayView;
