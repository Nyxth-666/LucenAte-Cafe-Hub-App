import { Star, MessageSquare } from "lucide-react";

function BusinessReviews({ business }) {
  return (
    <section className="space-y-6">
      {/* Heading */}
      <div>
        <h2 className="text-xl font-bold text-text-dark">
          Reviews
        </h2>

        <p className="mt-1 text-sm text-text-secondary">
          See what visitors think about {business.name}.
        </p>
      </div>

      {/* Reviews empty state */}
      <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
          <MessageSquare size={30} className="text-accent" />
        </div>

        <h3 className="mt-5 text-lg font-bold text-text-dark">
          No reviews yet
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          Be the first to share your experience at {business.name}.
          Customer reviews will appear here.
        </p>

        <div className="mt-6 flex items-center gap-2 text-xs text-text-secondary">
          <Star size={15} />
          <span>Customer ratings and reviews</span>
        </div>
      </div>
    </section>
  );
}

export default BusinessReviews;
