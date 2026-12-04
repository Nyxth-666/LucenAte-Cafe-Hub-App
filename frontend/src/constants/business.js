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

export const defaultHours = () =>
  DAYS.map((_, day) => ({
    day,
    is_closed: day === 6,
    opening: "07:00",
    closing: "21:00",
  }));

export const MENU_CATEGORIES = [
  { value: "FOOD", label: "Food" },
  { value: "DRINKS", label: "Drinks" },
  { value: "DESSERTS", label: "Desserts" },
  { value: "OTHERS", label: "Others" },
];

export const STATUS_COPY = {
  PENDING: "Pending review",
  APPROVED: "Live",
  REJECTED: "Not approved",
  SUSPENDED: "Suspended",
};
