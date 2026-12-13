import { useNavigate } from "react-router-dom";
import type { Cart } from "../../types/backend";
import { formatMoney } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

function CartSummary({ cart }: { cart: Cart }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <aside className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold tracking-tight">{t("Games Summary")}</h2>
      <div className="flex justify-between text-sm">
        <span className="text-white/60">{t("Price")}</span>
        <span>{formatMoney(cart.subtotal)}</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-white/60">{t("Sale Discount")}</span>
        <span>{formatMoney(-cart.discountAmount)}</span>
      </div>
      <div className="h-px bg-white/15" />
      <div className="flex justify-between">
        <span className="font-semibold">{t("Total")}</span>
        <span className="text-xl font-semibold">{formatMoney(cart.total)}</span>
      </div>
      {cart.hasUnavailableItems && <p className="text-sm text-red-400">{t("Remove unavailable items before checkout.")}</p>}
      <button disabled={!cart.canCheckout} onClick={() => navigate("/checkout")} className="mt-2 min-h-[52px] rounded-lg bg-epic-blue px-5 py-3 text-sm font-bold text-black disabled:opacity-40">
        {t("CHECK OUT")}
      </button>
    </aside>
  );
}

export default CartSummary;
