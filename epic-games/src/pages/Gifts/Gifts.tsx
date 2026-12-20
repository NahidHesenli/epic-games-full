import { useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Gift } from "lucide-react";
import MediaImage from "../../components/MediaImage/MediaImage";
import Pagination from "../../components/Pagination/Pagination";
import { useGetGiftsQuery, useRespondToGiftMutation } from "../../services/backendApi";
import type { GiftStatus, GiftView, StoreGift } from "../../types/backend";
import { backendMediaUrl } from "../../utils/backendMedia";
import { getApiError } from "../../utils/apiError";
import { formatPrice } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

const statuses: Record<GiftStatus, string> = {
  pending: "Awaiting acceptance",
  scheduled: "Scheduled",
  accepted: "Accepted",
  declined: "Declined · refunded",
  expired: "Expired · refunded",
  "already-owned": "Already owned · refunded",
  unavailable: "Unavailable · refunded",
};

const views: { id: GiftView; label: string; empty: string }[] = [
  { id: "all", label: "All", empty: "No gifts yet" },
  { id: "unopened", label: "Unopened", empty: "No unopened gifts" },
  { id: "received", label: "Received", empty: "No received gifts" },
  { id: "sent", label: "Sent", empty: "No sent gifts" },
];

function giftSearch(view: GiftView, page = 1) {
  const query = new URLSearchParams();
  if (view !== "all") query.set("view", view);
  if (page > 1) query.set("page", String(page));
  return query;
}

function GiftCard({ gift }: { gift: StoreGift }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState("");
  const [respond, { isLoading }] = useRespondToGiftMutation();
  const sent = gift.isSent;
  const pending = gift.status === "pending";
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
  const submit = async (accept: boolean) => {
    setFailure("");
    try {
      await respond({ id: gift.id, accept }).unwrap();
    } catch (error) {
      setFailure(t(getApiError(error, "Could not update this gift.")));
    }
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-[#202024] p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <div className="grid aspect-[3/4] w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/5 sm:w-20">
          {gift.image ? <MediaImage src={backendMediaUrl(gift.image)} alt="" className="size-full object-cover" /> : <Gift size={24} className="text-white/45" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${gift.status === "accepted" ? "bg-green-400/15 text-green-300" : "bg-white/10 text-white/80"}`}>
              {t(statuses[gift.status])}
            </span>
            {sent && <span className="text-sm font-medium tabular-nums">{formatPrice(gift.price, t)}</span>}
          </div>
          <h2 className="mt-2 break-words text-lg font-semibold">
            <Link to={`/game/${gift.gameSlug}`} className="hover:underline">
              {gift.productName}
            </Link>
          </h2>
          <p className="mt-1 break-words text-sm text-white/65">{t(sent ? "To {name}" : "From {name}", { name: sent ? gift.recipientName : gift.senderName })}</p>
          <p className="mt-1 text-xs text-white/55">
            {gift.status === "scheduled"
              ? t("Delivers {date}", { date: date.format(new Date(gift.deliverAt)) })
              : pending
                ? t("Expires {date}", { date: date.format(new Date(gift.expiresAt)) })
                : date.format(new Date(gift.resolvedAt ?? gift.deliverAt))}
          </p>
          {sent && <p className="mt-2 text-xs text-white/55">{gift.orderNumber}</p>}
        </div>
      </div>
      {gift.message && (sent || !pending || open) && <p className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-black/20 p-3 text-sm text-white/80">{gift.message}</p>}
      {!sent && pending && (
        <div className="mt-4 flex flex-wrap gap-2">
          {open ? (
            <>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void submit(true)}
                className="rounded-lg bg-epic-blue px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-50"
              >
                {t("Accept gift")}
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void submit(false)}
                className="rounded-lg border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-50"
              >
                {t("Decline gift")}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-epic-blue px-4 py-2.5 text-sm font-semibold text-black">
              {t("Open gift")}
            </button>
          )}
        </div>
      )}
      {!sent && gift.status === "accepted" && (
        <Link to="/library" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-epic-blue">
          {t("My Library")} <ArrowUpRight size={16} />
        </Link>
      )}
      {failure && (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {failure}
        </p>
      )}
    </article>
  );
}

function Gifts() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const view = views.find(({ id }) => id === params.get("view")) ?? views[0];
  const rawPage = Number(params.get("page") ?? 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 2147483647 ? rawPage : 1;
  const { currentData, isFetching, isError, refetch } = useGetGiftsQuery({ view: view.id, page, pageSize: 12 }, { pollingInterval: 60000, refetchOnMountOrArgChange: true });
  const list = currentData?.items ?? [];
  const totalPages = Math.max(1, currentData?.totalPages ?? 1);
  if (currentData && page > totalPages) return <Navigate replace to={{ search: giftSearch(view.id, totalPages).toString() }} />;

  return (
    <div className="space-y-6 pb-16 md:pb-20">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("Gifts")}</h1>
      {view.id === "sent" && state?.giftSent && (
        <p role="status" className="rounded-lg bg-green-400/10 p-3 text-sm text-green-300">
          {t("Gift order placed.")}
        </p>
      )}
      <nav aria-label={t("Gift filters")} className="flex flex-wrap gap-x-2 gap-y-1 border-b border-white/10 pb-3 sm:gap-x-3">
        {views.map((item) => (
          <Link
            key={item.id}
            to={{ search: giftSearch(item.id).toString() }}
            aria-current={view.id === item.id ? "page" : undefined}
            className={`inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors sm:px-4 ${view.id === item.id ? "bg-epic-blue/10 text-epic-blue" : "text-white/65 hover:bg-white/5 hover:text-white"}`}
          >
            {t(item.label)}
          </Link>
        ))}
      </nav>
      {isError ? (
        <div role="alert" className="py-8 text-center">
          <p>{t("Could not load your gifts.")}</p>
          <button type="button" onClick={() => void refetch()} className="mt-3 text-epic-blue underline">
            {t("Try again")}
          </button>
        </div>
      ) : isFetching && !currentData ? (
        <p role="status" className="py-8 text-center text-white/65">
          {t("Loading...")}
        </p>
      ) : (
        <>
          {list.length ? (
            <div className="grid gap-3">
              {list.map((gift) => (
                <GiftCard key={gift.id} gift={gift} />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-white/[0.06] bg-[#18181c] px-5 py-12 text-center md:min-h-[460px]">
              <div aria-hidden="true" className="mb-5 grid size-[88px] place-items-center rounded-3xl border border-sky-300/15 bg-sky-300/[0.08] text-sky-300">
                <Gift size={46} strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-semibold sm:text-2xl">{t(view.empty)}</h2>
              {view.id === "all" && <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/65">{t("Gifts you send and receive will appear here.")}</p>}
              <Link to="/browse" className="mt-5 rounded-lg bg-epic-blue px-5 py-2.5 text-sm font-semibold text-black hover:bg-[#72d4ff]">
                {t("Browse Games")}
              </Link>
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={(next) => setParams(giftSearch(view.id, next))} />
        </>
      )}
    </div>
  );
}

export default Gifts;
