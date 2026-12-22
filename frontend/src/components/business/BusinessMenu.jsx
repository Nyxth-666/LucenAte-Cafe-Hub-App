import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, UtensilsCrossed } from "lucide-react";

import CategoryNav from "../menu/CategoryNav";
import { getMenu } from "../../api/owner";
import { MENU_CATEGORIES } from "../../constants/business";
import { cardImage } from "../../utils/cloudinary";
import { groupByCategory, hasSizes, peso } from "../../utils/menu";

function MenuRow({ item }) {
  return (
    <li className="flex items-start gap-4 py-4">
      {item.image_url && (
        <img
          src={cardImage(item.image_url, 200)}
          alt={item.name}
          loading="lazy"
          className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover sm:h-20 sm:w-20"
        />
      )}

      <div className="min-w-0 flex-1">
        <p className={`font-medium ${item.is_available ? "text-text-dark" : "text-text-secondary line-through"}`}>
          {item.name}
          {!item.is_available && (
            <span className="ml-2 text-xs font-normal no-underline">Unavailable</span>
          )}
        </p>
        {item.description && (
          <p className="mt-0.5 text-sm text-text-secondary">{item.description}</p>
        )}
      </div>

      {hasSizes(item) ? (
        // One line per size, cheapest first: "Small ₱55.00 / Large ₱105.00"
        <ul className="shrink-0 space-y-0.5 text-right text-sm">
          {item.sizes.map((size) => (
            <li key={size.id} className="flex justify-end gap-3">
              <span className="text-text-secondary">{size.label}</span>
              <span className="w-20 font-medium text-text-dark">{peso(size.price)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <span className="shrink-0 font-medium text-text-dark">{peso(item.price)}</span>
      )}
    </li>
  );
}

function BusinessMenu({ business }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");

  const menu = useQuery({
    queryKey: ["menu", business.id],
    queryFn: () => getMenu(business.id),
  });

  const term = search.trim().toLowerCase();
  const matching = (menu.data ?? []).filter(
    (item) =>
      !term ||
      item.name.toLowerCase().includes(term) ||
      (item.description ?? "").toLowerCase().includes(term),
  );

  const groups = groupByCategory(matching, MENU_CATEGORIES);
  const shown = groups.some((group) => group.value === activeCategory)
    ? groups.filter((group) => group.value === activeCategory)
    : groups;

  return (
    <section className="space-y-6">

      {/* Menu heading */}
      <div>
        <h2 className="text-xl font-bold text-text-dark">
          Menu
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Explore what {business.name} has to offer.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
        />

        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search menu items..."
          aria-label="Search menu items"
          className="w-full rounded-xl border border-border bg-surface py-3 pl-11 pr-4 text-sm text-text-dark outline-none transition placeholder:text-text-secondary/70 focus:border-accent"
        />
      </div>

      {menu.isLoading && <p className="text-text-secondary">Loading menu…</p>}

      {menu.isError && (
        <p role="alert" className="text-error">Couldn’t load the menu. Try again later.</p>
      )}

      {menu.isSuccess && matching.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
            <UtensilsCrossed size={30} className="text-accent" />
          </div>

          <h3 className="mt-5 text-lg font-bold text-text-dark">
            {term ? "No items match your search" : "Menu coming soon"}
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
            {term
              ? "Try a different word."
              : `The menu for ${business.name} hasn't been added yet.`}
          </p>
        </div>
      )}

      <CategoryNav
        groups={groups}
        total={matching.length}
        active={shown.length === groups.length ? "" : activeCategory}
        onChange={setActiveCategory}
      />

      {shown.map((group) => (
        <div key={group.value}>
          <h3 className="mb-2 font-display text-lg font-bold text-text-dark">{group.label}</h3>

          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface px-5">
            {group.items.map((item) => (
              <MenuRow key={item.id} item={item} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default BusinessMenu;
