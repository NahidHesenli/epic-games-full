import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, ChevronDown, Flag, Gift, Monitor, Share2, ShoppingCart } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import type { FeaturedGame } from "../../types/game";
import type { GameDetailsInfo } from "../../types/gameDetails";
import { formatPrice } from "../../utils/formatPrice";
import { useAppSelector } from "../../app/hooks";
import { useAddBaseGameToCartMutation, useGetCartQuery, useOwnsGameQuery } from "../../services/backendApi";
import useWishlistAction from "../../hooks/useWishlistAction";
import { getApiError } from "../../utils/apiError";
import { useLanguage } from "../../i18n/language";

function GamePurchasePanel({ game, details, discountEndsAt, hasOffers }: { game: FeaturedGame; details?: GameDetailsInfo; discountEndsAt: string | null; hasOffers: boolean }) {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [logoFailed, setLogoFailed] = useState(false);
  const [error, setError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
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
    { label: "Release Date", value: details?.releaseDate },
  ];
  const secondary = "flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-50";
  const cartLabel = t(inCart ? "VIEW IN CART" : "ADD TO CART");
  const share = async () => {
    const url = new URL(`/game/${game.slug}`, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: game.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus(t("Link copied"));
      }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) setShareStatus(t("Unable to copy"));
    }
  };
  return (
    <aside className="flex flex-col gap-3">
      <div className="flex min-h-[130px] items-center justify-center py-5">
        {details?.logo && !logoFailed ? (
          <MediaImage src={details.logo} alt={game.title} onError={() => setLogoFailed(true)} className="max-h-[150px] max-w-full object-contain" />
        ) : details?.keyArt ? (
          <MediaImage src={details.keyArt} alt={`${game.title} artwork`} className="aspect-video w-full rounded-lg object-cover" />
        ) : (
          <h2 className="text-center text-3xl font-black uppercase">{game.title}</h2>
        )}
      </div>
      {details?.ageRating && (
        <div className="flex items-center gap-3 rounded-xl border border-white/15 p-3">
          <span className="rounded-md bg-white/10 px-2.5 py-1.5 text-sm font-bold">{details.ageRating}</span>
          <span className="text-sm text-white/65">{t("Age rating")}</span>
        </div>
      )}
      <span className="mt-1 w-fit rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">{t(game.type ?? "Base Game")}</span>
      <div className="flex flex-wrap items-center gap-3 py-2">
        {!!game.discount && <span className="rounded-md bg-epic-blue px-2.5 py-1.5 text-xs font-bold text-black">-{game.discount}%</span>}
        {game.originalPrice !== undefined && game.originalPrice > game.price && <span className="text-sm text-white/40 line-through">{formatPrice(game.originalPrice, t)}</span>}
        <span className="text-xl font-semibold">{upcoming ? t("Coming Soon") : formatPrice(game.price, t)}</span>
      </div>
      {!upcoming && discountEndsAt && (
        <p className="text-xs text-white/60">
          {t("Sale ends {date}", { date: new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(discountEndsAt)) })}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={upcoming || cartState.isLoading}
          onClick={() => void addToCart(true)}
          className="min-h-11 flex-1 rounded-lg bg-epic-blue px-4 text-sm font-semibold text-black hover:bg-[#72d4ff] disabled:opacity-40"
        >
          {isOwned ? t("IN LIBRARY") : upcoming ? t("Coming Soon") : inCart ? cartLabel : game.price === 0 ? t("GET") : t("Buy Now")}
        </button>
        {!upcoming && !isOwned && (
          <button
            type="button"
            aria-label={cartLabel}
            title={cartLabel}
            disabled={cartState.isLoading}
            onClick={() => void addToCart(false)}
            className={secondary + " w-11 shrink-0"}
          >
            <ShoppingCart size={19} />
          </button>
        )}
      </div>
      {game.releaseStatus === "released" && game.price > 0 && (
        <Link to={{ search: "?gift=base" }} preventScrollReset className={secondary}>
          <Gift size={17} /> {t("Gift")}
        </Link>
      )}
      {!isOwned && (
        <button type="button" aria-pressed={inWishlist} disabled={wishlistBusy} onClick={toggleWishlist} className={`${secondary} aria-pressed:bg-white/[0.14] aria-pressed:hover:bg-white/[0.18]`}>
          <Bookmark size={17} fill={inWishlist ? "currentColor" : "none"} />
          {inWishlist ? t("In Wishlist") : t("Wishlist")}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="mt-3">
        {metadata.map((item) => (
          <div key={item.label} className="flex justify-between gap-4 border-b border-white/10 py-3 text-sm">
            <span className="text-white/50">{t(item.label)}</span>
            <span>{item.value ?? "—"}</span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-b border-white/10 py-3 text-sm">
          <span className="text-white/50">{t("Platform")}</span>
          <span className="flex items-center gap-2">
            <Monitor size={18} />
            {game.platforms?.join(", ") || "PC"}
          </span>
        </div>
      </div>
      {hasOffers && (
        <a href="#editions" className="inline-flex w-fit items-center gap-1 py-1 text-sm font-medium text-epic-blue hover:underline">
          {t("See all editions and add-ons")} <ChevronDown size={16} />
        </a>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={secondary} onClick={() => void share()}>
          <Share2 size={16} /> {t("Share")}
        </button>
        <Link to={`/support?q=${encodeURIComponent(t("Report a game"))}#topics`} className={secondary}>
          <Flag size={16} /> {t("Report")}
        </Link>
      </div>
      {shareStatus && (
        <p role="status" className="text-xs text-white/65">
          {shareStatus}
        </p>
      )}
    </aside>
  );
}

export default GamePurchasePanel;
