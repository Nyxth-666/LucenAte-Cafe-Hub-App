// One place for the look of every text input, so forms stay consistent.
export const inputClass = (hasError = false) =>
  [
    "w-full rounded-xl border bg-background px-4 py-3 text-sm text-text-dark",
    "outline-none transition placeholder:text-text-secondary/70",
    "focus:border-primary-dark focus:ring-2 focus:ring-primary/40",
    "disabled:cursor-not-allowed disabled:opacity-60",
    hasError ? "border-error" : "border-border",
  ].join(" ");

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-text-dark disabled:cursor-not-allowed disabled:opacity-60";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-6 py-2.5 text-sm font-semibold text-text-dark transition hover:border-primary-dark disabled:cursor-not-allowed disabled:opacity-60";
