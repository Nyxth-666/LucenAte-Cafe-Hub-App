import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import BusinessRow from "../../components/admin/BusinessRow";
import PaginationBar from "../../components/ui/PaginationBar";
import { inputClass, primaryButton } from "../../components/forms/styles";
import { getAdminBusinesses, getAdminStats } from "../../api/admin";

const TABS = [
  { value: "", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Live" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SUSPENDED", label: "Suspended" },
];

function AdminBusinesses() {
  // Filters live in the URL, so a filtered list can be bookmarked or shared.
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const managed = params.get("managed") ?? "";
  const page = Number(params.get("page") ?? 1);

  const [search, setSearch] = useState(q);

  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: getAdminStats });

  const list = useQuery({
    queryKey: ["admin-businesses", status, q, page, managed],
    queryFn: () => getAdminBusinesses({ status, q, page, managed }),
    placeholderData: keepPreviousData,
  });

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next);
  }

  const countFor = (value) => {
    const counts = stats.data?.businesses;
    if (!counts) return null;
    if (value === "") return Object.values(counts).reduce((sum, n) => sum + n, 0);
    return counts[value];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">Businesses</h1>
          <p className="mt-1 text-text-secondary">Review applications and manage live listings.</p>
        </div>

        <Link to="/admin/businesses/new" className={primaryButton}>
          <Plus size={16} aria-hidden="true" />
          New business
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {TABS.map((tab) => {
          const active = status === tab.value;
          const count = countFor(tab.value);

          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => update({ status: tab.value, page: "" })}
              className={`rounded-full border px-4 py-1.5 text-sm transition ${
                active
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-surface text-text-secondary hover:border-primary-dark"
              }`}
            >
              {tab.label}
              {count !== null && <span className="ml-1.5 opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>

      <label className="flex w-fit items-center gap-2 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={managed === "true"}
          onChange={(event) => update({ managed: event.target.checked ? "true" : "", page: "" })}
          className="h-4 w-4 accent-accent"
        />
        Only listings we created (no owner account)
      </label>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          update({ q: search.trim(), page: "" });
        }}
        className="relative max-w-md"
        role="search"
      >
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by business or owner…"
          aria-label="Search businesses"
          className={`${inputClass()} bg-surface pl-11`}
        />
      </form>

      {list.isLoading && <p className="text-text-secondary">Loading…</p>}
      {list.isError && <p role="alert" className="text-error">Couldn’t load businesses.</p>}

      {list.isSuccess && list.data.results.length === 0 && (
        <p className="rounded-2xl border border-dashed border-accent/50 bg-surface px-6 py-14 text-center text-text-secondary">
          Nothing matches those filters.
        </p>
      )}

      {list.isSuccess && list.data.results.length > 0 && (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {list.data.results.map((business) => (
              <BusinessRow key={business.id} business={business} />
            ))}
          </ul>

          <PaginationBar
            page={page}
            hasPrevious={Boolean(list.data.previous)}
            hasNext={Boolean(list.data.next)}
            onPrevious={() => update({ page: page > 2 ? String(page - 1) : "" })}
            onNext={() => update({ page: String(page + 1) })}
          />
        </>
      )}
    </div>
  );
}

export default AdminBusinesses;
