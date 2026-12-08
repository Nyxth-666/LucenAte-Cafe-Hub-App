import { Link } from "react-router-dom";
import { Coffee } from "lucide-react";

import { typeLabel } from "../../constants/business";
import { cardImage } from "../../utils/cloudinary";

// A horizontal card for a business inside a list (saved, check-ins, reviews).
// `children` is the extra content under the name (a note, a review, buttons).
function PlaceCard({ businessId, name, type, price, barangay, image, children, actions }) {
  return (
    <li className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
      <Link
        to={`/businesses/${businessId}`}
        aria-label={`Open ${name}`}
        className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/30 sm:h-24 sm:w-32"
      >
        {image ? (
          <img src={cardImage(image, 320)} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <Coffee size={26} className="text-accent" aria-hidden="true" />
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={`/businesses/${businessId}`}
          className="block truncate font-display text-lg font-bold text-text-dark hover:text-accent"
        >
          {name}
        </Link>
        <p className="mt-0.5 truncate text-sm text-text-secondary">
          {typeLabel(type)} · {price}
          {barangay && ` · ${barangay}`}
        </p>

        {children}
      </div>

      {actions && <div className="flex shrink-0 items-start">{actions}</div>}
    </li>
  );
}

export default PlaceCard;
