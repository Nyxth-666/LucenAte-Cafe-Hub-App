import { Star } from "lucide-react";

// Read-only star rating.
function Stars({ rating, size = 15 }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          className={value <= Math.round(rating) ? "fill-warning text-warning" : "text-border"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export default Stars;
