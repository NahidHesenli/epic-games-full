import { Link } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import CartSummary from "../../components/CartSummary/CartSummary";
import EmptyState from "../../components/EmptyState/EmptyState";
import ShoppingGameCard from "../../components/ShoppingGameCard/ShoppingGameCard";
import { useGetCartQuery } from "../../services/backendApi";
import { cartItemToGame } from "../../utils/commerceAdapters";
import { useLanguage } from "../../i18n/language";

function Cart() {
  const { t } = useLanguage();
  const { data: cart, isLoading, isError, refetch } = useGetCartQuery();
  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-white/5" />;
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load your cart.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  return (
    <div className="pb-20">
      <h1 className="mb-10 text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">{t("My Cart")}</h1>
      {!cart || cart.items.length === 0 ? (
        <EmptyState icon={ShoppingCart} title={t("Your cart is empty")} description={t("Explore the store and discover your next favorite game.")} />
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-5">
            {cart.items.map((item) => (
              <div key={item.id}>
                <ShoppingGameCard game={cartItemToGame(item)} mode="cart" cartItemId={item.id} />
                {!item.isAvailable && <p className="mt-2 text-sm text-red-400">{item.unavailableReason ?? t("This item is unavailable.")}</p>}
              </div>
            ))}
            <Link to="/browse" className="group mt-3 flex w-fit items-center gap-2 text-sm text-white/55">
              <ArrowLeft size={18} />
              {t("Continue Shopping")}
            </Link>
          </div>
          <div className="lg:sticky lg:top-28">
            <CartSummary cart={cart} />
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
