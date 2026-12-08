import { Link } from "react-router-dom";
import {
  Coffee,
  Utensils,
  MapPin,
  Star,
  ArrowUpRight,
  Croissant,
  CakeSlice,
  Sandwich,
  CupSoda,
} from "lucide-react";

import { cardImage } from "../../utils/cloudinary";

const BUSINESS_TYPE_CONFIG = {
  COFFEE_SHOP: {
    label: "Coffee Shop",
    icon: Coffee,
  },
  CAFE: {
    label: "Café",
    icon: Coffee,
  },
  RESTAURANT: {
    label: "Restaurant",
    icon: Utensils,
  },
  BAKERY: {
    label: "Bakery",
    icon: Croissant,
  },
  DESSERT: {
    label: "Dessert",
    icon: CakeSlice,
  },
  FAST_FOOD: {
    label: "Fast Food",
    icon: Sandwich,
  },
  TEA_SHOP: {
    label: "Tea Shop",
    icon: CupSoda,
  },
};

function BusinessGrid({
  businesses = [],
  isLoading = false,
  error = null,
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <div
            key={item}
            className="animate-pulse overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div className="h-44 bg-background" />
            <div className="space-y-3 p-4">
              <div className="h-4 w-3/4 rounded bg-background" />
              <div className="h-3 w-1/2 rounded bg-background" />
              <div className="h-3 w-2/3 rounded bg-background" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-border bg-surface px-5 py-12 text-center">
        <p className="font-medium text-text-dark">
          Unable to load businesses.
        </p>
        <p className="mt-2 text-sm text-text-secondary">
          Please try again later.
        </p>
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface px-5 py-12 text-center">
        <Coffee size={32} className="mx-auto text-primary-dark" />

        <h3 className="mt-4 font-semibold text-text-dark">
          No places found
        </h3>

        <p className="mt-2 text-sm text-text-secondary">
          Try changing your search or filters to discover more places.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {businesses.map((business) => {
        const typeConfig =
          BUSINESS_TYPE_CONFIG[business.business_type] || {
            label: "Local Business",
            icon: Utensils,
          };

        const Icon = typeConfig.icon;
        const location = business.locations?.[0];

        return (
          <Link
            key={business.id}
            to={`/businesses/${business.id}`}
            className="group overflow-hidden rounded-xl border border-border bg-surface transition duration-200 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="relative flex h-44 items-center justify-center overflow-hidden bg-background">
              {business.cover_image ? (
                <img
                  src={cardImage(business.cover_image, 600)}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <Icon size={42} className="text-primary-dark" />
              )}

              <span className="absolute left-3 top-3 rounded-full bg-surface px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-accent">
                {typeConfig.label}
              </span>

              <span className="absolute right-3 top-3 rounded-full bg-surface px-3 py-1 text-xs font-medium text-text-dark">
                {business.price_range}
              </span>
            </div>

            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-text-dark transition group-hover:text-accent">
                  {business.name}
                </h3>

                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-text-secondary transition group-hover:text-accent"
                />
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-xs text-text-secondary">
                <MapPin size={14} className="shrink-0" />
                <span>
                  {location?.barangay || location?.city || "Lucena City"}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-text-secondary">
                <Star size={14} className="text-primary-dark" />
                <span>
                  {business.review_count ?? 0} reviews
                </span>
              </div>

              {business.features?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {business.features.slice(0, 3).map((feature) => (
                    <span
                      key={feature}
                      className="rounded-md bg-background px-2 py-1 text-[10px] text-text-secondary"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default BusinessGrid;
