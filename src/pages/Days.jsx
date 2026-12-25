import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { days } from '../content/novena';
import { useSeason } from '../lib/season';

const DayItem = ({ day, isToday, open, onToggle }) => {
  const { number, ordinal, title, description, paragraphs } = day;
  const panelId = `dia-${number}`;

  return (
    <li className="border-t border-ink/[0.12] last:border-b">
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-start gap-4 py-5 text-left sm:gap-6"
        >
          <span className="old-figures w-14 shrink-0 font-missal text-5xl font-medium leading-none text-gold sm:w-20 sm:text-6xl">
            {number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="rubric block text-lg leading-tight">
              {isToday ? `Hoy, ${ordinal.toLowerCase()} día` : `${ordinal} día`}
            </span>
            <span className="block font-missal text-[1.9rem] font-medium leading-tight tracking-tight sm:text-4xl">
              {title}
            </span>
            {!open && (
              <span className="mt-1.5 line-clamp-2 text-[1.06rem] font-medium leading-snug text-mist">
                {description}
              </span>
            )}
          </span>
          <ChevronDown
            className={`mt-3 h-6 w-6 shrink-0 text-mist transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>
      <div
        id={panelId}
        className="grid transition-[grid-template-rows] duration-500 ease-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden" inert={open ? undefined : ''}>
          <div className="prayer pb-2 sm:pl-[6.5rem]">
            {paragraphs.map((paragraph, index) => (
              <p key={index} className={index === 0 ? 'drop-cap' : undefined}>
                {paragraph}
              </p>
            ))}
          </div>
          <Link to={`/day/${number}`} className="btn btn-gold mb-8 mt-5 w-full sm:ml-[6.5rem] sm:w-auto">
            Rezar este día
            <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
          </Link>
        </div>
      </div>
    </li>
  );
};

const DaysView = () => {
  const { today } = useSeason();
  const [openDay, setOpenDay] = useState(null);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-12 pt-4">
      <h1 className="headline enter text-[clamp(2.9rem,13vw,4.8rem)]">Los nueve días</h1>
      <p className="enter mb-7 mt-3 text-[1.13rem] text-mist" style={{ '--enter-delay': '60ms' }}>
        La oración de cada día, del 16 al 24 de diciembre.
      </p>
      <ol className="enter" style={{ '--enter-delay': '120ms' }}>
        {days.map((day) => (
          <DayItem
            key={day.number}
            day={day}
            isToday={day.number === today}
            open={openDay === day.number}
            onToggle={() => setOpenDay(openDay === day.number ? null : day.number)}
          />
        ))}
      </ol>
    </main>
  );
};

export default DaysView;
