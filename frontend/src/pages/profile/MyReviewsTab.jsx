import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import EmptyState from "../../components/profile/EmptyState";
import PlaceCard from "../../components/profile/PlaceCard";
import ReviewForm from "../../components/reviews/ReviewForm";
import PaginationBar from "../../components/ui/PaginationBar";
import Stars from "../../components/ui/Stars";
import { deleteReview, getMyReviews, updateReview } from "../../api/profile";
import { flattenErrors } from "../../utils/auth";
import { formatDate } from "../../utils/time";

function MyReviewsTab() {
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const queryClient = useQueryClient();

  const reviews = useQuery({
    queryKey: ["my-reviews", page],
    queryFn: () => getMyReviews({ page }),
    placeholderData: keepPreviousData,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    queryClient.invalidateQueries({ queryKey: ["my-review"] });
    queryClient.invalidateQueries({ queryKey: ["reviews"] });
    queryClient.invalidateQueries({ queryKey: ["business"] });
  }

  const onError = (error) =>
    toast.error(flattenErrors(error.response?.data)[0] || "Something went wrong. Try again.");

  const save = useMutation({
    mutationFn: ({ id, ...payload }) => updateReview(id, payload),
    onSuccess: () => {
      toast.success("Review updated.");
      setEditingId(null);
      refresh();
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: (review) => deleteReview(review.id),
    onSuccess: () => {
      toast.success("Review deleted.");
      refresh();
    },
    onError,
  });

  if (reviews.isLoading) return <p className="text-text-secondary">Loading…</p>;
  if (reviews.isError) return <p role="alert" className="text-error">Couldn’t load your reviews.</p>;

  const { results, count, next, previous } = reviews.data;

  if (results.length === 0 && page === 1) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="You haven’t reviewed anywhere yet"
        text="Share what you ordered and how it was. Small places love hearing from you."
      />
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-text-secondary">
        {count} review{count === 1 ? "" : "s"}
      </p>

      <ul className="space-y-4">
        {results.map((review) => (
          <PlaceCard
            key={review.id}
            businessId={review.business}
            name={review.business_name}
            type={review.business_type}
            price=""
            barangay={review.barangay}
            image={review.cover_image}
            actions={
              editingId === review.id ? null : (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingId(review.id)}
                    aria-label={`Edit your review of ${review.business_name}`}
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-background hover:text-text-dark"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Delete this review?")) remove.mutate(review);
                    }}
                    aria-label={`Delete your review of ${review.business_name}`}
                    className="rounded-lg p-2 text-text-secondary transition hover:bg-error/10 hover:text-error"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )
            }
          >
            {editingId === review.id ? (
              <div className="mt-4">
                <ReviewForm
                  initial={review}
                  submitting={save.isPending}
                  submitLabel="Save changes"
                  onSubmit={(values) => save.mutate({ id: review.id, ...values })}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <>
                <div className="mt-2 flex items-center gap-3">
                  <Stars rating={review.rating} />
                  <span className="text-xs text-text-secondary">{formatDate(review.created_at)}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-text-secondary">{review.comment}</p>
              </>
            )}
          </PlaceCard>
        ))}
      </ul>

      <PaginationBar
        page={page}
        hasPrevious={Boolean(previous)}
        hasNext={Boolean(next)}
        onPrevious={() => setPage((current) => current - 1)}
        onNext={() => setPage((current) => current + 1)}
      />
    </>
  );
}

export default MyReviewsTab;
