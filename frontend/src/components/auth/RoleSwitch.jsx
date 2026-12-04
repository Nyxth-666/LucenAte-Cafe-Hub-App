import { Link } from "react-router-dom";

// "I'm a food lover" | "I own a business" - each goes to its own form.
function RoleSwitch({ active }) {
  const base =
    "flex-1 rounded-full px-4 py-2.5 text-center text-sm font-medium transition";
  const on = "bg-primary-dark text-white";
  const off = "text-text-secondary hover:text-text-dark";

  return (
    <nav
      aria-label="Account type"
      className="flex rounded-full border border-border bg-background p-1"
    >
      <Link
        to="/register"
        aria-current={active === "user" ? "page" : undefined}
        className={`${base} ${active === "user" ? on : off}`}
      >
        I’m a food lover
      </Link>

      <Link
        to="/register/business"
        aria-current={active === "business" ? "page" : undefined}
        className={`${base} ${active === "business" ? on : off}`}
      >
        I own a business
      </Link>
    </nav>
  );
}

export default RoleSwitch;
