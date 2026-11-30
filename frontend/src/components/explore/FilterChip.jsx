function FilterChip({ label, selected = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-lg border px-3 py-2 text-xs font-medium transition duration-200
        ${
          selected
            ? "border-accent bg-accent text-white"
            : "border-border bg-surface text-text-secondary hover:border-primary-dark hover:text-text-dark"
        }`}
    >
      {label}
    </button>
  );
}

export default FilterChip;
