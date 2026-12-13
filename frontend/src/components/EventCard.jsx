const CARD_PALETTES = [
  { bg: 'bg-[#3B5268]', text: 'text-[#F4F0E6]', ring: 'stroke-[#F4F0E6]/25' },
  { bg: 'bg-[#B85332]', text: 'text-[#F4F0E6]', ring: 'stroke-[#F4F0E6]/25' },
  { bg: 'bg-[#D1B263]', text: 'text-[#181615]', ring: 'stroke-[#181615]/15' },
  { bg: 'bg-[#181615]', text: 'text-[#F4F0E6]', ring: 'stroke-[#F4F0E6]/20' },
  { bg: 'bg-[#8EA48B]', text: 'text-[#181615]', ring: 'stroke-[#181615]/15' },
];

export function formatEventDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Date TBA';
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EventCard({ event, index = 0, onBook }) {
  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
  const isSoldOut = Number(event.available_seats) <= 0;
  const hasStarted = new Date(event.event_date).getTime() <= Date.now();
  const isDisabled = isSoldOut || hasStarted;

  let buttonLabel = 'BOOK TICKETS';
  if (isSoldOut) {
    buttonLabel = 'SOLD OUT';
  } else if (hasStarted) {
    buttonLabel = 'EVENT STARTED';
  }

  return (
    <article className="border-2 border-[#181615] bg-white brutal-shadow flex flex-col justify-between overflow-hidden">
      <div
        className={`${palette.bg} ${palette.text} relative p-5 min-h-[210px] flex flex-col justify-between border-b-2 border-[#181615] overflow-hidden`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 160 160"
          className="absolute -right-8 top-6 w-40 h-40 pointer-events-none"
          fill="none"
        >
          <circle cx="80" cy="80" r="56" className={palette.ring} strokeWidth="1.5" />
          <circle cx="96" cy="94" r="56" className={palette.ring} strokeWidth="1.5" />
        </svg>

        <div className="relative flex items-center justify-between font-mono-label text-[11px] uppercase tracking-widest opacity-85">
          <span>NO. {String(index + 1).padStart(2, '0')}</span>
          <span>{event.event_code}</span>
        </div>

        <div className="relative mt-8">
          <span className="inline-block font-mono-label text-[10px] uppercase tracking-widest px-2 py-0.5 border border-current mb-2">
            {event.category}
          </span>
          <h3 className="font-display text-2xl leading-tight uppercase tracking-tight">
            {event.name}
          </h3>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4 bg-[#F4F0E6]/40">
        <div className="space-y-2 text-sm">
          <p className="font-medium text-[#181615]">{event.venue}</p>
          <p className="font-mono-label text-xs text-[#5C574F]">
            {formatEventDate(event.event_date)}
          </p>
          {event.description && (
            <p className="text-xs text-[#5C574F] line-clamp-2">
              {event.description}
            </p>
          )}
        </div>

        <div className="space-y-3 pt-2 border-t border-[#181615]/20">
          <div className="flex items-center justify-between font-mono-label text-xs uppercase">
            <span>
              {event.available_seats} / {event.total_seats} seats left
            </span>
            <span className="font-bold text-sm text-[#181615]">
              ₹{Number(event.price).toLocaleString('en-IN')}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook?.(event)}
            className="w-full brutal-btn bg-[#181615] text-[#F4F0E6] font-mono-label text-xs uppercase tracking-widest py-2.5 px-4 cursor-pointer"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
