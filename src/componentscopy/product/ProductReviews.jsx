import { useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle, MessageSquareText, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import ConfirmDialog from '../admin/ConfirmDialog';
import { StarDisplay, StarInput } from './StarRating';

const emptyForm = (name = '') => ({ rating: 0, name, title: '', comment: '' });
const FIELD_ORDER = ['rating', 'name', 'title', 'comment'];
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

function validate(form) {
  const errors = {};
  if (!form.rating) errors.rating = 'Please choose a rating.';
  if (!form.name.trim()) errors.name = 'Please enter your name.';
  if (!form.title.trim()) errors.title = 'Please add a short title.';
  if (form.comment.trim().length < 10) errors.comment = 'Your review should be at least 10 characters.';
  return errors;
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink">
      <CircleAlert className="h-3.5 w-3.5 text-gold" />
      {message}
    </p>
  );
}

const inputClasses = (hasError) =>
  `w-full rounded-md border bg-card px-3 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
    hasError ? 'border-gold' : 'border-line focus:border-gold'
  }`;

/** onSubmit saves the review on the server; if it throws, the server's message is shown here. */
function ReviewForm({ onSubmit, onCancel }) {
  const { user } = useAuth();
  const [form, setForm] = useState(() => emptyForm(user ? `${user.firstName} ${user.lastName}`.trim() : ''));
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaveError('');
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await onSubmit(form); // the form closes when it's saved
    } catch (error) {
      const fieldErrors = Object.fromEntries(Object.entries(error.fields ?? {}).filter(([field]) => FIELD_ORDER.includes(field)));
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      else setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-md border border-line bg-card p-5 sm:p-6">
      <h3 className="font-serif text-[22px] text-ink">Write a review</h3>

      <div className="mt-4">
        <p className="mb-1.5 text-[13px] font-medium text-ink">Your rating *</p>
        <StarInput value={form.rating} onChange={(value) => update('rating', value)} invalid={Boolean(errors.rating)} />
        <FieldError id="review-rating-error" message={errors.rating} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="review-name" className="mb-1.5 block text-[13px] font-medium text-ink">
            Name *
          </label>
          <input
            id="review-name"
            maxLength={60}
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby="review-name-error"
            className={`h-11 ${inputClasses(errors.name)}`}
          />
          <FieldError id="review-name-error" message={errors.name} />
        </div>
        <div>
          <label htmlFor="review-title" className="mb-1.5 block text-[13px] font-medium text-ink">
            Review title *
          </label>
          <input
            id="review-title"
            maxLength={120}
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Beautiful and comfortable"
            aria-invalid={Boolean(errors.title)}
            aria-describedby="review-title-error"
            className={`h-11 ${inputClasses(errors.title)}`}
          />
          <FieldError id="review-title-error" message={errors.title} />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="review-comment" className="mb-1.5 block text-[13px] font-medium text-ink">
          Your review *
        </label>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={2000}
          value={form.comment}
          onChange={(event) => update('comment', event.target.value)}
          placeholder="What did you like? How is the quality and comfort?"
          aria-invalid={Boolean(errors.comment)}
          aria-describedby="review-comment-error"
          className={`resize-y py-2.5 ${inputClasses(errors.comment)}`}
        />
        <FieldError id="review-comment-error" message={errors.comment} />
      </div>

      {saveError && (
        <p role="alert" className="mt-4 flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          {saveError}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="h-11 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:opacity-80"
        >
          {saving ? 'Posting…' : 'Submit Review'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-md border border-line bg-card px-5 text-[13px] font-medium text-ink hover:border-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/**
 * Review summary, list and form. Reviews are saved on the server and shown to everyone straight away.
 * No sample reviews are shipped — only real reviews submitted by customers are shown.
 * Admins see a "Remove" button on each review.
 */
export default function ProductReviews({ productName, reviewData, formOpen, onFormOpenChange }) {
  const { reviews, loading, error, addReview, removeReview, count, average, distribution } = reviewData;
  const { isAdmin } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [removing, setRemoving] = useState(null); // review waiting for "Remove?" to be confirmed
  const [removeError, setRemoveError] = useState('');

  const handleSubmit = async (form) => {
    await addReview(form);
    onFormOpenChange(false);
    setSubmitted(true);
  };

  const confirmRemove = async () => {
    const review = removing;
    setRemoving(null);
    setRemoveError('');
    try {
      await removeReview(review.id);
    } catch (removeProblem) {
      setRemoveError(`The review couldn’t be removed. ${removeProblem.message}`);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)] xl:gap-16">
      {/* Summary */}
      <div>
        <div className="flex items-end gap-3">
          <span className="font-serif text-[48px] leading-none text-ink">{count ? average.toFixed(1) : '0.0'}</span>
          <span className="pb-1.5 text-[13px] text-muted">out of 5</span>
        </div>
        <StarDisplay value={average} size={16} className="mt-2" />
        <p className="mt-1.5 text-[12.5px] text-muted">
          Based on {count} review{count === 1 ? '' : 's'}
        </p>

        <ul className="mt-5 space-y-2">
          {distribution.map((row) => (
            <li key={row.stars} className="flex items-center gap-3 text-[12px] text-muted">
              <span className="w-10 shrink-0">{row.stars} star</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                <span
                  className="block h-full rounded-full bg-olive"
                  style={{ width: count ? `${(row.count / count) * 100}%` : '0%' }}
                />
              </span>
              <span className="w-5 shrink-0 text-right">{row.count}</span>
            </li>
          ))}
        </ul>

        {!formOpen && (
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              onFormOpenChange(true);
            }}
            className="mt-6 h-11 w-full rounded-md bg-ink text-[13px] font-semibold text-white hover:bg-olive"
          >
            Write a review
          </button>
        )}
      </div>

      {/* Form + list */}
      <div>
        {submitted && (
          <p
            role="status"
            className="mb-5 flex items-center gap-2 rounded-md border border-olive/30 bg-olive/10 px-4 py-3 text-[13px] text-olive"
          >
            <CircleCheck className="h-4 w-4" />
            Thank you! Your review has been posted.
          </p>
        )}

        {formOpen && (
          <div className="mb-8">
            <ReviewForm onSubmit={handleSubmit} onCancel={() => onFormOpenChange(false)} />
          </div>
        )}

        {removeError && (
          <p role="alert" className="mb-5 flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {removeError}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-12" role="status" aria-label="Loading reviews">
            <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
          </div>
        ) : error ? (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            Reviews couldn’t be loaded. {error}
          </p>
        ) : reviews.length === 0 ? (
          !formOpen && (
            <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-12 text-center">
              <MessageSquareText className="mb-3 h-8 w-8 text-muted/60" strokeWidth={1.4} />
              <p className="font-serif text-[20px] text-ink">No reviews yet</p>
              <p className="mt-1 max-w-sm text-[13px] text-muted">
                Own the {productName}? Be the first to share your thoughts.
              </p>
            </div>
          )
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((review) => (
              <li key={review.id} className="py-5 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StarDisplay value={review.rating} size={14} />
                  <time dateTime={review.date} className="text-[12px] text-muted">
                    {dateFormat.format(new Date(review.date))}
                  </time>
                </div>
                <p className="mt-2 text-[14px] font-semibold text-ink">{review.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{review.comment}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-ink">— {review.name}</p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setRemoving(review)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted underline underline-offset-4 hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isAdmin && (
        <ConfirmDialog
          open={Boolean(removing)}
          title="Remove this review?"
          confirmLabel="Remove review"
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        >
          “{removing?.title}” by {removing?.name} will be removed from the product page for everyone.
        </ConfirmDialog>
      )}
    </div>
  );
}