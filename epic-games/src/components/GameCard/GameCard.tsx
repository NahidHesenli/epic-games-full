import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, ImageOff, PlusCircle } from "lucide-react";
import MediaImage from "../MediaImage/MediaImage";
import type { FeaturedGame } from "../../types/game";
import { formatPrice } from "../../utils/formatPrice";
import useWishlistAction from "../../hooks/useWishlistAction";
import { useLanguage } from "../../i18n/language";

function GameCard({ game }: { game: FeaturedGame }) {
  const { t } = useLanguage();
  const [imageError, setImageError] = useState(false);
  const { wished, toggle, isLoading } = useWishlistAction(game.id, `/game/${game.slug}`);

  return (
    <article className="group relative min-w-0">
      <Link to={`/game/${game.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#252529]">
          {imageError ? (
            <div className="flex h-full items-center justify-center">
              <ImageOff size={36} className="text-white/20" />
            </div>
          ) : (
            <MediaImage src={game.cover} alt={game.title} loading="lazy" onError={() => setImageError(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          )}
          <div className="absolute inset-0 bg-white/0 transition-colors group-hover:bg-white/10" />
        </div>
        <div className="flex flex-col gap-2 pt-3">
          <span className="text-xs font-medium text-white/50">{t(game.type ?? "Base Game")}</span>
          <h3 className="text-base font-semibold leading-snug">{game.title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {!!game.discount && <span className="rounded-md bg-epic-blue px-2 py-1 text-xs font-semibold text-black">-{game.discount}%</span>}
            {game.originalPrice !== undefined && game.originalPrice > game.price && <span className="text-sm text-white/45 line-through">{formatPrice(game.originalPrice)}</span>}
            <span className="text-sm font-medium">{game.releaseStatus === "upcoming" ? t("Coming Soon") : game.releaseStatus === "pre-purchase" ? `Pre-Purchase · ${formatPrice(game.price)}` : formatPrice(game.price)}</span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        aria-label={wished ? t("Remove from wishlist") : t("Add to wishlist")}
        aria-pressed={wished}
        disabled={isLoading}
        onClick={toggle}
        className={`absolute right-3 top-3 z-10 rounded-full bg-black/70 p-1.5 transition-all hover:scale-110 ${wished ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"}`}>
        {wished ? <CheckCircle size={22} /> : <PlusCircle size={22} />}
      </button>
    </article>
  );
}

export default GameCard;
