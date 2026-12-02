function MapBusinessList({ businesses, selectedBusiness, onSelectBusiness }) {
  return (
    <div className="flex flex-col gap-3">
      {businesses.map((business) => (
        <button
          key={business.id}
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
              {business.type === "Cafe" ? "☕" : "🍽️"}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}

export default MapBusinessList;
