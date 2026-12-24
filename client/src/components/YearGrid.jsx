const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const monthName = (month, style) =>
  new Date(2000, Number(month) - 1, 1).toLocaleDateString([], { month: style });

export default function YearGrid({ year, picked, lastMonth, gridProps }) {
  return (
    <div className="year" data-selecting {...gridProps}>
      {MONTHS.map((month) => {
        const key = `${year}-${month}`;
        return (
          <button
            key={key}
            data-key={key}
            aria-label={`${monthName(month, 'long')} ${year}`}
            aria-pressed={Boolean(picked) && picked.start <= key && key <= picked.end}
            aria-disabled={key > lastMonth || undefined}
          >
            {monthName(month, 'short')}
          </button>
        );
      })}
    </div>
  );
}
