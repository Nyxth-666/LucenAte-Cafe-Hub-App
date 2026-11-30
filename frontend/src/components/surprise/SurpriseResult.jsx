import {
  Coffee,
  Utensils,
  MapPin,
  Star,
  Heart,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";

function SurpriseResult({
  business = null,
  preferences = {},
  remainingCount = 0,
  onTryAnother,
  onChangeMood,
}) {
  if (!business) {
    return (
      <div className="flex min-h-[480px] flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary">
          <Coffee size={36} className="text-accent" />
        </div>

        <h2 className="mt-6 font-serif text-2xl font-semibold text-text-dark">
          Your pick will show up here
        </h2>

        <p className="mt-2 max-w-md text-sm text-text-secondary">
          Set your mood on the left and press the button.
          You can always try again for a different place.
        </p>
      </div>
    );
  }

  const isCafe = business.business_type === "CAFE";
  const Icon = isCafe ? Coffee : Utensils;
  const location = business.locations?.[0];

  const matchedPreferences = [
    preferences.craving,
    preferences.distance,
    preferences.budget,
    ...(preferences.vibes || []),
    preferences.openNow ? "Open now" : "",
  ].filter(Boolean);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">

      {/* Business Image Placeholder */}
      <div className="flex h-64 items-center justify-center bg-primary sm:h-80">
        <Icon size={64} className="text-accent" />
      </div>

      {/* Business Details */}
      <div className="p-5 sm:p-6">

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-text-dark">
              {business.name}
            </h2>

            <p className="mt-2 flex items-center gap-2 text-xs text-text-secondary">
              <Star size={14} className="text-primary-dark" />
              {business.review_count ?? 0} reviews
              <span>·</span>
              {isCafe ? "Coffee shop" : "Restaurant"}
              <span>·</span>
              {business.price_range}
            </p>
          </div>

          <button
            type="button"
            aria-label="Add to favorites"
            className="text-text-secondary transition hover:text-accent"
          >
            <Heart size={20} />
          </button>
        </div>

        <p className="mt-3 flex items-center gap-2 text-xs text-text-secondary">
          <MapPin size={14} />
          {location?.barangay || location?.city || "Lucena City"}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-text-secondary">
          {business.description || "Discover this local place in Lucena City."}
        </p>

        {matchedPreferences.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {matchedPreferences.map((preference) => (
              <span
                key={preference}
                className="rounded-full bg-primary px-3 py-1 text-xs text-text-dark"
              >
                {preference}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onChangeMood}
            className="flex-1 rounded-lg border border-border px-4 py-3 text-sm font-semibold text-text-dark transition hover:bg-background"
          >
            Change my mood
          </button>

          <button
            type="button"
            onClick={onTryAnother}
            className="flex-1 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            ↻ Try another
          </button>
        </div>

        <div className="mt-4 text-center text-xs text-text-secondary">
          {remainingCount > 0
            ? `${remainingCount} more places match your filters.`
            : "You've seen all matching places."}
        </div>

        <Link
          to={`/businesses/${business.id}`}
          className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-accent hover:text-primary-dark"
        >
          View business details
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </div>
  );
}

export default SurpriseResult;
