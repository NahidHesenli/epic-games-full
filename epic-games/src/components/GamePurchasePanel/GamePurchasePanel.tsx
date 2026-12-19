import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Gift, Monitor, PlusCircle } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import type { FeaturedGame } from "../../types/game";
import type { GameDetailsInfo } from "../../types/gameDetails";
import { formatPrice } from "../../utils/formatPrice";
import { useAppSelector } from "../../app/hooks";
import { useAddBaseGameToCartMutation, useGetCartQuery, useOwnsGameQuery } from "../../services/backendApi";
import useWishlistAction from "../../hooks/useWishlistAction";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

function GamePurchasePanel({ game, details }: { game: FeaturedGame; details?: GameDetailsInfo }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [logoFailed, setLogoFailed] = useState(false);
  const [error, setError] = useState("");
  const { data: cart } = useGetCartQuery(undefined, { skip: !authenticated });
  const { data: ownership } = useOwnsGameQuery(game.id, { skip: !authenticated });
  const [addCart, cartState] = useAddBaseGameToCartMutation();
  const inCart = cart?.items.some((item) => item.gameId === game.id && item.type === "base-game") ?? false;
  const isOwned = ownership?.owned ?? false;
  const upcoming = game.releaseStatus === "upcoming";
  const requireLogin = () => {
    navigate("/login", { state: { from: { pathname: `/game/${game.slug}` } } });
  };
  const addToCart = async (goToCart: boolean) => {
    if (!authenticated) return requireLogin();
    if (isOwned) return navigate("/library");
    if (inCart) return navigate("/cart");
    setError("");
    try {
      await addCart(game.id).unwrap();
      if (goToCart) navigate("/cart");
    } catch (reason) {
      setError(getApiError(reason, "Unable to add this game to the cart."));
    }
  };
  const { wished: inWishlist, toggle: toggleWishlist, isLoading: wishlistBusy } = useWishlistAction(game.id, `/game/${game.slug}`);
  const metadata = [
    { label: "Developer", value: details?.developer },
    { label: "Publisher", value: details?.publisher },
    { label: "Release Date", value: details?.releaseDate }
  ];
  const secondary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/40 px-4 py-3 text-sm font-semibold hover:bg-white/10";
  return (
    <aside className="flex flex-col gap-4">
      <div className="flex min-h-[130px] items-center justify-center py-5">
        {details?.keyArt ? (
          <MediaImage src={details.keyArt} alt={`${game.title} artwork`} className="aspect-video w-full rounded-lg object-cover" />
        ) : details?.logo && !logoFailed ? (
          <MediaImage src={details.logo} alt={game.title} onError={() => setLogoFailed(true)} className="max-h-[150px] max-w-full object-contain" />
        ) : (
          <h2 className="text-center text-3xl font-black uppercase">{game.title}</h2>
        )}
      </div>
      <span className="w-fit rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase">{t(game.type ?? "Base Game")}</span>
      <div className="flex flex-wrap items-center gap-3 py-2">
        {!!game.discount && <span className="rounded-md bg-epic-blue px-2.5 py-1.5 text-xs font-bold text-black">-{game.discount}%</span>}
        {game.originalPrice !== undefined && game.originalPrice > game.price && <span className="text-sm text-white/40 line-through">{formatPrice(game.originalPrice)}</span>}
        <span className="text-xl">{upcoming ? t("Coming Soon") : formatPrice(game.price)}</span>
      </div>
      <button disabled={upcoming || cartState.isLoading} onClick={() => void addToCart(true)} className="min-h-[52px] rounded-lg bg-epic-blue px-4 text-sm font-bold text-black disabled:opacity-40">
        {isOwned ? t("IN LIBRARY") : upcoming ? t("COMING SOON") : inCart ? t("VIEW IN CART") : game.price === 0 ? t("GET") : t("BUY NOW")}
      </button>
      {!upcoming && !isOwned && (
        <button disabled={cartState.isLoading} onClick={() => void addToCart(false)} className={secondary}>
          {inCart ? t("VIEW IN CART") : t("ADD TO CART")}
        </button>
      )}
      {!isOwned && (
        <button aria-pressed={inWishlist} disabled={wishlistBusy} onClick={toggleWishlist} className={secondary}>
          {inWishlist ? <Check size={18} /> : <PlusCircle size={18} />}
          {inWishlist ? t("IN WISHLIST") : t("ADD TO WISHLIST")}
        </button>
      )}
      {game.releaseStatus === "released" && game.price > 0 && (
        <Link to={`/gifts/send?gameId=${game.id}`} className={secondary}>
          <Gift size={18} /> {t("Buy as a gift")}
        </Link>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="mt-3">
        {metadata.map((item) => (
          <div key={t(item.label)} className="flex justify-between border-b border-white/10 py-4 text-sm">
            <span className="text-white/50">{t(item.label)}</span>
            <span>{item.value ?? "—"}</span>
          </div>
        ))}
        <div className="flex justify-between border-b border-white/10 py-4 text-sm">
          <span className="text-white/50">{t("Platform")}</span>
          <span className="flex items-center gap-2">
            <Monitor size={18} />
            {game.platforms?.join(", ") || "PC"}
          </span>
        </div>
      </div>
    </aside>
  );
}

export default GamePurchasePanel;
