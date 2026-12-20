import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { CreditCard, Lock } from "lucide-react";
import MediaImage from "../../components/MediaImage/MediaImage";
import { useCheckoutMutation, useGetCartQuery } from "../../services/backendApi";
import { backendMediaUrl } from "../../utils/backendMedia";
import { formatMoney, formatPrice } from "../../utils/formatPrice";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

const cardInputClass = "w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2.5 text-sm text-white outline-none focus:border-epic-blue";

function Checkout() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { data: cart, isLoading, isError, refetch } = useGetCartQuery();
  const [checkout] = useCheckoutMutation();
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const [confirmedOrder, setConfirmedOrder] = useState<string | null>(null);
  const [card, setCard] = useState({ name: "", number: "", expiry: "", code: "" });
  const [error, setError] = useState("");
  const attempt = useRef<{ signature: string; key: string } | null>(null);

  if (isLoading || submitting) {
    return <div role="status" className="py-20 text-center">{submitting ? t("Placing your order…") : t("Loading your cart…")}</div>;
  }
  if (isError) {
    return <div className="py-20 text-center"><p>{t("Unable to load the cart.")}</p><button type="button" onClick={() => void refetch()} className="mt-4 underline">{t("Try again")}</button></div>;
  }
  if (!cart || cart.items.length === 0) return <Navigate to="/cart" replace />;
  const requiresPayment = cart.total > 0;
  const paidOrdersEnabled = import.meta.env.DEV || import.meta.env.VITE_DEMO_CHECKOUT === "true";
  const expiryValid = /^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry);
  const cardComplete = card.name.trim() !== "" && /^\d{13,19}$/.test(card.number.replace(/\s/g, "")) &&
    expiryValid && /^\d{3,4}$/.test(card.code);
  const cartItemIds = cart.items.map((item) => item.id).sort((a, b) => a - b);
  const signature = JSON.stringify([cartItemIds, cart.total]);
  const confirmed = confirmedOrder === signature;
  const canPlaceOrder = confirmed && cart.canCheckout && (!requiresPayment || (paidOrdersEnabled && cardComplete));

  const submit = async () => {
    if (pending.current || !canPlaceOrder) return;
    pending.current = true;
    setSubmitting(true);
    setError("");
    if (attempt.current?.signature !== signature) attempt.current = { signature, key: crypto.randomUUID() };
    try {
      const result = await checkout({
        cartItemIds,
        expectedTotal: cart.total,
        idempotencyKey: attempt.current.key,
        simulatePayment: requiresPayment,
        acceptedTerms: confirmed
      }).unwrap();
      if (!result.succeeded || !result.order) throw new Error(result.message);
      navigate(`/order-success/${result.order.id}`, { replace: true });
    } catch (reason) {
      pending.current = false;
      setSubmitting(false);
      setConfirmedOrder(null);
      setError(getApiError(reason, "Checkout could not be completed."));
    }
  };

  return (
    <div className="pb-20">
      <div className="mb-10 flex items-center gap-3">
        <Lock size={24} />
        <h1 className="text-3xl font-bold sm:text-4xl">{t("Secure Checkout")}</h1>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-xl bg-[#202024] p-6 sm:p-8">
          <h2 className="mb-6 flex items-center gap-3 text-2xl font-semibold">
            <CreditCard size={23} aria-hidden="true" />
            {requiresPayment ? t("Card payment") : t("Free order")}
          </h2>
          {requiresPayment ? (
            <>
              <p className="mb-5 text-sm text-white/65">
                {paidOrdersEnabled ? t("No payment is processed. Enter fictional card details.") : t("Paid orders are unavailable on this site.")}
              </p>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm sm:col-span-2">
                  {t("Name on card")}
                  <input autoComplete="off" value={card.name} maxLength={100} className={cardInputClass}
                    onChange={(event) => setCard({ ...card, name: event.target.value })} />
                </label>
                <label className="grid gap-2 text-sm sm:col-span-2">
                  {t("Card number")}
                  <input autoComplete="off" inputMode="numeric" value={card.number} className={cardInputClass}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "").slice(0, 19);
                      setCard({ ...card, number: digits.match(/.{1,4}/g)?.join(" ") ?? "" });
                    }} />
                </label>
                <label className="grid gap-2 text-sm">
                  {t("Expiry date")}
                  <input autoComplete="off" inputMode="numeric" value={card.expiry} placeholder="MM/YY" className={cardInputClass}
                    aria-invalid={card.expiry.length === 5 && !expiryValid}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
                      setCard({ ...card, expiry: digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits });
                    }} />
                  {card.expiry.length === 5 && !expiryValid && <span className="text-sm text-red-300">{t("Enter a month from 01 to 12.")}</span>}
                </label>
                <label className="grid gap-2 text-sm">
                  {t("Security code")}
                  <input type="password" autoComplete="off" inputMode="numeric" value={card.code} placeholder="CVC" className={cardInputClass}
                    onChange={(event) => setCard({ ...card, code: event.target.value.replace(/\D/g, "").slice(0, 4) })} />
                </label>
              </div>
            </>
          ) : null}
          <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-lg bg-black/20 p-4 text-sm text-white/70">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmedOrder(event.target.checked ? signature : null)} className="mt-1 h-4 w-4 accent-epic-blue" />
            <span>{t("I agree to place this order for the items and total shown in the order summary.")}</span>
          </label>
          {error && (
            <p role="alert" className="mt-5 text-sm text-red-400">
              {t(error)}
            </p>
          )}
        </section>
        <aside className="rounded-xl bg-[#202024] p-6 lg:sticky lg:top-28">
          <h2 className="mb-6 text-xl font-semibold">{t("Order Summary")}</h2>
          <div className="flex max-h-[360px] flex-col gap-4 overflow-y-auto">
            {cart.items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <MediaImage src={backendMediaUrl(item.image)} alt="" className="h-20 w-14 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="mt-2 text-sm text-white/60">{formatPrice(item.price, t)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="my-6 h-px bg-white/15" />
          <div className="flex justify-between text-sm">
            <span className="text-white/60">{t("Subtotal")}</span>
            <span>{formatMoney(cart.subtotal)}</span>
          </div>
          <div className="mt-3 flex justify-between text-sm">
            <span className="text-white/60">{t("Discount")}</span>
            <span>{formatMoney(-cart.discountAmount)}</span>
          </div>
          <div className="mt-5 flex justify-between text-lg font-semibold">
            <span>{t("Total")}</span>
            <span>{formatMoney(cart.total)}</span>
          </div>
          <button type="button" onClick={() => void submit()} disabled={!canPlaceOrder} className="mt-7 min-h-14 w-full rounded-lg bg-epic-blue px-5 text-sm font-bold text-black disabled:opacity-40">
            {t("PLACE ORDER")}
          </button>
        </aside>
      </div>
    </div>
  );
}

export default Checkout;
