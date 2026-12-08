import { secondaryButton } from "../forms/styles";

// Previous / Next for DRF-paginated lists.
function PaginationBar({ page, hasPrevious, hasNext, onPrevious, onNext }) {
  if (!hasPrevious && !hasNext) return null;

  return (
    <div className="mt-6 flex items-center justify-between">
      <button type="button" disabled={!hasPrevious} onClick={onPrevious} className={secondaryButton}>
        Previous
      </button>
      <span className="text-sm text-text-secondary">Page {page}</span>
      <button type="button" disabled={!hasNext} onClick={onNext} className={secondaryButton}>
        Next
      </button>
    </div>
  );
}

export default PaginationBar;
