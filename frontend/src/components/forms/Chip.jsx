// Pill used for price range, features, etc.
function Chip({ selected, onClick, children, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-full border px-4 py-1.5 text-sm transition disabled:opacity-60 ${
        selected
          ? "border-primary bg-primary text-text-dark"
          : "border-border bg-surface text-text-secondary hover:border-primary-dark"
      }`}
    >
      {children}
    </button>
  );
}

export default Chip;
