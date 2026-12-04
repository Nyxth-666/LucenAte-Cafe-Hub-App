import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { MessageSquare, Star } from "lucide-react";

import Panel from "../../components/dashboard/Panel";
import { useBusiness } from "../../components/dashboard/useBusiness";
import { secondaryButton } from "../../components/forms/styles";
import { getBusinessReviews } from "../../api/owner";
import { formatDate } from "../../utils/time";

function Stars({ rating }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={15}
          className={value <= rating ? "fill-warning text-warning" : "text-border"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewsTab() {
  const { business } = useBusiness();
  const [page, setPage] = useState(1);
  const isLive = business.status === "APPROVED";

  const reviews = useQuery({
    queryKey: ["reviews", business.id, page],
    queryFn: () => getBusinessReviews(business.id, page),
    enabled: isLive, // the API only serves reviews of approved businesses
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-text-dark sm:text-3xl">Reviews</h1>
        <p className="mt-1 text-text-secondary">What visitors say about {business.name}.</p>
      </div>

      {business.review_count > 0 && (
        <p className="flex items-center gap-2 text-text-dark">
          <Star size={20} className="fill-warning text-warning" aria-hidden="true" />
          <span className="font-display text-2xl font-bold">
            {business.average_rating?.toFixed(1)}
          </span>
          <span className="text-text-secondary">
            from {business.review_count} review{business.review_count > 1 ? "s" : ""}
          </span>
        </p>
      )}

      {!isLive && (
        <Panel>
          <p className="text-center text-text-secondary">
            Reviews open once your listing is live.
          </p>
        </Panel>
      )}

      {isLive && reviews.isLoading && <p className="text-text-secondary">Loading reviews…</p>}

      {isLive && reviews.isError && (
        <p role="alert" className="text-error">Couldn’t load reviews. Try again later.</p>
      )}

      {isLive && reviews.isSuccess && reviews.data.results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-accent/50 bg-surface px-6 py-14 text-center">
          <MessageSquare size={28} className="mx-auto text-accent" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-text-dark">No reviews yet</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Reviews show up here once customers share their visit.
          </p>
        </div>
      )}

      {isLive && reviews.isSuccess && reviews.data.results.length > 0 && (
        <>
          <ul className="space-y-4">
            {reviews.data.results.map((review) => (
              <li key={review.id} className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-text-dark">{review.reviewer_name}</span>
                    <Stars rating={review.rating} />
                  </div>
                  <span className="text-sm text-text-secondary">{formatDate(review.created_at)}</span>
                </div>

                {review.comment && (
                  <p className="mt-3 text-sm leading-6 text-text-secondary">{review.comment}</p>
                )}
              </li>
            ))}
          </ul>

          {(reviews.data.previous || reviews.data.next) && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={!reviews.data.previous}
                onClick={() => setPage((current) => current - 1)}
                className={secondaryButton}
              >
                Newer
              </button>
              <span className="text-sm text-text-secondary">Page {page}</span>
              <button
                type="button"
                disabled={!reviews.data.next}
                onClick={() => setPage((current) => current + 1)}
                className={secondaryButton}
              >
                Older
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ReviewsTab;
