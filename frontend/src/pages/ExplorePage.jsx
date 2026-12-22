import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";

import { getBusinesses } from "../api/discovery";
import { getFeatures } from "../api/owner";

import ExploreHeader from "../components/explore/ExploreHeader";
import ExploreSearch from "../components/explore/ExploreSearch";
import ExploreFilters from "../components/explore/ExploreFilters";
import ExploreSort from "../components/explore/ExploreSort";
import BusinessGrid from "../components/business/BusinessGrid";
import PaginationBar from "../components/ui/PaginationBar";
import { FEATURE_FALLBACK } from "../constants/business";
import {
  countActiveFilters,
  readFilters,
  toApiParams,
  writeFilters,
} from "../utils/explore";

function ExplorePage() {
  // The URL is the single source of truth for search, filters, sort and page.
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);

  // Phones: the filter panel is tucked away until asked for.
  const [showFilters, setShowFilters] = useState(false);

  // Changing any filter goes back to page 1; changing the page doesn't.
  const update = (changes) =>
    setParams(writeFilters({ ...filters, page: 1, ...changes }));

  const reset = () =>
    update({ types: [], prices: [], rating: "", features: [], open: false, gems: false });

  const apiParams = toApiParams(filters);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["explore", apiParams],
    queryFn: () => getBusinesses(apiParams),
    placeholderData: keepPreviousData,
  });

  // Offer the features that really exist in the database.
  const features = useQuery({ queryKey: ["features"], queryFn: getFeatures });
  const featureOptions = features.data
    ? features.data.map((feature) => feature.name)
    : FEATURE_FALLBACK;

  const businesses = data?.results || [];
  const active = countActiveFilters(filters);
  const nothingFound = !isLoading && !isError && businesses.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-10">

        <ExploreHeader />

        <div className="mt-6 max-w-2xl">
          {/* key: the box follows the URL (e.g. when a link sets ?search=) */}
          <ExploreSearch
            key={filters.search}
            initialValue={filters.search}
            onSearch={(value) => update({ search: value })}
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-10">

          <aside>
            <button
              type="button"
              onClick={() => setShowFilters((open) => !open)}
              aria-expanded={showFilters}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text-dark lg:hidden"
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              {showFilters ? "Hide filters" : "Show filters"}
              {active > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-white">
                  {active}
                </span>
              )}
            </button>

            <div className={`${showFilters ? "mt-4 block" : "hidden"} lg:mt-0 lg:block`}>
              <ExploreFilters
                filters={filters}
                featureOptions={featureOptions}
                onChange={update}
                onReset={reset}
              />
            </div>
          </aside>

          <section className="min-w-0">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-text-secondary" aria-live="polite">
                {isLoading
                  ? "Loading places..."
                  : `${data?.count ?? businesses.length} place${(data?.count ?? businesses.length) === 1 ? "" : "s"} found`}
              </p>

              <ExploreSort
                value={filters.sort}
                onChange={(sort) => update({ sort })}
              />
            </div>

            {nothingFound ? (
              <div className="rounded-xl border border-border bg-surface px-5 py-12 text-center">
                <h3 className="font-semibold text-text-dark">No places match</h3>
                <p className="mt-2 text-sm text-text-secondary">
                  {active > 0 || filters.search
                    ? "Try removing a filter or searching for something else."
                    : "There are no places to show yet."}
                </p>

                {(active > 0 || filters.search) && (
                  <button
                    type="button"
                    onClick={() => setParams(new URLSearchParams())}
                    className="mt-5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-text-dark"
                  >
                    Clear search and filters
                  </button>
                )}
              </div>
            ) : (
              <BusinessGrid
                businesses={businesses}
                isLoading={isLoading}
                error={isError}
              />
            )}

            <PaginationBar
              page={filters.page}
              hasPrevious={Boolean(data?.previous)}
              hasNext={Boolean(data?.next)}
              onPrevious={() => update({ page: filters.page - 1 })}
              onNext={() => update({ page: filters.page + 1 })}
            />

          </section>
        </div>
      </div>
    </div>
  );
}

export default ExplorePage;
