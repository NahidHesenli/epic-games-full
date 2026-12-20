import { useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, Monitor } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import type { FeaturedGame } from "../../types/game";
import { formatPrice } from "../../utils/formatPrice";
import { useAddBaseGameToCartMutation, useAddWishlistMutation, useGetCartQuery, useWishlistExistsQuery, useRemoveCartItemMutation, useRemoveWishlistMutation } from "../../services/backendApi";

import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

function ShoppingGameCard({ game, mode, cartItemId }: { game: FeaturedGame; mode: "wishlist" | "cart"; cartItemId?: number }) {
  const { t } = useLanguage();
  const [imageError, setImageError] = useState(false);
  const { data: cart } = useGetCartQuery();
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const { currentData: wishlist } = useWishlistExistsQuery(game.id, { skip: mode !== "cart" });
  const [addCart] = useAddBaseGameToCartMutation();
  const [removeCart] = useRemoveCartItemMutation();
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();
  const inCart = cart?.items.some((item) => item.gameId === game.id && item.type === "base-game") ?? false;
  const run = async (action: () => Promise<unknown>) => {
    setError("");
    setWorking(true);
    try {
      await action();
    } catch (reason) {
      setError(getApiError(reason, "Unable to update this item. Please try again."));
    } finally {
      setWorking(false);
    }
  };
  const remove = () => run(() => mode === "cart" && cartItemId ? removeCart(cartItemId).unwrap() : removeWishlist(game.id).unwrap());
  const moveToWishlist = () => run(async () => {
    if (!wishlist?.exists) await addWishlist(game.id).unwrap();
    if (cartItemId) await removeCart(cartItemId).unwrap();
  });

  return (
    <article className="flex flex-col gap-5 rounded-xl bg-[#202024] p-4 sm:flex-row sm:p-6">
      <Link to={`/game/${game.slug}`} className="group relative flex aspect-[3/4] w-[110px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#303034] sm:w-[128px]">
        {imageError ? <ImageOff size={32} className="text-white/25" /> : <MediaImage src={game.cover} alt={game.title} onError={() => setImageError(true)} className="h-full w-full object-cover transition-transform group-hover:scale-105" />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="rounded-md bg-white/10 px-2.5 py-1.5 text-[10px] font-semibold uppercase">{t(game.type ?? "Base Game")}</span>
          <Monitor size={18} className="text-white/50" />
        </div>
        <Link to={`/game/${game.slug}`} className="w-fit text-xl font-semibold hover:underline">
          {game.title}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {!!game.discount && <span className="rounded-md bg-epic-blue px-2.5 py-1.5 text-xs font-bold text-black">-{game.discount}%</span>}
          {game.originalPrice !== undefined && game.originalPrice > game.price && <span className="text-sm text-white/40 line-through">{formatPrice(game.originalPrice, t)}</span>}
          <span>{game.releaseStatus === "upcoming" ? t("Coming Soon") : formatPrice(game.price, t)}</span>
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-end gap-4 pt-2">
          {mode === "cart" && (
            <button disabled={working} onClick={() => void moveToWishlist()} className="text-sm text-white/55 underline">
              {t("Move to Wishlist")}
            </button>
          )}
          <button disabled={working} onClick={() => void remove()} className="text-sm text-white/55 underline">
            {t("Remove")}
          </button>
          {mode === "wishlist" &&
            game.releaseStatus !== "upcoming" &&
            (inCart ? (
              <Link to="/cart" className="rounded-lg border border-white/40 px-5 py-2.5 text-xs font-semibold">
                {t("VIEW IN CART")}
              </Link>
            ) : (
              <button disabled={working} onClick={() => void run(() => addCart(game.id).unwrap())} className="rounded-lg border border-white/40 px-5 py-2.5 text-xs font-semibold">
                {t("ADD TO CART")}
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}

export default ShoppingGameCard;
