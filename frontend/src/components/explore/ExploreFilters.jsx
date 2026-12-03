import { useState } from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";

import FilterGroup from "./FilterGroup";
import FilterChip from "./FilterChip";

function ExploreFilters() {
  const [filters, setFilters] = useState({
    category: [],
    distance: "",
    price: [],
    rating: "",
    features: [],
    openNow: false,
  });

  function toggleOption(group, value) {
    setFilters((previous) => {
      const current = previous[group];

      if (Array.isArray(current)) {
        return {
          ...previous,
          [group]: current.includes(value)
            ? current.filter((item) => item !== value)
            : [...current, value],
        };
      }

      return {
        ...previous,
        [group]: current === value ? "" : value,
      };
    });
  }

  function resetFilters() {
    setFilters({
      category: [],
      distance: "",
      price: [],
      rating: "",
      features: [],
      openNow: false,
    });
  }

  return (
    <aside className="w-full lg:w-[190px]">

      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-accent" />

          <h2 className="text-sm font-bold text-text-dark">
            Filters
          </h2>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="flex items-center gap-1 text-xs text-text-secondary transition hover:text-accent"
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      <FilterGroup title="Distance">
        <div className="flex flex-wrap gap-2">
          {["1 km", "3 km", "5 km", "10 km"].map((value) => (
            <FilterChip
              key={value}
              label={value}
              selected={filters.distance === value}
              onClick={() => toggleOption("distance", value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Category">
        <div className="flex flex-wrap gap-2">
          {["Coffee Shop", "Cafés", "Restaurants", "Bakery", "Desert", "Fast Food", "Tea Shop"].map((value) => (
            <FilterChip
              key={value}
              label={value}
              selected={filters.category.includes(value)}
              onClick={() => toggleOption("category", value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="flex flex-wrap gap-2">
          {["₱", "₱₱", "₱₱₱"].map((value) => (
            <FilterChip
              key={value}
              label={value}
              selected={filters.price.includes(value)}
              onClick={() => toggleOption("price", value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Rating">
        <div className="flex flex-wrap gap-2">
          {["4.5+", "4.0+", "3.0+"].map((value) => (
            <FilterChip
              key={value}
              label={value}
              selected={filters.rating === value}
              onClick={() => toggleOption("rating", value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Features">
        <div className="flex flex-wrap gap-2">
          {[
            "Wi-Fi",
            "Air-conditioned",
            "Study-friendly",
            "Outdoor seating",
            "Power outlets",
            "Pet-friendly",
          ].map((value) => (
            <FilterChip
              key={value}
              label={value}
              selected={filters.features.includes(value)}
              onClick={() => toggleOption("features", value)}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Availability">
        <FilterChip
          label="Open now"
          selected={filters.openNow}
          onClick={() =>
            setFilters((previous) => ({
              ...previous,
              openNow: !previous.openNow,
            }))
          }
        />
      </FilterGroup>

    </aside>
  );
}

export default ExploreFilters;
