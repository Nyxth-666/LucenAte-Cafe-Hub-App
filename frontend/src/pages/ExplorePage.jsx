import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getBusinesses } from "../api/discovery";

import ExploreHeader from "../components/explore/ExploreHeader";
import ExploreSearch from "../components/explore/ExploreSearch";
import ExploreFilters from "../components/explore/ExploreFilters";
import ExploreSort from "../components/explore/ExploreSort";
import BusinessGrid from "../components/business/BusinessGrid";

function ExplorePage() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["businesses", search],
    queryFn: () => getBusinesses({
      search: search || undefined,
    }),
  });

  const businesses = data?.results || [];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-10">

        <ExploreHeader />

        <div className="mt-6 max-w-2xl">
          <ExploreSearch onSearch={setSearch} />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-10">

          <aside>
            <ExploreFilters />
          </aside>

          <section className="min-w-0">

            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-text-secondary">
                {isLoading
                  ? "Loading places..."
                  : `${data?.count ?? businesses.length} places found`}
              </p>

              <ExploreSort
                value={sort}
                onChange={setSort}
              />
            </div>

            <BusinessGrid
              businesses={businesses}
              isLoading={isLoading}
              error={isError}
            />

          </section>
        </div>
      </div>
    </div>
  );
}

export default ExplorePage;
