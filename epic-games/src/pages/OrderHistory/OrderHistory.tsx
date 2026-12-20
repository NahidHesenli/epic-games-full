import { useState } from "react";
import { Link } from "react-router-dom";
import { Receipt } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import Pagination from "../../components/Pagination/Pagination";
import { useGetOrdersQuery } from "../../services/backendApi";
import { formatPrice } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

function OrderHistory() {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useGetOrdersQuery({ page, pageSize: 10 });
  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-white/5" />;
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load orders.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  const orders = data?.items ?? [];
  return (
    <div className="pb-20">
      <h1 className="mb-10 text-3xl font-bold sm:text-4xl">{t("Transactions")}</h1>
      {orders.length === 0 ? (
        <EmptyState icon={Receipt} title={t("No transactions yet")} description={t("Completed purchases will appear here.")} />
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {orders.map((order) => (
              <Link key={order.id} to={order.isGift ? "/gifts?view=sent" : `/order-success/${order.id}`} className="flex flex-wrap items-center justify-between gap-5 rounded-xl bg-[#202024] p-6 hover:bg-[#29292d]">
                <div>
                  <p className="font-semibold">{order.orderNumber}</p>
                  <p className="mt-2 text-xs text-white/45">
                    {new Date(order.createdAt).toLocaleString()} · {order.itemCount} {t("items")}
                  </p>
                </div>
                <div className="text-right">
                  <p>{formatPrice(order.total, t)}</p>
                  <p className="mt-2 text-xs uppercase text-white/45">{t(order.status === "gift-pending" ? "Gift pending" : order.status === "refunded" ? "Refunded" : order.status)}</p>
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={data?.page ?? page} totalPages={Math.max(1, data?.totalPages ?? 1)} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export default OrderHistory;
