import { ChevronDown } from "lucide-react";

function FilterGroup({ title, children, defaultOpen = true }) {
  return (
    <details
      className="border-b border-border py-4"
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-dark">
          {title}
        </h3>

        <ChevronDown
          size={16}
          className="shrink-0 text-text-secondary transition-transform duration-200 [&_details[open]_&]:rotate-180"
        />
      </summary>

      <div className="mt-4">
        {children}
      </div>
    </details>
  );
}

export default FilterGroup;
