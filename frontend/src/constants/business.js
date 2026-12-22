// Mirrors backend/apps/businesses/models.py
export const BUSINESS_TYPES = [
  { value: "CAFE", label: "Café" },
  { value: "COFFEE_SHOP", label: "Coffee shop" },
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "BAKERY", label: "Bakery" },
  { value: "DESSERT", label: "Dessert" },
  { value: "FAST_FOOD", label: "Fast food" },
  { value: "TEA_SHOP", label: "Tea shop" },
];

export const typeLabel = (value) =>
  BUSINESS_TYPES.find((type) => type.value === value)?.label ?? value;

export const PRICE_RANGES = ["₱", "₱₱", "₱₱₱"];

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Backend day numbers: Monday = 0 ... Sunday = 6
export const defaultHours = () =>
  DAYS.map((_, day) => ({
    day,
    is_closed: day === 6,
    opening: "07:00",
    closing: "21:00",
  }));

// Mirrors backend/apps/menus/models.py. The ORDER here is the order menus
// are shown in. (To add a category: add it here AND in the Django model.)
export const MENU_CATEGORIES = [
  { value: "COFFEE", label: "Coffee" },
  { value: "NON_COFFEE", label: "Non-Coffee" },
  { value: "TEA", label: "Tea" },
  { value: "BEVERAGES", label: "Beverages" },
  { value: "MEAL", label: "Meals" },
  { value: "FOOD", label: "Food" },
  { value: "SNACKS", label: "Snacks" },
  { value: "PASTRIES", label: "Pastries & Bread" },
  { value: "DESSERTS", label: "Desserts" },
  { value: "OTHERS", label: "Others" },
];

export const menuCategoryLabel = (value) =>
  MENU_CATEGORIES.find((category) => category.value === value)?.label ?? "Others";

// Common drink sizes, offered as suggestions (any name can be typed).
export const SIZE_SUGGESTIONS = [
  "Small",
  "Medium",
  "Large",
  "Regular",
  "Hot",
  "Iced",
  "12 oz",
  "16 oz",
  "22 oz",
  "Solo",
  "Sharing",
];

export const MAX_SIZES = 6;

// Links from the home page use these slugs: /explore?category=coffee-shops
export const CATEGORY_SLUGS = {
  "coffee-shops": "COFFEE_SHOP",
  cafes: "CAFE",
  restaurants: "RESTAURANT",
  bakeries: "BAKERY",
  desserts: "DESSERT",
  "fast-food": "FAST_FOOD",
  "fast-foods": "FAST_FOOD",
  "tea-shops": "TEA_SHOP",
};

export const FEATURE_FALLBACK = [
  "Wi-Fi",
  "Air-conditioned",
  "Study-friendly",
  "Outdoor seating",
  "Power outlets",
  "Pet-friendly",
];

export const STATUS_COPY = {
  PENDING: "Pending review",
  APPROVED: "Live",
  REJECTED: "Not approved",
  SUSPENDED: "Suspended",
};
