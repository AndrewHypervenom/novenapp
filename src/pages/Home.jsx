import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Candle, { CandleDefs } from '../components/scene/Candle';
import Star from '../components/scene/Star';
import { days, getDay } from '../content/novena';
import { useProgress } from '../context/ProgressContext';
import { useSeason } from '../lib/season';
import { startPandereta } from '../pandereta/usePandereta';

const FIRST = days[0].number;
const LAST = days[days.length - 1].number;
const FULL_HEIGHT = 104;
const UNEVEN = [0, 5, -3, 3, -5, 4, -2, 2, 0];

// Las velas de los días que ya pasaron se han ido gastando
function candleHeight(number, lit, today) {
  const natural = FULL_HEIGHT + UNEVEN[number - FIRST];
  return lit ? Math.max(38, natural - 8 - ((today ?? LAST) - number) * 7) : natural;
}

function describe({ day, season, done, started, justLit, allLit }) {
  const { number, ordinal, title, description } = day;
  const isToday = season.today === number;

  if (justLit && allLit && number === LAST) {
    return {
      rubric: '¡Feliz Navidad!',
      title: 'Las nueve velas están encendidas',
      text: 'Terminaste la novena. Que el Niño Jesús nazca hoy en tu casa.',
      action: 'Volver a rezar',
    };
  }
  if (justLit) {
    const next = getDay(number + 1);
    return {
      rubric: 'Encendiste tu vela',
      title,
      text: next
        ? `${isToday ? 'Mañana sigue' : 'Sigue'} el ${next.ordinal.toLowerCase()} día: ${next.title}.`
        : description,
      action: 'Volver a rezar',
    };
  }

  const waiting = season.phase === 'before' && number === FIRST;
  return {
    rubric: waiting
      ? `${season.daysLeft === 1 ? 'Falta 1 día' : `Faltan ${season.daysLeft} días`} para empezar`
      : isToday
        ? `Hoy es el ${ordinal.toLowerCase()} día`
        : `${ordinal} día, ${number} de diciembre`,
    title,
    text: description,
    action: done
      ? 'Volver a rezar'
      : started
        ? 'Seguir donde ibas'
        : isToday
          ? 'Rezar la novena de hoy'
          : 'Rezar este día',
  };
}

const Home = () => {
  const season = useSeason();
  const { isDone, stepOf } = useProgress();
  const { state } = useLocation();
  const lastLit = state?.lit;
  const [selected, setSelected] = useState(
    lastLit ?? season.today ?? (season.phase === 'after' ? LAST : FIRST),
  );

  const isLit = (number) =>
    isDone(number) ||
    season.phase === 'after' ||
    (season.phase === 'during' && number < season.today);

  const copy = describe({
    day: getDay(selected),
    season,
    done: isDone(selected),
    started: stepOf(selected) > 0,
    justLit: lastLit === selected,
    allLit: days.every(({ number }) => isLit(number)),
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 sm:px-6">
      <CandleDefs />

      <section
        aria-label="Los nueve días"
        className="relative h-[clamp(15.5rem,37dvh,25rem)] shrink-0"
        style={{ '--i': selected - FIRST }}
      >
        <span className="guiding-beam-soft">
          <span className="guiding-beam" />
        </span>
        <span className="guiding-star">
          <Star className="relative w-full" />
        </span>
        <ol className="absolute inset-x-0 bottom-0 grid grid-cols-9">
          {days.map(({ number, title }, index) => {
            const lit = isLit(number);
            const active = number === selected;
            return (
              <li key={number} className="flex">
                <button
                  type="button"
                  onClick={() => setSelected(number)}
                  aria-pressed={active}
                  aria-label={`${number} de diciembre, ${title}${lit ? ', vela encendida' : ''}`}
                  className="group flex w-full flex-col items-center justify-end rounded-xl"
                >
                  <span className={`candle-stand ${active ? 'is-active' : ''}`}>
                    <Candle
                      height={candleHeight(number, lit, season.today)}
                      lit={lit}
                      igniting={lastLit === number}
                      seed={index}
                    />
                  </span>
                  <span
                    className={`flex h-9 items-center font-missal text-lg transition-colors ${
                      active ? 'font-bold text-gold' : 'text-mist group-hover:text-ink'
                    }`}
                  >
                    {number}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        key={selected}
        aria-live="polite"
        className="mt-3 grid gap-x-14 gap-y-3 px-1 lg:mt-8 lg:grid-cols-[1.15fr_1fr] lg:items-end"
      >
        <div>
          <p className="rubric enter text-xl">{copy.rubric}</p>
          <h1
            className="headline enter mt-1 text-[clamp(2.9rem,13.4vw,5.6rem)]"
            style={{ '--enter-delay': '60ms' }}
          >
            {copy.title}
          </h1>
        </div>
        <div className="enter" style={{ '--enter-delay': '130ms' }}>
          <p className="text-pretty text-[1.13rem] leading-snug text-mist">{copy.text}</p>
          <Link to={`/day/${selected}`} className="btn btn-gold mt-5 w-full sm:w-auto sm:min-w-72">
            {copy.action}
            <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
          </Link>
        </div>
      </section>

      <Link to="/pandereta" onClick={startPandereta} className="pandereta-band mb-6 mt-10">
        <span className="relative z-10 block max-w-[50%] py-6 pl-6 sm:py-8 sm:pl-9">
          <span className="block font-missal text-3xl font-medium leading-none">Pandereta</span>
          <span className="mt-2 block text-[1.06rem] leading-snug text-[#ffe3cf]">
            Suena al agitar el celular, para los gozos.
          </span>
        </span>
        <img src="/assets/images/pandereta.webp" alt="" width="640" height="640" />
      </Link>
    </main>
  );
};

export default Home;
