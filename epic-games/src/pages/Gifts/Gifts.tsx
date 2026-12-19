import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Gift, Inbox, Send } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import MediaImage from "../../components/MediaImage/MediaImage";
import Pagination from "../../components/Pagination/Pagination";
import { useGetGiftsQuery, useRespondToGiftMutation } from "../../services/backendApi";
import type { GiftStatus, StoreGift } from "../../types/backend";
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

function GiftCard({ gift, sent }: { gift: StoreGift; sent: boolean }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState("");
  const [respond, { isLoading }] = useRespondToGiftMutation();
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
            {sent && <span className="text-sm font-medium tabular-nums">{formatPrice(gift.price)}</span>}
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
  const sent = params.get("view") === "sent";
  const rawPage = Number(params.get("page") ?? 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 2147483647 ? rawPage : 1;
  const { currentData, isFetching, isError, refetch } = useGetGiftsQuery({ sent, page, pageSize: 12 }, { pollingInterval: 60000, refetchOnMountOrArgChange: true });
  const list = currentData?.items ?? [];
  const totalPages = Math.max(1, currentData?.totalPages ?? 1);
  const select = (view: boolean, next = 1) => {
    const query = new URLSearchParams();
    if (view) query.set("view", "sent");
    if (next > 1) query.set("page", String(next));
    setParams(query);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-5 rounded-2xl border border-white/10 bg-gradient-to-br from-[#172b39] to-[#202024] p-5 sm:p-8">
        <div>
          <Gift size={28} className="mb-3 text-epic-blue" />
          <h1 className="text-3xl font-bold sm:text-4xl">{t("Gifts")}</h1>
          <p className="mt-2 text-sm text-white/70">{t("Send games and manage gifts from your account.")}</p>
        </div>
        <Link to="/browse" className="inline-flex items-center gap-2 rounded-lg bg-epic-blue px-4 py-3 text-sm font-semibold text-black">
          {t("Shop for gifts")} <ArrowUpRight size={16} />
        </Link>
      </div>
      {sent && state?.giftSent && (
        <p role="status" className="rounded-lg bg-green-400/10 p-3 text-sm text-green-300">
          {t("Gift order placed.")}
        </p>
      )}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        {[
          { sent: false, label: "Received", icon: Inbox },
          { sent: true, label: "Sent", icon: Send },
        ].map((view) => (
          <button
            key={view.label}
            type="button"
            aria-pressed={sent === view.sent}
            onClick={() => select(view.sent)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium ${sent === view.sent ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5"}`}
          >
            <view.icon size={17} /> {t(view.label)}
          </button>
        ))}
      </div>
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
                <GiftCard key={gift.id} gift={gift} sent={sent} />
              ))}
            </div>
          ) : (
            <EmptyState icon={Gift} title={t(sent ? "No sent gifts" : "No received gifts")} actionLabel={t("Shop for gifts")} />
          )}
          <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={(next) => select(sent, next)} />
        </>
      )}
    </div>
  );
}

export default Gifts;
