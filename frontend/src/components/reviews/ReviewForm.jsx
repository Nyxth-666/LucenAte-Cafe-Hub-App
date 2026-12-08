import { useState } from "react";
import { Star } from "lucide-react";

import FormField from "../forms/FormField";
import { inputClass, primaryButton, secondaryButton } from "../forms/styles";

const MAX_COMMENT = 600;

// Used to write a new review and to edit an existing one.
function ReviewForm({ initial, submitting, submitLabel = "Post review", onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();

    const next = {};
    if (!rating) next.rating = "Choose a star rating.";
    if (!comment.trim()) next.comment = "Tell others about your visit.";
    else if (comment.length > MAX_COMMENT) next.comment = `Keep it under ${MAX_COMMENT} characters.`;
    setErrors(next);
    if (Object.keys(next).length) return;

    onSubmit({ rating, comment: comment.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-medium text-text-secondary">Your rating</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value > 1 ? "s" : ""}`}
              onClick={() => setRating(value)}
              className="rounded p-0.5"
            >
              <Star
                size={26}
                className={value <= rating ? "fill-warning text-warning" : "text-border"}
              />
            </button>
          ))}
        </div>
        {errors.rating && (
          <p role="alert" className="mt-1.5 text-xs text-error">{errors.rating}</p>
        )}
      </div>

      <FormField
        id="review-comment"
        label="Your review"
        error={errors.comment}
        hint={`${comment.length}/${MAX_COMMENT}`}
      >
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="What did you order? What stood out?"
          className={`${inputClass(Boolean(errors.comment))} resize-y`}
        />
      </FormField>

      <div className="flex gap-3">
        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ReviewForm;
