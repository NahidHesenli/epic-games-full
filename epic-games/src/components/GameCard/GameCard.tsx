import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, ImageOff } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import type { FeaturedGame } from "../../types/game";
import { formatPrice } from "../../utils/formatPrice";
import useWishlistAction from "../../hooks/useWishlistAction";
import { useLanguage } from "../../i18n/language";

function GameCard({ game }: { game: FeaturedGame }) {
  const { t } = useLanguage();
  const [imageError, setImageError] = useState(false);
  const [wideCover, setWideCover] = useState(false);
  const { wished, toggle, isLoading } = useWishlistAction(game.id, `/game/${game.slug}`);
  const wishlistLabel = t(wished ? "Remove from wishlist" : "Add to wishlist");

  return (
    <article className="group relative min-w-0">
      <Link to={`/game/${game.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#252529]">
          {imageError ? (
            <div className="flex h-full items-center justify-center">
              <ImageOff size={36} className="text-white/20" />
            </div>
          ) : (
            <>
              {wideCover && <MediaImage src={game.cover} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl" />}
              <MediaImage src={game.cover} alt={game.title} loading="lazy" onError={() => setImageError(true)}
                onLoad={({ currentTarget }) => setWideCover(currentTarget.naturalWidth >= currentTarget.naturalHeight)}
                className={`relative h-full w-full transition-transform duration-500 group-hover:scale-105 ${wideCover ? "object-contain" : "object-cover"}`} />
            </>
          )}
          <div className="absolute inset-0 bg-white/0 transition-colors group-hover:bg-white/10" />
        </div>
        <div className="flex flex-col gap-2 pt-3">
          <span className="text-xs font-medium text-white/50">{t(game.type ?? "Base Game")}</span>
          <h3 className="text-base font-semibold leading-snug">{game.title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {!!game.discount && <span className="rounded-md bg-epic-blue px-2 py-1 text-xs font-semibold text-black">-{game.discount}%</span>}
            {game.originalPrice !== undefined && game.originalPrice > game.price && <span className="text-sm text-white/45 line-through">{formatPrice(game.originalPrice, t)}</span>}
            <span className="text-sm font-medium">{game.releaseStatus === "upcoming" ? t("Coming Soon") : game.releaseStatus === "pre-purchase" ? `${t("Pre-Purchase")} · ${formatPrice(game.price, t)}` : formatPrice(game.price, t)}</span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        aria-label={wishlistLabel}
        title={wishlistLabel}
        aria-pressed={wished}
        disabled={isLoading}
        onClick={toggle}
        className={`absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-lg border border-white/25 bg-black/70 transition-colors hover:bg-black/90 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-3 sm:top-3 ${wished ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"}`}>
        <Bookmark size={19} fill={wished ? "currentColor" : "none"} aria-hidden="true" />
      </button>
    </article>
  );
}

export default GameCard;
