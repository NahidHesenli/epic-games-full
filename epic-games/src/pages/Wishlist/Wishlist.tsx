import { useState } from "react";
import { Heart } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import Pagination from "../../components/Pagination/Pagination";
import ShoppingGameCard from "../../components/ShoppingGameCard/ShoppingGameCard";
import { wishlistToFeatured } from "../../features/games/gamesApi";
import { useGetWishlistQuery } from "../../services/backendApi";
import { useLanguage } from "../../i18n/language";

function Wishlist() {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const { currentData: data, isLoading, isFetching, isError, refetch } = useGetWishlistQuery({ page, pageSize: 12 });
  const lastPage = Math.max(1, data?.totalPages ?? 1);
  if (data && page > lastPage) setPage(lastPage);
  if (isLoading || (isFetching && !data) || (data && page > lastPage))
    return (
      <div className="grid gap-5 pb-16">
        <div className="h-12 w-64 animate-pulse rounded bg-white/10" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-52 animate-pulse rounded-xl bg-white/5" />
        ))}
      </div>
    );
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load your wishlist.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  const items = data?.items ?? [];
  return (
    <div className="pb-16">
      <h1 className="mb-10 text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">{t("My Wishlist")}</h1>
      {items.length === 0 ? (
        <EmptyState icon={Heart} title={t("Your wishlist is empty")} description={t("Add games you love to keep track of your favorites.")} />
      ) : (
        <>
          <div className="mb-6 text-right text-xs text-white/50">{data?.totalCount ?? 0}{" " + t("Games")}</div>
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <ShoppingGameCard key={item.gameId} game={wishlistToFeatured(item)} mode="wishlist" />
            ))}
          </div>
          <Pagination page={data?.page ?? page} totalPages={lastPage} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export default Wishlist;
