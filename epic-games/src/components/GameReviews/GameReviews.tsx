import { useId, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Coffee, Compass, MessageSquare, Mouse, Sparkles, Star, ThumbsUp, UsersRound } from "lucide-react";
import { useAppSelector } from "../../app/hooks";
import { useGetGameReviewsQuery, useWriteGameReviewMutation, type ReviewDraft } from "../../features/reviews/reviewsApi";
import { useLanguage } from "../../i18n/language";
import { getApiError } from "../../utils/apiError";
import Pagination from "../Pagination/Pagination";

const tags = {
  "beginner-friendly": { label: "Beginner-friendly", icon: Compass, color: "text-sky-300" },
  relaxing: { label: "Relaxing", icon: Coffee, color: "text-teal-300" },
  "strong-characters": { label: "Memorable characters", icon: UsersRound, color: "text-violet-300" },
  "intuitive-controls": { label: "Easy controls", icon: Mouse, color: "text-rose-300" },
  fun: { label: "Fun to play", icon: Sparkles, color: "text-amber-300" },
  recommended: { label: "Highly recommended", icon: ThumbsUp, color: "text-emerald-300" },
};
const button = "inline-flex min-h-10 items-center justify-center rounded-lg bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/15 disabled:opacity-50";

export function RatingStars({ score }: { score: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className="relative shrink-0">
          <Star size={16} className="text-white/35" />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.max(0, Math.min(1, score - index)) * 100}%` }}>
            <Star size={16} className="max-w-none fill-amber-300 text-amber-300" />
          </span>
        </span>
      ))}
    </span>
  );
}

function ReviewForm({ initial, slug, onClose }: { initial: ReviewDraft | null; slug: string; onClose: () => void }) {
  const { t } = useLanguage();
  const commentId = useId();
  const [draft, setDraft] = useState<ReviewDraft>(initial ?? { score: 0, comment: "", tags: [] });
  const [remove, setRemove] = useState(false);
  const [error, setError] = useState("");
  const [write, { isLoading }] = useWriteGameReviewMutation();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.score && !remove) return;
    setError("");
    try {
      await write({ slug, review: remove ? undefined : draft }).unwrap();
      onClose();
    } catch (failure) {
      setError(t(getApiError(failure, "Could not save your review.")));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-[#1c2028] p-4 sm:p-5">
      <fieldset disabled={isLoading} className="space-y-4">
        {remove ? (
          <p>{t("Remove your rating and review?")}</p>
        ) : (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("Your rating")}</legend>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((score) => (
                  <label
                    key={score}
                    className="flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-2 text-sm has-checked:border-amber-300/50 has-checked:bg-amber-300/10"
                  >
                    <input type="radio" name="score" value={score} checked={draft.score === score} onChange={() => setDraft({ ...draft, score })} className="accent-amber-300" />
                    {score}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("Pick up to three tags")}</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(tags).map(([key, { label }]) => {
                  const selected = draft.tags.includes(key);
                  return (
                    <label key={key} className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-2 text-xs has-checked:bg-sky-300/15">
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!selected && draft.tags.length >= 3}
                        onChange={() => setDraft({ ...draft, tags: selected ? draft.tags.filter((tag) => tag !== key) : [...draft.tags, key] })}
                        className="accent-sky-300"
                      />
                      {t(label)}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div>
              <label htmlFor={commentId} className="block text-sm font-medium">
                {t("Review (optional)")}
              </label>
              <textarea
                id={commentId}
                className="mt-2 block w-full rounded-lg border border-white/15 bg-black/20 p-3 text-sm"
                rows={4}
                maxLength={1200}
                value={draft.comment}
                onChange={(event) => setDraft({ ...draft, comment: event.target.value })}
              />
            </div>
          </>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-lg bg-epic-blue px-4 py-2 text-sm font-semibold text-black disabled:opacity-50" disabled={isLoading || (!remove && !draft.score)}>
          {t(remove ? "Remove review" : "Save review")}
        </button>
        <button type="button" className={button} onClick={remove ? () => setRemove(false) : onClose} disabled={isLoading}>
          {t("Cancel")}
        </button>
        {initial && !remove && (
          <button type="button" className={button + " text-red-200"} onClick={() => setRemove(true)} disabled={isLoading}>
            {t("Remove review")}
          </button>
        )}
      </div>
    </form>
  );
}

export default function GameReviews({ slug }: { slug: string }) {
  const { t, language } = useLanguage();
  const location = useLocation();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const { currentData: data, isError, isFetching, refetch } = useGetGameReviewsQuery({ slug, page });
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" });

  return (
    <section id="player-reviews" className="scroll-mt-44 space-y-5" aria-labelledby="player-reviews-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="player-reviews-title" className="text-xl font-semibold sm:text-2xl">
          {t("Player ratings and reviews")}
        </h2>
        {data?.canReview && !editing && (
          <button type="button" className={button} onClick={() => setEditing(true)}>
            {t(data.mine ? "Edit your rating" : "Write a review")}
          </button>
        )}
        {!authenticated && (
          <Link to="/login" state={{ from: location }} className="text-sm text-epic-blue hover:underline">
            {t("Sign in to review")}
          </Link>
        )}
      </div>
      {isError ? (
        <div role="alert" className="space-y-3 rounded-xl bg-white/5 p-5">
          <p>{t("Unable to load reviews.")}</p>
          <button type="button" className={button} onClick={() => void refetch()}>
            {t("Try again")}
          </button>
        </div>
      ) : !data ? (
        <p role="status" className="text-sm text-white/65">
          {t("Loading...")}
        </p>
      ) : (
        <>
          {data.average !== null ? (
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3">
              <div className="space-y-1 rounded-xl border border-amber-300/15 bg-amber-300/5 p-4">
                <dt className="text-xs text-white/65">{t("Average rating")}</dt>
                <dd className="text-2xl font-bold">
                  {number.format(data.average)} <span className="text-sm text-white/60">/ 5</span>
                </dd>
                <RatingStars score={data.average} />
              </div>
              <div className="space-y-1 rounded-xl border border-white/10 bg-[#20242c] p-4">
                <dt className="text-xs text-white/65">{t("Recommend")}</dt>
                <dd className="text-2xl font-bold">{number.format(data.recommendedPercent ?? 0)}%</dd>
                <p className="text-xs text-white/60">{t("Rated 4 or 5 stars")}</p>
              </div>
              <div className="space-y-1 rounded-xl border border-white/10 bg-[#20242c] p-4">
                <dt className="text-xs text-white/65">{t("Ratings")}</dt>
                <dd className="text-2xl font-bold">{number.format(data.ratingCount)}</dd>
              </div>
            </dl>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#20242c] p-4 text-sm text-white/65">
              <MessageSquare size={19} />
              {t("No player ratings yet")}
            </div>
          )}

          {data.tags.length > 0 && (
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(135px,1fr))] gap-3">
              {data.tags.map(({ key, votes }) => {
                const tag = tags[key as keyof typeof tags];
                if (!tag) return null;
                const Icon = tag.icon;
                return (
                  <li key={key} className="flex items-start gap-3 rounded-xl bg-white/5 p-3">
                    <Icon size={22} className={`shrink-0 ${tag.color}`} />
                    <div>
                      <p className="text-sm font-medium">{t(tag.label)}</p>
                      <p className="mt-1 text-xs text-white/60">{t("{count} votes", { count: number.format(votes) })}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {editing && (
            <ReviewForm
              initial={data.mine}
              slug={slug}
              onClose={() => {
                setEditing(false);
                setPage(1);
              }}
            />
          )}
          {!!data.reviews.items.length && (
            <ul className="grid gap-3 lg:grid-cols-2">
              {data.reviews.items.map((review) => (
                <li key={review.id} className="min-w-0 rounded-xl border border-white/10 bg-[#20242c] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="break-words text-sm">{review.author}</strong>
                    <span className="text-xs text-white/60">{date.format(new Date(review.updatedAt))}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-white/70">
                    <RatingStars score={review.score} />
                    {review.score}/5
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-white/80">{review.comment}</p>
                </li>
              ))}
            </ul>
          )}
          {!data.reviews.items.length && page > 1 && (
            <button type="button" className={button} onClick={() => setPage(1)}>
              {t("Back to first page")}
            </button>
          )}
          {isFetching && (
            <span className="sr-only" role="status">
              {t("Loading...")}
            </span>
          )}
          <Pagination page={page} totalPages={data.reviews.totalPages} onChange={setPage} />
        </>
      )}
    </section>
  );
}
