import { useState } from "react";
import { Search, UtensilsCrossed, Coffee } from "lucide-react";

function BusinessMenu({ business }) {
  const [search, setSearch] = useState("");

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
          className="w-full rounded-xl border border-border bg-surface py-3 pl-11 pr-4 text-sm text-text-dark outline-none transition placeholder:text-text-secondary/70 focus:border-accent"
        />
      </div>

      {/* Empty state */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
          <UtensilsCrossed
            size={30}
            className="text-accent"
          />
        </div>

        <h3 className="mt-5 text-lg font-bold text-text-dark">
          Menu coming soon
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          The menu for {business.name} hasn't been added yet.
          Check back later to discover their available food and drinks.
        </p>
      </div>

    </section>
  );
}

export default BusinessMenu;
