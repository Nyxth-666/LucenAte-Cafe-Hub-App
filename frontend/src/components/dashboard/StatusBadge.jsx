import { STATUS_COPY } from "../../constants/business";

const STYLES = {
  PENDING: "bg-warning/20 text-text-dark",
  APPROVED: "bg-success/20 text-success",
  REJECTED: "bg-error/15 text-error",
  SUSPENDED: "bg-error/15 text-error",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        STYLES[status] ?? STYLES.PENDING
      }`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_COPY[status] ?? status}
    </span>
  );
}

export default StatusBadge;
