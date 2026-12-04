import { useEffect } from "react";
import { Link } from "react-router-dom";

const BUSINESS_TYPE_ICONS = {
  "Coffee Shop": "☕",
  Café: "☕",
  Restaurant: "🍽️",
  Bakery: "🥐",
  Dessert: "🍰",
  "Fast Food": "🍔",
  "Tea Shop": "🧋",
};

function MapBusinessList({
  businesses,
  selectedBusiness,
  onSelectBusiness,
}) {

  useEffect(() => {
    if (!selectedBusiness) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    document
      .getElementById(`map-item-${selectedBusiness.id}`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedBusiness]);

  if (businesses.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-background px-4 py-8 text-center">
        <p className="text-sm font-medium text-text-dark">
          No places found
        </p>
        <p className="mt-2 text-xs text-text-secondary">
          Try another category or search term.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {businesses.map((business) => {
        const selected = selectedBusiness?.id === business.id;
        const location = business.locations?.[0];

        return (
          <div
            key={business.id}
            id={`map-item-${business.id}`}
            className={`rounded-xl border transition ${
              selected
                ? "border-accent bg-background"
                : "border-border bg-surface hover:bg-background"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectBusiness(business)}
              aria-pressed={selected}
              className="w-full p-4 pb-2 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-text-dark">
                    {business.name}
                  </h3>

                  <p className="mt-1 text-sm text-text-secondary">
                    {business.type} · {business.price_range}
                    {location && ` · ${location.barangay}`}
                  </p>
                </div>

                <span className="rounded-full bg-background px-2 py-1 text-xs text-accent">
                  {BUSINESS_TYPE_ICONS[business.type] || "📍"}
                </span>
              </div>
            </button>

            <div className="flex items-center justify-between px-4 pb-3 text-xs">
              <span className="text-text-secondary">
                {business.position ? "" : "No map pin yet"}
              </span>
              <Link
                to={`/businesses/${business.id}`}
                className="font-semibold text-accent hover:underline"
              >
                View details
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default MapBusinessList;
