import { Link } from "react-router-dom";

function EmptyState({ icon: Icon, title, text, linkTo = "/explore", linkLabel = "Explore places" }) {
  return (
    <div className="rounded-2xl border border-dashed border-accent/50 bg-surface px-6 py-14 text-center">
      <Icon size={30} className="mx-auto text-accent" aria-hidden="true" />
      <h2 className="mt-3 font-display text-lg font-bold text-text-dark">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">{text}</p>
      <Link
        to={linkTo}
        className="mt-5 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-text-dark"
      >
        {linkLabel}
      </Link>
    </div>
  );
}

export default EmptyState;
