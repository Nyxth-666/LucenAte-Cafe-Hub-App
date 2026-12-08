import { Link, NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ExternalLink,
  Images,
  LayoutDashboard,
  MessageSquare,
  Store,
  UtensilsCrossed,
} from "lucide-react";

import logoImage from "../../assets/logo.png";
import UserMenu from "../../components/layout/UserMenu";
import StatusBadge from "../../components/dashboard/StatusBadge";
import { FullPageSpinner } from "../../components/routes/ProtectedRoute";
import { getMyBusinesses } from "../../api/owner";
import { typeLabel } from "../../constants/business";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/business", label: "Business info", icon: Store },
  { to: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed },
  { to: "/dashboard/photos", label: "Photos", icon: Images },
  { to: "/dashboard/reviews", label: "Reviews", icon: MessageSquare },
];

function EmptyState({ title, text, action }) {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="font-display text-2xl font-bold text-text-dark">{title}</h1>
      <p className="mt-2 text-text-secondary">{text}</p>
      {action}
    </div>
  );
}

function DashboardLayout() {
  const { data: businesses, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-businesses"],
    queryFn: getMyBusinesses,
  });

  // An owner registers one business, so we work with the first.
  const business = businesses?.[0];

  const linkClass = ({ isActive }) =>
    `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-accent text-white"
        : "text-text-secondary hover:bg-background hover:text-text-dark"
    }`;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold text-text-dark">
            <img src={logoImage} alt="" className="h-10 w-10 object-contain" />
            LucenAte
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/explore"
              className="hidden items-center gap-1.5 text-sm text-text-secondary transition hover:text-accent sm:flex"
            >
              Browse LucenAte
              <ExternalLink size={14} aria-hidden="true" />
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      {isLoading && <FullPageSpinner />}

      {isError && (
        <EmptyState
          title="Couldn’t load your business"
          text="Check your connection and try again."
          action={
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try again
            </button>
          }
        />
      )}

      {!isLoading && !isError && !business && (
        <EmptyState
          title="No business yet"
          text="This account doesn’t have a business registered."
          action={
            <Link
              to="/explore"
              className="mt-5 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white"
            >
              Back to Explore
            </Link>
          }
        />
      )}

      {business && (
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[250px_1fr] lg:py-8">
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="mb-4 hidden rounded-2xl border border-border bg-surface p-4 lg:block">
              <p className="truncate font-display text-lg font-bold text-text-dark">
                {business.name}
              </p>
              <p className="mt-0.5 text-sm text-text-secondary">
                {typeLabel(business.business_type)} · {business.price_range}
              </p>
              <div className="mt-3">
                <StatusBadge status={business.status} />
              </div>
            </div>

            <nav
              aria-label="Dashboard"
              className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
            >
              {NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={linkClass}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </aside>

          <main className="min-w-0">
            <Outlet context={{ business }} />
          </main>
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;
