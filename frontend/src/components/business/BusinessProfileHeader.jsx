import { MapPin, Coffee, Utensils, Heart, Share2 } from "lucide-react";

function BusinessProfileHeader({ business }) {
  const isCafe = business.business_type === "CAFE";
  const BusinessIcon = isCafe ? Coffee : Utensils;

  const location = business.locations?.[0];

  const address = location
    ? [location.barangay, location.city, location.province]
        .filter(Boolean)
        .join(", ")
    : "Location not available";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">
      {/* Cover */}
      <div className="relative flex h-48 items-center justify-center bg-primary sm:h-64">
        <BusinessIcon size={64} className="text-text-secondary/40" />

        <span className="absolute bottom-4 left-4 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold text-text-dark">
          {isCafe ? "Café" : "Restaurant"}
        </span>
      </div>

      {/* Business information */}
      <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <BusinessIcon size={16} />
            <span>{isCafe ? "Local Café" : "Local Restaurant"}</span>
            <span>•</span>
            <span>{business.price_range || "Price unavailable"}</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold text-text-dark sm:text-3xl">
            {business.name}
          </h1>

          <div className="mt-3 flex items-start gap-2 text-sm text-text-secondary">
            <MapPin size={17} className="mt-0.5 shrink-0" />
            <span>{address}</span>
          </div>
        </div>

        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-text-dark transition hover:bg-background"
          >
            <Heart size={17} />
            Save
          </button>

          <button
            type="button"
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: business.name,
                  url: window.location.href,
                });
              } else {
                navigator.clipboard.writeText(window.location.href);
              }
            }}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-text-dark transition hover:bg-primary-dark hover:text-white"
          >
            <Share2 size={17} />
            Share
          </button>
        </div>
      </div>
    </section>
  );
}

export default BusinessProfileHeader;
