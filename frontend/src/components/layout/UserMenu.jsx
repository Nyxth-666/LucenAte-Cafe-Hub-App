import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, ShieldCheck, User } from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../../context/useAuth";

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return undefined;

    const handleClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const name = user.first_name || user.email;
  const initial = name.charAt(0).toUpperCase();

  const itemClass =
    "flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-text-dark transition hover:bg-background";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3 transition hover:border-primary-dark"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
          {initial}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-medium text-text-dark sm:block">
          {name}
        </span>
        <ChevronDown size={16} className="text-text-secondary" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-lg"
        >
          <Link
            to="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <User size={16} aria-hidden="true" />
            My profile
          </Link>

          {user.is_admin && (
            <Link
              to="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              Admin
            </Link>
          )}

          {user.role === "BUSINESS_OWNER" && (
            <Link
              to="/dashboard"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              My dashboard
            </Link>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout();
              toast.success("You’ve been signed out.");
            }}
            className={itemClass}
          >
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default UserMenu;
