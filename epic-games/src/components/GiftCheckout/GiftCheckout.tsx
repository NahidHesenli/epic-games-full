import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Gift, Search, Wallet, X } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import { useFindGiftRecipientMutation, useGetGiftQuoteQuery, useSendGiftMutation } from "../../services/backendApi";
import type { GiftProduct, GiftRecipient } from "../../types/backend";
import { backendMediaUrl } from "../../utils/backendMedia";
import { formatMoney, formatPrice } from "../../utils/formatPrice";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

const inputClass = "mt-2 w-full rounded-lg border border-white/20 bg-[#15171b] px-3 py-3 text-sm text-white outline-none focus:border-epic-blue [color-scheme:dark]";
const secondary = "rounded-lg border border-white/20 px-4 py-2.5 text-sm font-medium hover:bg-white/10 disabled:opacity-50";
const primary = "rounded-lg bg-epic-blue px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#72d4ff] disabled:opacity-50";

const messages = ["Enjoy your new game!", "Happy birthday!", "Thanks for playing with me!"];
const validId = (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647;

export default function GiftCheckout({ gameId, offerId, modal = false, onCancel }: GiftProduct & { modal?: boolean; onCancel: () => void }) {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const validProduct = validId(gameId) && (offerId === undefined || validId(offerId));
  const { currentData: quote, isFetching, isError, refetch } = useGetGiftQuoteQuery({ gameId, offerId }, { skip: !validProduct, refetchOnMountOrArgChange: true });
  const [findRecipient, { isLoading: finding }] = useFindGiftRecipientMutation();
  const [send, { isLoading: sending }] = useSendGiftMutation();
  const [recipient, setRecipient] = useState("");
  const [messageChoice, setMessageChoice] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const [scheduled, setScheduled] = useState(false);
  const [delivery, setDelivery] = useState("");
  const [review, setReview] = useState<{ recipient: GiftRecipient; message?: string; deliverAt?: string } | null>(null);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const attempt = useRef<{ payload: string; id: string } | null>(null);
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  const close = () => {
    if (!pending.current) onCancel();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current || isFetching || !quote) return;
    setError("");

    if (!review) {
      const deliveryTime = scheduled ? new Date(delivery) : null;
      const now = Date.now();
      if (deliveryTime && !(deliveryTime.getTime() > now && deliveryTime.getTime() <= now + 90 * 86400000)) {
        setError(t("Choose a delivery time within the next 90 days."));
        return;
      }
      pending.current = true;
      try {
        const matchedRecipient = await findRecipient(recipient.trim()).unwrap();
        const message = (messageChoice === "custom" ? customMessage : t(messageChoice)).trim();
        setReview({ recipient: matchedRecipient, message: message || undefined, deliverAt: deliveryTime?.toISOString() });
      } catch (failure) {
        setError(t(getApiError(failure, "Could not find this gift recipient.")));
      } finally {
        pending.current = false;
      }
      return;
    }

    const body = {
      gameId,
      offerId,
      recipientId: review.recipient.id,
      message: review.message,
      deliverAt: review.deliverAt,
      expectedPrice: quote.price,
      acceptedTerms: true,
    };
    const payload = JSON.stringify(body);
    if (attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
    pending.current = true;
    try {
      await send({ ...body, requestId: attempt.current.id }).unwrap();
      navigate("/gifts?view=sent", { replace: true, state: { giftSent: true } });
    } catch (failure) {
      setError(t(getApiError(failure, "Could not send this gift.")));
      if (typeof failure === "object" && failure !== null && "status" in failure && failure.status === 409) void refetch();
    } finally {
      pending.current = false;
    }
  };

  const content = (
    <>
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
        <h1 id={titleId} className="flex items-center gap-2.5 text-xl font-bold sm:text-2xl">
          <Gift size={21} className="text-epic-blue" /> {t(review ? "Gift checkout" : "Send a gift")}
        </h1>
        {modal && (
          <button
            type="button"
            aria-label={t("Close gift window")}
            disabled={finding || sending}
            onClick={close}
            className="grid size-10 place-items-center rounded-full bg-white/5 hover:bg-white/10 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        )}
      </div>
      {isFetching && !quote ? (
        <p role="status" className="p-6">
          {t("Loading...")}
        </p>
      ) : !validProduct || isError || !quote ? (
        <div className="space-y-4 p-6">
          <p role="alert">{t("This product is unavailable for gifting.")}</p>
          <button type="button" className={secondary} onClick={close}>
            {t("Cancel")}
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="grid items-start gap-5 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)]">
            <fieldset disabled={finding || sending} className="min-w-0 space-y-4">
              {review ? (
                <>
                  <section className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <h2 className="font-semibold">{t("Gift details")}</h2>
                    <dl className="grid gap-3 text-sm">
                      <div>
                        <dt className="text-white/55">{t("Recipient")}</dt>
                        <dd className="mt-1 break-words font-medium">{review.recipient.displayName}</dd>
                      </div>
                      <div>
                        <dt className="text-white/55">{t("Delivery")}</dt>
                        <dd className="mt-1">{review.deliverAt ? date.format(new Date(review.deliverAt)) : t("Send now")}</dd>
                      </div>
                      {review.message && (
                        <div>
                          <dt className="text-white/55">{t("Gift message")}</dt>
                          <dd className="mt-1 whitespace-pre-wrap break-words">{review.message}</dd>
                        </div>
                      )}
                    </dl>
                  </section>
                  <section className="flex items-start gap-3 rounded-xl border border-white/10 p-4">
                    <Wallet size={19} className="mt-0.5 shrink-0 text-epic-blue" />
                    <div>
                      <h2 className="text-sm font-semibold">{t("Store checkout")}</h2>
                      <p className="mt-1 text-sm text-white/65">{t("Your gift order is recorded in your store account.")}</p>
                    </div>
                  </section>
                </>
              ) : (
                <>
                  <label className="block text-sm font-medium">
                    {t("Recipient")}
                    <span className="relative block">
                      <Search size={17} aria-hidden="true" className="pointer-events-none absolute top-[21px] left-3 text-white/55" />
                      <input
                        className={inputClass + " pl-10"}
                        required
                        maxLength={254}
                        value={recipient}
                        onChange={(event) => setRecipient(event.target.value)}
                        placeholder={t("Display name or email")}
                      />
                    </span>
                  </label>
                  <div>
                    <label htmlFor={`${titleId}-message`} className="block text-sm font-medium">
                      {t("Gift message (optional)")}
                    </label>
                    <select id={`${titleId}-message`} className={inputClass} value={messageChoice} onChange={(event) => setMessageChoice(event.target.value)}>
                      <option value="">{t("No message")}</option>
                      {messages.map((message) => (
                        <option key={message} value={message}>
                          {t(message)}
                        </option>
                      ))}
                      <option value="custom">{t("Write a message")}</option>
                    </select>
                  </div>
                  {messageChoice === "custom" && (
                    <textarea
                      aria-label={t("Gift message")}
                      className={inputClass}
                      rows={3}
                      maxLength={240}
                      value={customMessage}
                      onChange={(event) => setCustomMessage(event.target.value)}
                    />
                  )}
                  <div>
                    <label htmlFor={`${titleId}-delivery`} className="block text-sm font-medium">
                      {t("Delivery")}
                    </label>
                    <select
                      id={`${titleId}-delivery`}
                      className={inputClass}
                      value={scheduled ? "scheduled" : "now"}
                      onChange={(event) => setScheduled(event.target.value === "scheduled")}
                    >
                      <option value="now">{t("Send now")}</option>
                      <option value="scheduled">{t("Schedule delivery")}</option>
                    </select>
                  </div>
                  {scheduled && (
                    <label className="block text-sm font-medium">
                      {t("Delivery date and time")}
                      <input className={inputClass} type="datetime-local" required value={delivery} onChange={(event) => setDelivery(event.target.value)} />
                    </label>
                  )}
                </>
              )}
              {error && (
                <p role="alert" className="text-sm text-red-300">
                  {error}
                </p>
              )}
            </fieldset>
            <aside className="overflow-hidden rounded-xl border border-white/10 bg-[#15171b]">
              {review && <h2 className="px-4 py-3 text-sm font-semibold">{t("Order Summary")}</h2>}
              {(quote.artwork || quote.image) && <MediaImage src={backendMediaUrl(quote.artwork || quote.image)} alt="" className="aspect-video w-full object-cover" />}
              <div className="space-y-2 p-4">
                <p className="break-words font-semibold">{quote.title}</p>
                {!review && (
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {quote.discountPercent > 0 && <span className="rounded-md bg-epic-blue/15 px-2 py-0.5 text-epic-blue">-{quote.discountPercent}%</span>}
                    {quote.originalPrice > quote.price && <span className="text-white/55 line-through">{formatPrice(quote.originalPrice, t)}</span>}
                    <span>{formatPrice(quote.price, t)}</span>
                  </p>
                )}
                {quote.discountEndsAt && <p className="text-xs text-white/60">{t("Sale ends {date}", { date: date.format(new Date(quote.discountEndsAt)) })}</p>}
                {quote.ageRating && (
                  <p className="text-xs text-white/65">
                    {t("Age rating")} · {quote.ageRating}
                  </p>
                )}
                {review && (
                  <dl className="mt-3 space-y-2 border-t border-white/10 pt-3 text-sm">
                    {quote.originalPrice > quote.price && (
                      <>
                        <div className="flex items-center justify-between gap-3 text-white/65">
                          <dt>{t("Subtotal")}</dt>
                          <dd>{formatMoney(quote.originalPrice)}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-white/65">
                          <dt>{t("Discount")}</dt>
                          <dd>{formatMoney(quote.price - quote.originalPrice)}</dd>
                        </div>
                      </>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-white/65">{t("Order value")}</dt>
                      <dd>{formatPrice(quote.price, t)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 font-semibold">
                      <dt>{t("Card charge")}</dt>
                      <dd>{formatMoney(0)}</dd>
                    </div>
                  </dl>
                )}
              </div>
            </aside>
          </div>
          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#20232a] px-5 py-4 sm:px-7">
            {review ? (
              <button
                type="button"
                disabled={sending}
                className={secondary}
                onClick={() => {
                  setReview(null);
                  setError("");
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <ArrowLeft size={15} /> {t("Back")}
                </span>
              </button>
            ) : (
              <button type="button" disabled={finding} className={secondary} onClick={close}>
                {t("Cancel")}
              </button>
            )}
            <button type="submit" disabled={isFetching || finding || sending || (!review && !recipient.trim())} className={primary}>
              {t(review ? (sending ? "Sending gift..." : "Place order") : finding ? "Finding recipient..." : "Go to checkout")}
            </button>
          </div>
        </form>
      )}
    </>
  );

  if (!modal) return <div className="mx-auto mb-16 max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#20232a]">{content}</div>;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[880px] overflow-y-auto rounded-2xl border border-white/15 bg-[#20232a] text-white shadow-2xl backdrop:bg-black/75"
    >
      {content}
    </dialog>
  );
}
