import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";

import StatusBadge from "../../components/dashboard/StatusBadge";
import { getAdminBusiness } from "../../api/admin";

const TABS = [
  { path: "", label: "Details", end: true },
  { path: "menu", label: "Menu" },
  { path: "photos", label: "Photos" },
];

// Wraps the Details / Menu / Photos tabs. The tabs read the business from
// the outlet context, exactly like the owner dashboard does.
function AdminBusinessEdit() {
  const { id } = useParams();

  const { data: business, isLoading, isError } = useQuery({
    queryKey: ["admin-business", id],
    queryFn: () => getAdminBusiness(id),
  });

  if (isLoading) return <p className="text-text-secondary">Loading…</p>;

  if (isError || !business) {
    return (
      <div>
        <p role="alert" className="text-error">Couldn’t load this business.</p>
        <Link to="/admin/businesses" className="mt-3 inline-block font-medium text-accent hover:underline">
          Back to the list
        </Link>
      </div>
    );
  }

  const tabClass = ({ isActive }) =>
    `shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition ${
      isActive
        ? "border-accent text-text-dark"
        : "border-transparent text-text-secondary hover:text-text-dark"
    }`;

  return (
    <div className="space-y-6">
      <Link
        to={`/admin/businesses/${business.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary transition hover:text-accent"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to review page
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">
            Edit {business.name}
          </h1>
          <p className="mt-1 text-text-secondary">
            {business.listed_by_admin
              ? "Listed by LucenAte. You manage this page."
              : "This business has its own account. Your changes are saved to their page."}
          </p>
        </div>
        <StatusBadge status={business.status} />
      </div>

      <nav aria-label="Edit sections" className="flex overflow-x-auto border-b border-border">
        {TABS.map((tab) => (
          <NavLink
            key={tab.label}
            to={tab.path ? `/admin/businesses/${business.id}/edit/${tab.path}` : `/admin/businesses/${business.id}/edit`}
            end={tab.end}
            className={tabClass}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet context={{ business }} />
    </div>
  );
}

export default AdminBusinessEdit;
