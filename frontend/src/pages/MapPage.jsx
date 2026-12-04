import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { getBusinesses } from "../api/discovery";
import MapView from "../components/map/MapView";
import MapBusinessList from "../components/map/MapBusinessList";

const CATEGORIES = [
  "All",
  "Coffee Shop",
  "Café",
  "Restaurant",
  "Bakery",
  "Dessert",
  "Fast Food",
  "Tea Shop",
];

const BUSINESS_TYPE_LABELS = {
  COFFEE_SHOP: "Coffee Shop",
  CAFE: "Café",
  RESTAURANT: "Restaurant",
  BAKERY: "Bakery",
  DESSERT: "Dessert",
  FAST_FOOD: "Fast Food",
  TEA_SHOP: "Tea Shop",
};

function MapPage() {
  const [searchParams] = useSearchParams();

  const [selectedId, setSelectedId] = useState(() =>
    searchParams.get("business"),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["map-businesses"],
    queryFn: () => getBusinesses({ page_size: 100 }),
  });

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;

    const update = () =>
      document.documentElement.style.setProperty(
        "--header-h",
        `${header.offsetHeight}px`,
      );

    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);

    return () => observer.disconnect();
  }, []);

  const mappedBusinesses = useMemo(
    () =>
      (data?.results ?? []).map((business) => {
        const location = business.locations?.[0];

        const hasCoordinates =
          location?.latitude != null &&
          location?.longitude != null &&
          Number.isFinite(Number(location.latitude)) &&
          Number.isFinite(Number(location.longitude));

        return {
          ...business,
          type: BUSINESS_TYPE_LABELS[business.business_type] || "Local Business",
          position: hasCoordinates
            ? [Number(location.latitude), Number(location.longitude)]
            : null,
        };
      }),
    [data],
  );

  const filteredBusinesses = useMemo(
    () =>
      mappedBusinesses.filter((business) => {
        const matchesSearch = business.name
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

        const matchesCategory =
          activeCategory === "All" || business.type === activeCategory;

        return matchesSearch && matchesCategory;
      }),
    [mappedBusinesses, searchQuery, activeCategory],
  );

  const mappedFilteredBusinesses = useMemo(
    () => filteredBusinesses.filter((business) => business.position),
    [filteredBusinesses],
  );

  const selectedBusiness =
    filteredBusinesses.find((item) => String(item.id) === String(selectedId)) ??
    null;

  const handleSelect = (business) => setSelectedId(business?.id ?? null);

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setSelectedId(null);
  };

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setSelectedId(null);
  };

  const withoutPin = filteredBusinesses.length - mappedFilteredBusinesses.length;

  return (
    <main className="min-h-screen bg-background">
      <div className="flex flex-col lg:h-[calc(100dvh-var(--header-h,9rem))] lg:flex-row">

        {/* Sidebar (below the map on phones, left of it on desktop) */}
        <aside className="order-2 w-full shrink-0 border-t border-border bg-surface lg:order-1 lg:w-[360px] lg:overflow-y-auto lg:border-r lg:border-t-0">

          {/* Search and heading */}
          <div className="p-4 sm:p-6">
            <h1 className="text-xl font-semibold text-text-dark sm:text-2xl">
              Explore Lucena
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Find local places around the city.
            </p>

            <div className="mt-5">
              <input
                type="search"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search local places..."
                aria-label="Search local places"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-dark outline-none transition focus:border-accent"
              />
            </div>
          </div>

          {/* Category Filters */}
          <div className="px-4 pb-5 sm:px-6">
            <h2 className="mb-3 text-sm font-semibold text-text-dark">
              Categories
            </h2>

            <div className="flex gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-2 lg:overflow-visible">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryChange(category)}
                  aria-pressed={activeCategory === category}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    activeCategory === category
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-background text-text-secondary hover:border-accent hover:text-accent"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Business List */}
          <div className="px-4 pb-6 sm:px-6">
            <h2 className="mb-1 text-sm font-semibold text-text-dark">
              Places to explore ({filteredBusinesses.length})
            </h2>

            {withoutPin > 0 && !isLoading && (
              <p className="mb-4 text-xs text-text-secondary">
                {withoutPin} {withoutPin === 1 ? "place hasn’t" : "places haven’t"} added a map pin yet.
              </p>
            )}

            {isLoading ? (
              <p className="mt-3 text-sm text-text-secondary">
                Loading businesses...
              </p>
            ) : isError ? (
              <p role="alert" className="mt-3 text-sm text-error">
                Unable to load businesses. Please try again.
              </p>
            ) : (
              <div className={withoutPin > 0 ? "" : "mt-3"}>
                <MapBusinessList
                  businesses={filteredBusinesses}
                  selectedBusiness={selectedBusiness}
                  onSelectBusiness={handleSelect}
                />
              </div>
            )}
          </div>
        </aside>

        {/* Map. "isolate" stops Leaflet's layers from covering the navbar. */}
        <section className="relative isolate order-1 h-[60vh] min-h-[360px] w-full flex-1 lg:order-2 lg:h-auto lg:min-h-0">
          <MapView
            businesses={mappedFilteredBusinesses}
            selectedBusiness={selectedBusiness?.position ? selectedBusiness : null}
            onSelectBusiness={handleSelect}
          />

          {!isLoading && !isError && mappedFilteredBusinesses.length === 0 && (
            <div className="pointer-events-none absolute inset-x-4 top-4 z-[1000] mx-auto max-w-sm rounded-xl border border-border bg-surface/95 px-4 py-3 text-center shadow-lg">
              <p className="text-sm font-medium text-text-dark">
                No places to show on the map
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {filteredBusinesses.length > 0
                  ? "These places haven’t added a map pin yet."
                  : "Try another category or search term."}
              </p>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

export default MapPage;
