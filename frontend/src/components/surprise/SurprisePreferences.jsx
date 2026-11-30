import { useState } from "react";

const initialPreferences = {
  craving: "",
  distance: "",
  budget: "",
  vibes: [],
  openNow: false,
  includeHiddenGems: false,
};

function SurprisePreferences({ onSubmit }) {
  const [preferences, setPreferences] = useState(initialPreferences);

  function selectOption(group, value) {
    setPreferences((previous) => ({
      ...previous,
      [group]: previous[group] === value ? "" : value,
    }));
  }

  function toggleVibe(value) {
    setPreferences((previous) => ({
      ...previous,
      vibes: previous.vibes.includes(value)
        ? previous.vibes.filter((vibe) => vibe !== value)
        : [...previous.vibes, value],
    }));
  }

  function toggleSetting(setting) {
    setPreferences((previous) => ({
      ...previous,
      [setting]: !previous[setting],
    }));
  }

  function renderOptions(group, options) {
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => selectOption(group, option)}
            aria-pressed={preferences[group] === option}
            className={`rounded-full border px-3 py-1 text-xs transition ${
              preferences[group] === option
                ? "border-primary bg-primary text-text-dark"
                : "border-border bg-surface text-text-dark hover:bg-background"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    );
  }

  const vibeOptions = [
    "Quiet",
    "Study-friendly",
    "With friends",
    "Date night",
    "Outdoor",
  ];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(preferences);
      }}
      className="rounded-2xl border border-border bg-surface p-5"
    >
      {/* Craving */}
      <div>
        <h3 className="text-sm font-bold text-text-dark">
          What are you craving?
        </h3>

        {renderOptions("craving", [
          "Coffee",
          "Full meal",
          "Dessert",
          "Snacks",
          "Surprise me",
        ])}
      </div>

      {/* Distance */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-text-dark">
          How far are you willing to go?
        </h3>

        {renderOptions("distance", [
          "500 m",
          "1 km",
          "3 km",
          "5 km",
        ])}
      </div>

      {/* Budget */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-text-dark">
          Budget
        </h3>

        {renderOptions("budget", ["₱", "₱₱", "₱₱₱"])}
      </div>

      {/* Vibe */}
      <div className="mt-6">
        <h3 className="text-sm font-bold text-text-dark">
          Vibe
        </h3>

        <div className="mt-2 flex flex-wrap gap-2">
          {vibeOptions.map((vibe) => (
            <button
              key={vibe}
              type="button"
              onClick={() => toggleVibe(vibe)}
              aria-pressed={preferences.vibes.includes(vibe)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                preferences.vibes.includes(vibe)
                  ? "border-primary bg-primary text-text-dark"
                  : "border-border bg-surface text-text-dark hover:bg-background"
              }`}
            >
              {vibe}
            </button>
          ))}
        </div>
      </div>

      {/* Toggle Settings */}
      <div className="mt-6 space-y-4">
        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-text-secondary">
          Only places open right now

          <input
            type="checkbox"
            checked={preferences.openNow}
            onChange={() => toggleSetting("openNow")}
            className="h-5 w-5 accent-accent"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-text-secondary">
          Include hidden gems

          <input
            type="checkbox"
            checked={preferences.includeHiddenGems}
            onChange={() => toggleSetting("includeHiddenGems")}
            className="h-5 w-5 accent-accent"
          />
        </label>
      </div>

      {/* Submit */}
      <button
        type="submit"
        className="mt-6 w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        Surprise me
      </button>

      <p className="mt-2 text-center text-xs text-text-secondary">
        We only pick from verified places. Hidden gems get a fair chance too.
      </p>
    </form>
  );
}

export default SurprisePreferences;
