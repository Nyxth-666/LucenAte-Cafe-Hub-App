import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import StatusBadge from "../dashboard/StatusBadge";
import { typeLabel } from "../../constants/business";
import { formatDate } from "../../utils/time";

// One line in an admin list. The whole row is a link to the review page.
function BusinessRow({ business }) {
  const owner = business.owner;
  const location = business.locations?.[0];

  return (
    <li>
      <Link
        to={`/admin/businesses/${business.id}`}
        className="flex items-center gap-4 px-4 py-4 transition hover:bg-background sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-text-dark">{business.name}</p>
          <p className="mt-0.5 truncate text-sm text-text-secondary">
            {typeLabel(business.business_type)} · {business.price_range}
            {location && ` · ${location.barangay}`}
          </p>
          <p className="mt-0.5 truncate text-xs text-text-secondary">
            {owner
              ? `${owner.first_name} ${owner.last_name} · ${owner.email} · sent ${formatDate(business.created_at)}`
              : `Listed by LucenAte · added ${formatDate(business.created_at)}`}
          </p>
        </div>

        <StatusBadge status={business.status} />
        <ChevronRight size={18} className="shrink-0 text-text-secondary" aria-hidden="true" />
      </Link>
    </li>
  );
}

export default BusinessRow;
