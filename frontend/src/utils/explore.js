import { CATEGORY_SLUGS } from "../constants/business";

// All Explore filters live in the URL (?type=CAFE&price=₱₱&sort=newest ...)
// so links from the home page work, the Back button works, and a filtered
// search can be shared.

export const SORT_TO_API = {
  recommended: "recommended",
  "highest-rated": "rating",
  "most-reviewed": "reviews",
  newest: "newest",
};

export const RATING_OPTIONS = [
  { value: "4.5", label: "4.5+" },
  { value: "4", label: "4.0+" },
  { value: "3", label: "3.0+" },
];

const list = (raw) =>
  (raw ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export function readFilters(params) {
  const types = list(params.get("type"));

  // Home page links: /explore?category=coffee-shops  or  =hidden-gems
  const category = params.get("category");
  if (types.length === 0 && CATEGORY_SLUGS[category]) {
    types.push(CATEGORY_SLUGS[category]);
  }

  const sort = params.get("sort");
  const rating = params.get("rating");
  const page = Number.parseInt(params.get("page") ?? "1", 10);

  return {
    search: params.get("search") ?? "",
    types,
    prices: list(params.get("price")),
    rating: RATING_OPTIONS.some((option) => option.value === rating) ? rating : "",
    features: list(params.get("features")),
    open: params.get("open") === "true",
    gems: params.get("gems") === "true" || category === "hidden-gems",
    sort: SORT_TO_API[sort] ? sort : "recommended",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

// Only non-default values are written, which keeps URLs short.
export function writeFilters(filters) {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.types.length) params.set("type", filters.types.join(","));
  if (filters.prices.length) params.set("price", filters.prices.join(","));
  if (filters.rating) params.set("rating", filters.rating);
  if (filters.features.length) params.set("features", filters.features.join(","));
  if (filters.open) params.set("open", "true");
  if (filters.gems) params.set("gems", "true");
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));

  return params;
}

// What the discovery API understands.
export function toApiParams(filters) {
  const params = {
    ordering: SORT_TO_API[filters.sort],
    page: filters.page,
  };

  if (filters.search) params.search = filters.search;
  if (filters.types.length) params.business_type = filters.types.join(",");
  if (filters.prices.length) params.price_range = filters.prices.join(",");
  if (filters.rating) params.min_rating = filters.rating;
  if (filters.features.length) params.features = filters.features.join(",");
  if (filters.open) params.open_now = "true";
  if (filters.gems) params.hidden_gems = "true";

  return params;
}

export const countActiveFilters = (filters) =>
  filters.types.length +
  filters.prices.length +
  filters.features.length +
  (filters.rating ? 1 : 0) +
  (filters.open ? 1 : 0) +
  (filters.gems ? 1 : 0);
