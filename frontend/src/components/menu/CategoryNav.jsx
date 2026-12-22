// "All | Coffee 4 | Food 6 | ..." chips to jump around a long menu.
// groups = [{ value, label, items }]
function CategoryNav({ groups, total, active, onChange }) {
  if (groups.length < 2) return null; // nothing to choose between

  const chip = (selected) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm transition ${
      selected
        ? "border-accent bg-accent text-white"
        : "border-border bg-surface text-text-secondary hover:border-primary-dark hover:text-text-dark"
    }`;

  return (
    <div
      role="tablist"
      aria-label="Menu categories"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      <button type="button" role="tab" aria-selected={active === ""} onClick={() => onChange("")} className={chip(active === "")}>
        All <span className="opacity-70">{total}</span>
      </button>

      {groups.map((group) => (
        <button
          key={group.value}
          type="button"
          role="tab"
          aria-selected={active === group.value}
          onClick={() => onChange(group.value)}
          className={chip(active === group.value)}
        >
          {group.label} <span className="opacity-70">{group.items.length}</span>
        </button>
      ))}
    </div>
  );
}

export default CategoryNav;
