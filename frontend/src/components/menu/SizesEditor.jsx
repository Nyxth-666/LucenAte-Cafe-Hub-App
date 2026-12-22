import { Plus, X } from "lucide-react";

import { inputClass } from "../forms/styles";
import Toggle from "../forms/Toggle";
import { MAX_SIZES, SIZE_SUGGESTIONS } from "../../constants/business";

// For items sold in sizes: Small ₱55, Large ₱105.
// sizes = [{ label: "Small", price: "55" }]; an empty list means "one price".
function SizesEditor({ sizes, onChange, error }) {
  const enabled = sizes.length > 0;

  const update = (index, patch) =>
    onChange(sizes.map((size, i) => (i === index ? { ...size, ...patch } : size)));

  return (
    <div>
      <label className="flex items-center gap-3 text-sm text-text-dark">
        <Toggle
          checked={enabled}
          onChange={(on) =>
            onChange(
              on
                ? [
                    { label: "Small", price: "" },
                    { label: "Large", price: "" },
                  ]
                : [],
            )
          }
          label="Comes in different sizes"
        />
        Comes in different sizes (e.g. Small / Large)
      </label>

      {enabled && (
        <div className="mt-3 space-y-2 rounded-xl border border-border bg-background p-3">
          <datalist id="size-suggestions">
            {SIZE_SUGGESTIONS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>

          {sizes.map((size, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                list="size-suggestions"
                value={size.label}
                onChange={(event) => update(index, { label: event.target.value })}
                placeholder="Size, e.g. Small"
                aria-label={`Size ${index + 1} name`}
                maxLength={40}
                className={`${inputClass()} min-w-0 flex-1 py-2`}
              />
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={size.price}
                onChange={(event) => update(index, { price: event.target.value })}
                placeholder="₱ price"
                aria-label={`Size ${index + 1} price`}
                className={`${inputClass()} w-28 py-2`}
              />
              <button
                type="button"
                onClick={() => onChange(sizes.filter((_, i) => i !== index))}
                aria-label={`Remove size ${index + 1}`}
                className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
              >
                <X size={16} />
              </button>
            </div>
          ))}

          {sizes.length < MAX_SIZES && (
            <button
              type="button"
              onClick={() => onChange([...sizes, { label: "", price: "" }])}
              className="flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              <Plus size={15} aria-hidden="true" />
              Add a size
            </button>
          )}

          <p className="text-xs text-text-secondary">
            Visitors see every size. The lowest price is shown as “from ₱…” in lists.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default SizesEditor;
