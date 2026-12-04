// Label + control + hint/error, wired together for screen readers.
function FormField({ id, label, error, hint, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-sm font-medium text-text-secondary"
        >
          {label}
        </label>
      )}

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-error">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-text-secondary">{hint}</p>
      )}
    </div>
  );
}

export default FormField;
