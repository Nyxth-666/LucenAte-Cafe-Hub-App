import { SlidersHorizontal, RotateCcw } from "lucide-react";

import FilterGroup from "./FilterGroup";
import FilterChip from "./FilterChip";
import { BUSINESS_TYPES, PRICE_RANGES } from "../../constants/business";
import { RATING_OPTIONS, countActiveFilters } from "../../utils/explore";

// Fully controlled: the page owns the filters (they live in the URL).
//   filters     the current filters (see utils/explore.js)
//   onChange    called with ONLY what changed, e.g. { prices: ["₱"] }
//   onReset     clears every filter (search and sort are kept)
function ExploreFilters({ filters, onChange, onReset, featureOptions = [] }) {
  const toggle = (key, value) => {
    const current = filters[key];
    onChange({
      [key]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    });
  };

  const active = countActiveFilters(filters);

  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-text-dark">
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filters
          {active > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-white">
              {active}
            </span>
          )}
        </h2>

        <button
          type="button"
          onClick={onReset}
          disabled={active === 0}
          className="flex items-center gap-1 text-xs font-medium text-accent transition hover:underline disabled:cursor-not-allowed disabled:text-text-secondary disabled:no-underline disabled:opacity-60"
        >
          <RotateCcw size={12} aria-hidden="true" />
          Reset
        </button>
      </div>

      <FilterGroup title="Category">
        <div className="flex flex-wrap gap-2">
          {BUSINESS_TYPES.map((type) => (
            <FilterChip
              key={type.value}
              label={type.label}
              selected={filters.types.includes(type.value)}
              onClick={() => toggle("types", type.value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Price range">
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map((range) => (
            <FilterChip
              key={range}
              label={range}
              selected={filters.prices.includes(range)}
              onClick={() => toggle("prices", range)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Minimum rating">
        <div className="flex flex-wrap gap-2">
          {RATING_OPTIONS.map((option) => (
            <FilterChip
              key={option.value}
              label={option.label}
              selected={filters.rating === option.value}
              onClick={() =>
                onChange({ rating: filters.rating === option.value ? "" : option.value })
              }
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Features">
        <div className="flex flex-wrap gap-2">
          {featureOptions.map((feature) => (
            <FilterChip
              key={feature}
              label={feature}
              selected={filters.features.includes(feature)}
              onClick={() => toggle("features", feature)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Good to know">
        <div className="flex flex-wrap gap-2">
          <FilterChip
            label="Open now"
            selected={filters.open}
            onClick={() => onChange({ open: !filters.open })}
          />
          <FilterChip
            label="Hidden gems"
            selected={filters.gems}
            onClick={() => onChange({ gems: !filters.gems })}
          />
        </div>
      </FilterGroup>
    </div>
  );
}

export default ExploreFilters;
