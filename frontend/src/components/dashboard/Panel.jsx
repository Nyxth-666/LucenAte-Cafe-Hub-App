// A titled white card. Keeps every dashboard section looking the same.
function Panel({ title, description, action, children, id }) {
  return (
    <section
      id={id}
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-text-dark">{title}</h2>
            {description && (
              <p className="mt-0.5 text-sm text-text-secondary">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export default Panel;
