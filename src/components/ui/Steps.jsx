// Avance por tramos: muestra por dónde vamos y permite saltar a cualquier parte
const Steps = ({ labels, current, onSelect }) => (
  <nav aria-label="Avance" className="relative z-10 mx-auto flex w-full max-w-2xl px-4">
    {labels.map((label, index) => (
      <button
        key={label}
        type="button"
        onClick={() => onSelect(index)}
        aria-label={label}
        aria-current={index === current ? 'step' : undefined}
        className="group flex h-7 flex-1 items-center px-[3px]"
      >
        <span
          className={`h-1 w-full rounded-full transition-colors duration-300 ${
            index === current ? 'bg-gold' : index < current ? 'bg-gold/45' : 'bg-ink/15 group-hover:bg-ink/30'
          }`}
        />
      </button>
    ))}
  </nav>
);

export default Steps;
