import { NavLink, Outlet } from "react-router-dom";
import { CalendarCheck, Heart, MessageSquare, Settings } from "lucide-react";

import { useAuth } from "../../context/useAuth";
import { formatDate } from "../../utils/time";

const TABS = [
  { to: "/profile", label: "Saved places", icon: Heart, end: true },
  { to: "/profile/check-ins", label: "Check-ins", icon: CalendarCheck },
  { to: "/profile/reviews", label: "My reviews", icon: MessageSquare },
  { to: "/profile/settings", label: "Settings", icon: Settings },
];

const ROLE_LABEL = {
  USER: "Food lover",
  BUSINESS_OWNER: "Business owner",
  ADMIN: "Administrator",
};

function ProfileLayout() {
  const { user } = useAuth();

  const fullName = `${user.first_name} ${user.last_name}`.trim() || user.email;

  const tabClass = ({ isActive }) =>
    `flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
      isActive
        ? "border-accent text-text-dark"
        : "border-transparent text-text-secondary hover:text-text-dark"
    }`;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <header className="flex items-center gap-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent font-display text-2xl font-bold text-white sm:h-20 sm:w-20 sm:text-3xl"
        >
          {fullName.charAt(0).toUpperCase()}
        </span>

        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold text-text-dark sm:text-3xl">
            {fullName}
          </h1>
          <p className="truncate text-text-secondary">{user.email}</p>
          <p className="mt-1 text-sm text-text-secondary">
            {ROLE_LABEL[user.role] ?? "Member"}
            {user.date_joined && ` · member since ${formatDate(user.date_joined)}`}
          </p>
        </div>
      </header>

      <nav
        aria-label="Profile"
        className="-mx-5 mt-8 flex overflow-x-auto border-b border-border px-5 sm:mx-0 sm:px-0"
      >
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}

export default ProfileLayout;
