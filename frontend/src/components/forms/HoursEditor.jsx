import Toggle from "./Toggle";
import { inputClass } from "./styles";
import { DAYS } from "../../constants/business";

// hours = [{ day: 0..6, is_closed, opening: "07:00", closing: "21:00" }]
function HoursEditor({ hours, onChange, errors = {} }) {
  function updateDay(day, patch) {
    onChange(hours.map((entry) => (entry.day === day ? { ...entry, ...patch } : entry)));
  }

  function copyFirstOpenDay() {
    const source = hours.find((entry) => !entry.is_closed);
    if (!source) return;

    onChange(
      hours.map((entry) =>
        entry.is_closed
          ? entry
          : { ...entry, opening: source.opening, closing: source.closing },
      ),
    );
  }

  return (
    <div>
      <ul className="divide-y divide-border">
        {hours.map((entry) => (
          <li
            key={entry.day}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
          >
            <span className="w-24 text-sm text-text-secondary">{DAYS[entry.day]}</span>

            <Toggle
              checked={!entry.is_closed}
              onChange={(open) => updateDay(entry.day, { is_closed: !open })}
              label={`${DAYS[entry.day]} open`}
            />

            {entry.is_closed ? (
              <span className="text-sm text-text-secondary">Closed</span>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={entry.opening}
                  onChange={(event) => updateDay(entry.day, { opening: event.target.value })}
                  aria-label={`${DAYS[entry.day]} opening time`}
                  className={`${inputClass(Boolean(errors[entry.day]))} w-auto py-2`}
                />
                <span className="text-sm text-text-secondary">to</span>
                <input
                  type="time"
                  value={entry.closing}
                  onChange={(event) => updateDay(entry.day, { closing: event.target.value })}
                  aria-label={`${DAYS[entry.day]} closing time`}
                  className={`${inputClass(Boolean(errors[entry.day]))} w-auto py-2`}
                />
              </div>
            )}

            {errors[entry.day] && (
              <p role="alert" className="w-full text-xs text-error">
                {errors[entry.day]}
              </p>
            )}
          </li>
        ))}
      </ul>

      {errors.all && (
        <p role="alert" className="mt-2 text-xs text-error">
          {errors.all}
        </p>
      )}

      <button
        type="button"
        onClick={copyFirstOpenDay}
        className="mt-3 text-sm font-medium text-accent hover:underline"
      >
        Use the first open day’s hours for every open day
      </button>
    </div>
  );
}

export default HoursEditor;
