import { Link, NavLink, Outlet } from "react-router-dom";
import { ExternalLink, LayoutDashboard, Store } from "lucide-react";

import logoImage from "../../assets/logo.png";
import UserMenu from "../../components/layout/UserMenu";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/businesses", label: "Businesses", icon: Store },
];

function AdminLayout() {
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
          <Link to="/admin" className="flex items-center gap-2 font-display text-xl font-bold text-text-dark">
            <img src={logoImage} alt="" className="h-10 w-10 object-contain" />
            LucenAte
            <span className="rounded-full bg-primary/40 px-2.5 py-0.5 font-sans text-xs font-semibold text-text-dark">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="hidden items-center gap-1.5 text-sm text-text-secondary transition hover:text-accent sm:flex"
            >
              View site
              <ExternalLink size={14} aria-hidden="true" />
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[220px_1fr] lg:py-8">
        <nav
          aria-label="Admin"
          className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:sticky lg:top-6 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0"
        >
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
