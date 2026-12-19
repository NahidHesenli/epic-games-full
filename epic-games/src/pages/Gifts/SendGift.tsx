import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Gift } from "lucide-react";
import MediaImage from "../../components/MediaImage/MediaImage";
import { useGetGiftQuoteQuery, useSendGiftMutation } from "../../services/backendApi";
import { backendMediaUrl } from "../../utils/backendMedia";
import { formatPrice } from "../../utils/formatPrice";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

const inputClass = "mt-2 w-full rounded-lg border border-white/20 bg-[#16161a] px-3 py-2.5 text-sm text-white [color-scheme:dark]";

function SendGift() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const gameId = Number(params.get("gameId"));
  const offerId = params.has("offerId") ? Number(params.get("offerId")) : undefined;
  const validId = (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647;
  const validProduct = validId(gameId) && (offerId === undefined || validId(offerId));
  const { currentData: quote, isFetching, isError, refetch } = useGetGiftQuoteQuery({ gameId, offerId }, { skip: !validProduct, refetchOnMountOrArgChange: true });
  const [send, { isLoading }] = useSendGiftMutation();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [delivery, setDelivery] = useState("");
  const [confirmedPrice, setConfirmedPrice] = useState<number | null>(null);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const attempt = useRef<{ payload: string; id: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || !quote?.checkoutEnabled || confirmedPrice !== quote.price) return;
    const deliveryTime = delivery ? new Date(delivery) : null;
    if (deliveryTime && !(deliveryTime.getTime() > Date.now() && deliveryTime.getTime() <= Date.now() + 90 * 86400000)) {
      setError(t("Choose a delivery time within the next 90 days."));
      return;
    }
    const body = {
      gameId,
      offerId,
      recipientEmail: email.trim(),
      message: message.trim(),
      deliverAt: deliveryTime?.toISOString(),
      expectedPrice: quote.price,
      acceptedTerms: true,
      simulatePayment: true,
    };
    const payload = JSON.stringify(body);
    if (attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
    pending.current = true;
    setError("");
    try {
      await send({ ...body, requestId: attempt.current.id }).unwrap();
      navigate("/gifts?view=sent", { replace: true, state: { giftSent: true } });
    } catch (failure) {
      setError(t(getApiError(failure, "Could not send this gift.")));
      setConfirmedPrice(null);
      if (typeof failure === "object" && failure !== null && "status" in failure && failure.status === 409) void refetch();
    } finally {
      pending.current = false;
    }
  };

  return (
    <div className="mx-auto max-w-4xl pb-16">
      <Link to="/gifts" className="mb-5 inline-flex items-center gap-2 text-sm text-white/65 hover:text-white">
        <ArrowLeft size={18} /> {t("Gifts")}
      </Link>
      <h1 className="mb-5 flex items-center gap-3 text-3xl font-bold">
        <Gift className="text-epic-blue" /> {t("Gift checkout")}
      </h1>
      {isFetching && !quote ? (
        <p role="status">{t("Loading...")}</p>
      ) : !validProduct || isError || !quote ? (
        <div className="rounded-xl bg-white/5 p-5">
          <p>{t("This product is unavailable for gifting.")}</p>
          <Link to="/browse" className="mt-3 inline-block text-epic-blue">
            {t("Shop for gifts")}
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-[1fr_300px]">
          <form onSubmit={submit} className="space-y-5 rounded-2xl border border-white/10 bg-[#202024] p-5 sm:p-7">
            <label className="block text-sm font-medium">
              {t("Recipient email")}
              <input className={inputClass} required type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
              <span className="mt-2 block font-normal text-white/60">{t("Use the email registered to the recipient’s store account.")}</span>
            </label>
            <label className="block text-sm font-medium">
              {t("Gift message (optional)")}
              <textarea className={inputClass} rows={3} maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t("Schedule delivery (optional)")}
              <input className={inputClass} type="datetime-local" value={delivery} onChange={(e) => setDelivery(e.target.value)} />
              <span className="mt-2 block font-normal text-white/60">{t("Leave blank to send now. Scheduled times use your local time.")}</span>
            </label>
            {quote.checkoutEnabled ? (
              <>
                <label className="flex items-start gap-3 rounded-lg bg-black/20 p-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-epic-blue"
                    checked={confirmedPrice === quote.price}
                    onChange={(e) => setConfirmedPrice(e.target.checked ? quote.price : null)}
                  />
                  <span>{t("Confirm this demo gift order for {price}.", { price: formatPrice(quote.price) })}</span>
                </label>
                <button
                  type="submit"
                  disabled={isFetching || isLoading || confirmedPrice !== quote.price}
                  className="w-full rounded-lg bg-epic-blue px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  {t(isLoading ? "Sending gift..." : "Place gift order")}
                </button>
              </>
            ) : (
              <p className="rounded-lg bg-black/20 p-3 text-sm">{t("Demo gift checkout is unavailable.")}</p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-300">
                {error}
              </p>
            )}
          </form>
          <aside className="rounded-2xl border border-white/10 bg-[#202024] p-5 max-md:row-start-1">
            <div className="flex items-center gap-4">
              {quote.image && <MediaImage src={backendMediaUrl(quote.image)} alt="" className="h-20 w-14 shrink-0 rounded-md object-cover" />}
              <div className="min-w-0">
                <Link to={`/game/${quote.gameSlug}`} className="break-words font-semibold hover:underline">
                  {quote.title}
                </Link>
                <p className="mt-1 text-sm text-white/70">{formatPrice(quote.price)}</p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default SendGift;
