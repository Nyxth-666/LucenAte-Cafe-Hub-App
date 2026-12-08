import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import ReviewForm from "../reviews/ReviewForm";
import PaginationBar from "../ui/PaginationBar";
import Stars from "../ui/Stars";
import { getBusinessReviews } from "../../api/owner";
import { createReview, deleteReview, getMyReviews, updateReview } from "../../api/profile";
import { useAuth } from "../../context/useAuth";
import { flattenErrors } from "../../utils/auth";
import { formatDate } from "../../utils/time";

function BusinessReviews({ business }) {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);

  const reviews = useQuery({
    queryKey: ["reviews", business.id, page],
    queryFn: () => getBusinessReviews(business.id, page),
    placeholderData: keepPreviousData,
  });

  // Has this user already reviewed this place?
  const mine = useQuery({
    queryKey: ["my-review", business.id, user?.id],
    queryFn: () => getMyReviews({ business: business.id }),
    enabled: Boolean(user),
  });
  const myReview = mine.data?.results?.[0] ?? null;

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["reviews"] });
    queryClient.invalidateQueries({ queryKey: ["my-review"] });
    queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    queryClient.invalidateQueries({ queryKey: ["business"] }); // average + count
  }

  const onError = (error) =>
    toast.error(flattenErrors(error.response?.data)[0] || "Something went wrong. Try again.");

  const create = useMutation({
    mutationFn: (values) => createReview(business.id, values),
    onSuccess: () => {
      toast.success("Thanks for your review!");
      refresh();
    },
    onError,
  });

  const update = useMutation({
    mutationFn: (values) => updateReview(myReview.id, values),
    onSuccess: () => {
      toast.success("Review updated.");
      setEditing(false);
      refresh();
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: () => deleteReview(myReview.id),
    onSuccess: () => {
      toast.success("Review deleted.");
      refresh();
    },
    onError,
  });

  const average = business.average_rating;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-dark">Reviews</h2>
        <p className="mt-1 text-sm text-text-secondary">
          What visitors say about {business.name}.
        </p>
      </div>

      {business.review_count > 0 && average != null && (
        <div className="flex items-center gap-3">
          <span className="font-display text-3xl font-bold text-text-dark">{average.toFixed(1)}</span>
          <div>
            <Stars rating={average} size={18} />
            <p className="mt-0.5 text-sm text-text-secondary">
              {business.review_count} review{business.review_count > 1 ? "s" : ""}
            </p>
          </div>
        </div>
      )}

      {/* Write / edit your own */}
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        {!user && (
          <p className="text-sm text-text-secondary">
            <Link to="/login" state={{ from: location.pathname }} className="font-semibold text-accent hover:underline">
              Log in
            </Link>{" "}
            to share your experience.
          </p>
        )}

        {user && mine.isLoading && <p className="text-sm text-text-secondary">Loading…</p>}

        {user && mine.isSuccess && !myReview && (
          <>
            <h3 className="mb-4 font-display text-lg font-bold text-text-dark">Write a review</h3>
            <ReviewForm submitting={create.isPending} onSubmit={(values) => create.mutate(values)} />
          </>
        )}

        {user && myReview && !editing && (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-text-dark">Your review</h3>
                <div className="mt-1.5 flex items-center gap-3">
                  <Stars rating={myReview.rating} />
                  <span className="text-xs text-text-secondary">{formatDate(myReview.created_at)}</span>
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing(true)} aria-label="Edit your review" className="rounded-lg p-2 text-text-secondary transition hover:bg-background hover:text-text-dark">
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => { if (window.confirm("Delete your review?")) remove.mutate(); }}
                  aria-label="Delete your review"
                  className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-text-secondary">{myReview.comment}</p>
          </div>
        )}

        {user && myReview && editing && (
          <ReviewForm
            initial={myReview}
            submitting={update.isPending}
            submitLabel="Save changes"
            onSubmit={(values) => update.mutate(values)}
            onCancel={() => setEditing(false)}
          />
        )}
      </div>

      {/* Everyone's reviews */}
      {reviews.isLoading && <p className="text-text-secondary">Loading reviews…</p>}
      {reviews.isError && <p role="alert" className="text-error">Couldn’t load reviews.</p>}

      {reviews.isSuccess && reviews.data.results.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/30">
            <MessageSquare size={30} className="text-accent" />
          </div>
          <h3 className="mt-5 text-lg font-bold text-text-dark">No reviews yet</h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
            Be the first to share your experience at {business.name}.
          </p>
        </div>
      )}

      {reviews.isSuccess && reviews.data.results.length > 0 && (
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

          <PaginationBar
            page={page}
            hasPrevious={Boolean(reviews.data.previous)}
            hasNext={Boolean(reviews.data.next)}
            onPrevious={() => setPage((current) => current - 1)}
            onNext={() => setPage((current) => current + 1)}
          />
        </>
      )}
    </section>
  );
}

export default BusinessReviews;
