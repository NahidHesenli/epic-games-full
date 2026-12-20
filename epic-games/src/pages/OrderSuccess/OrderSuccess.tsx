import { Link, Navigate, useParams } from "react-router-dom";
import { CheckCircle2, Receipt } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import { useGetOrderQuery } from "../../services/backendApi";
import { formatPrice } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

function OrderSuccess() {
  const { t } = useLanguage();
  const { orderId = "" } = useParams<{ orderId: string }>();
  const { data: order, isLoading, isError, refetch } = useGetOrderQuery(orderId, { skip: !orderId });
  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-white/5" />;
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load this order.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  if (!order) return <EmptyState icon={Receipt} title={t("Order not found")} actionLabel={t("View Transactions")} actionLink="/orders" />;
  if (order.isGift) return <Navigate to="/gifts?view=sent" replace />;
  return (
    <div className="mx-auto max-w-[850px] pb-20">
      <div className="mb-8 text-center">
        <CheckCircle2 size={62} className="mx-auto text-green-400" />
        <h1 className="mt-5 text-3xl font-bold">{t("Order Complete")}</h1>
        <p className="mt-3 text-white/55">{t("Order") + " "}{order.orderNumber}</p>
      </div>
      <section className="rounded-xl bg-[#202024] p-6 sm:p-8">
        <div className="flex flex-col gap-4">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-5 border-b border-white/10 pb-4">
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="mt-1 text-xs text-white/45">{item.productType}</p>
              </div>
              <span>{formatPrice(item.finalPrice, t)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-between text-xl font-semibold">
          <span>{t("Total")}</span>
          <span>{formatPrice(order.total, t)}</span>
        </div>
      </section>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link to="/library" className="rounded-lg bg-epic-blue px-7 py-3 text-sm font-bold text-black">
          {t("VIEW LIBRARY")}
        </Link>
        <Link to="/orders" className="rounded-lg border border-white/30 px-7 py-3 text-sm">
          {t("TRANSACTIONS")}
        </Link>
      </div>
    </div>
  );
}

export default OrderSuccess;
