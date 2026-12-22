export const peso = (value) =>
  `₱${Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

export const hasSizes = (item) => (item.sizes?.length ?? 0) > 0;

// "Small ₱55.00 · Large ₱105.00"
export const sizeSummary = (item) =>
  (item.sizes ?? []).map((size) => `${size.label} ${peso(size.price)}`).join(" · ");

// Groups items by category, in the menu's fixed category order.
// Returns [{ value, label, items }] for the categories that have items.
export function groupByCategory(items, categories) {
  const known = new Set(categories.map((category) => category.value));

  return categories
    .map((category) => ({
      ...category,
      items: items.filter(
        (item) =>
          item.category === category.value ||
          // anything with an unexpected category goes under "Others"
          (category.value === "OTHERS" && !known.has(item.category)),
      ),
    }))
    .filter((group) => group.items.length > 0);
}
