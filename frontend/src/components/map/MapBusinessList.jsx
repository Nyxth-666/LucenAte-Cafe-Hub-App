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
      {businesses.map((business) => (
        <button
          key={business.id}
          type="button"
          onClick={() => onSelectBusiness(business)}
          className={`w-full rounded-xl border p-4 text-left transition ${
            selectedBusiness?.id === business.id
              ? "border-accent bg-background"
              : "border-border bg-surface hover:bg-background"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-text-dark">
                {business.name}
              </h3>

              <p className="mt-1 text-sm text-text-secondary">
                {business.type}
              </p>
            </div>

            <span className="rounded-full bg-background px-2 py-1 text-xs text-accent">
              {BUSINESS_TYPE_ICONS[business.type] || "📍"}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}

export default MapBusinessList;
