import { useEffect, useState } from "react";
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
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [searchParams] = useSearchParams();
  const businessId = searchParams.get("business");

  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["map-businesses"],
    queryFn: () => getBusinesses({ page_size: 100 }),
  });

  const businesses = data?.results || [];

  const mappedBusinesses = businesses.map((business) => {
    const location = business.locations?.[0];

    const hasCoordinates =
      location?.latitude != null &&
      location?.longitude != null &&
      Number.isFinite(Number(location.latitude)) &&
      Number.isFinite(Number(location.longitude));

    return {
      ...business,
      type:
        BUSINESS_TYPE_LABELS[business.business_type] ||
        "Local Business",
      position: hasCoordinates
        ? [
            Number(location.latitude),
            Number(location.longitude),
          ]
        : null,
    };
  });

  useEffect(() => {
    if (!businessId || mappedBusinesses.length === 0) return;

    const business = mappedBusinesses.find(
      (item) => String(item.id) === businessId
    );

    if (business) {
      setSelectedBusiness(business);
      setSearchQuery("");
      setActiveCategory("All");
    }
  }, [businessId, data]);

  const filteredBusinesses = mappedBusinesses.filter((business) => {
    const matchesSearch = business.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      business.type === activeCategory;

    return matchesSearch && matchesCategory;
  });

  const mappedFilteredBusinesses = filteredBusinesses.filter(
    (business) => business.position
  );

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setSelectedBusiness(null);
  };

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setSelectedBusiness(null);
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="flex min-h-[calc(100vh-130px)] flex-col lg:h-[calc(100vh-130px)] lg:flex-row">

        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-border bg-surface lg:w-[360px] lg:border-b-0 lg:border-r lg:overflow-y-auto">

          {/* Search and heading */}
          <div className="p-4 sm:p-6">
            <h1 className="text-xl font-semibold text-text-dark sm:text-2xl">
              Explore Lucena
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Find local places around the city.
            </p>

            {/* Search */}
            <div className="mt-5">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search local places..."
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
            <h2 className="mb-4 text-sm font-semibold text-text-dark">
              Places to explore ({filteredBusinesses.length})
            </h2>

            {isLoading ? (
              <p className="text-sm text-text-secondary">
                Loading businesses...
              </p>
            ) : isError ? (
              <p className="text-sm text-red-500">
                Unable to load businesses. Please try again.
              </p>
            ) : (
              <MapBusinessList
                businesses={filteredBusinesses}
                selectedBusiness={selectedBusiness}
                onSelectBusiness={setSelectedBusiness}
              />
            )}
          </div>
        </aside>

        {/* Map */}
        <section className="h-[55vh] min-h-[360px] w-full flex-1 lg:h-auto lg:min-h-0">
          <MapView
            businesses={mappedFilteredBusinesses}
            selectedBusiness={
              selectedBusiness?.position
                ? selectedBusiness
                : null
            }
            onSelectBusiness={setSelectedBusiness}
          />
        </section>

      </div>
    </main>
  );
}

export default MapPage;
