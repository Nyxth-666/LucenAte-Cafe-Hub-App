import { ArrowDownWideNarrow } from "lucide-react";

function ExploreSort({ value = "recommended", onChange }) {
  return (
    <div className="flex items-center gap-2">
      <ArrowDownWideNarrow
        size={16}
        className="shrink-0 text-text-secondary"
      />

      <label
        htmlFor="explore-sort"
        className="whitespace-nowrap text-xs text-text-secondary"
      >
        Sort by:
      </label>

      <select
        id="explore-sort"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-text-dark outline-none transition focus:border-primary-dark"
      >
        <option value="recommended">Recommended</option>
        <option value="highest-rated">Highest rated</option>
        <option value="most-reviewed">Most reviewed</option>
        <option value="newest">Recently added</option>
      </select>
    </div>
  );
}

export default ExploreSort;
