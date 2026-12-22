import { useState } from "react";
import { Search } from "lucide-react";

function ExploreSearch({ onSearch, initialValue = "" }) {
  const [searchInput, setSearchInput] = useState(initialValue);

  function handleSubmit(event) {
    event.preventDefault();

    onSearch?.(searchInput.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 transition focus-within:border-primary-dark">
        <Search
          size={18}
          className="shrink-0 text-text-secondary"
        />

        <input
          type="text"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder='Search by name, dish, or category - try "matcha"'
          className="w-full min-w-0 bg-transparent text-sm text-text-dark outline-none placeholder:text-text-secondary"
        />
      </div>
    </form>
  );
}

export default ExploreSearch;
