import MediaImage from "../MediaImage/MediaImage";
import { useEffect, useState } from "react";
import { Bookmark, ChevronLeft, ChevronRight, Gift } from "lucide-react";
import { Link } from "react-router-dom";
import { useGetFeaturedGamesQuery } from "../../features/games/gamesApi";
import useWishlistAction from "../../hooks/useWishlistAction";
import { formatPrice } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

const SLIDE_DURATION = 7000;
const PROGRESS_INTERVAL = 50;

function HeroSlider() {
  const { t } = useLanguage();
  const { data: games = [], isLoading, isError, refetch } = useGetFeaturedGamesQuery();

  const [slide, setSlide] = useState({ index: 0, elapsedMs: 0 });
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);
  const activeIndex = slide.index < games.length ? slide.index : 0;
  const progress = (slide.elapsedMs / SLIDE_DURATION) * 100;
  const selectedGame = games[activeIndex];
  const { wished: isWishlisted, toggle: toggleWishlist, isLoading: wishlistBusy } = useWishlistAction(selectedGame?.id ?? 0, selectedGame ? `/game/${selectedGame.slug}` : "/");

  useEffect(() => {
    if (hasKeyboardFocus || games.length < 2) return;

    const interval = window.setInterval(() => {
      setSlide((previous) => {
        const elapsedMs = previous.elapsedMs + PROGRESS_INTERVAL;
        if (elapsedMs < SLIDE_DURATION) {
          return { ...previous, elapsedMs };
        }

        const index = previous.index < games.length ? previous.index : 0;
        return { index: (index + 1) % games.length, elapsedMs: 0 };
      });
    }, PROGRESS_INTERVAL);

    return () => window.clearInterval(interval);
  }, [hasKeyboardFocus, games.length]);

  const selectGame = (index: number) => {
    setSlide({ index, elapsedMs: 0 });
  };

  if (isLoading) {
    return (
      <div className="flex gap-5 animate-pulse">
        <div className="min-h-[280px] flex-1 rounded-2xl bg-white/5 sm:aspect-video lg:min-h-0" />
        <div className="hidden w-1/5 flex-col gap-3 lg:flex">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex-1 rounded-xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl bg-white/5 p-10 text-center">
        <p>{t("Unable to load featured games.")}</p>
        <button onClick={() => refetch()} className="mt-4 rounded-lg bg-epic-blue px-5 py-2 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  }

  const game = selectedGame;

  if (!game) return null;

  const gamePath = `/game/${game.slug}`;
  const primaryLabel = game.releaseStatus === "upcoming" ? "Learn More"
    : game.releaseStatus === "pre-purchase" ? "Pre-Purchase"
      : game.price === 0 ? "Play Now"
        : game.discount ? "Save Now" : "Buy Now";
  const wishlistLabel = t(isWishlisted ? "Remove from wishlist" : "Add to wishlist");
  const heroAction = "pointer-events-auto grid size-11 shrink-0 place-items-center rounded-lg border border-white/25 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:size-12";

  return (
    <section className="flex flex-col gap-4 lg:flex-row">
      <div
        className="relative flex min-h-[280px] flex-1 items-end overflow-hidden rounded-2xl bg-[#202024] sm:aspect-[2/1] md:aspect-auto md:min-h-[400px] lg:aspect-video lg:min-h-0"
        onFocusCapture={(event) => setHasKeyboardFocus(event.target.matches(":focus-visible"))}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHasKeyboardFocus(false);
          }
        }}>
        <div className="absolute inset-0" aria-hidden="true">
          {games.map((item, index) => (
            <MediaImage
              key={item.id}
              src={item.banner}
              alt=""
              className={`absolute inset-0 h-full
                                w-full object-cover
                                transition-opacity duration-700
                                ${activeIndex === index ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
        <div className="absolute inset-0 hidden bg-gradient-to-r from-black/85 via-black/25 to-transparent md:block" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent md:from-black/70 md:via-transparent" />
        <Link to={gamePath} aria-label={game.title} className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" />
        <div key={game.id} className="pointer-events-none relative z-10 flex w-full animate-slide-content flex-col items-start gap-2 px-4 pt-16 pb-4 md:absolute md:bottom-0 md:left-0 md:max-w-[450px] md:gap-4 md:p-6 xl:p-10">
          <h2 className="text-xl font-black uppercase leading-tight md:text-3xl xl:text-5xl">{game.title}</h2>
          <span className="text-xs font-semibold tracking-wide">{t(game.status)}</span>
          <p className="line-clamp-2 text-sm leading-relaxed text-white/90 md:line-clamp-none xl:text-base">{game.description}</p>
          {game.discount && game.originalPrice !== undefined && game.originalPrice > game.price ? (
            <div className="flex flex-wrap items-center gap-3 text-base font-medium">
              <span className="rounded bg-epic-blue px-2 py-1 text-sm font-semibold text-black">-{game.discount}%</span>
              <span className="text-white/65 line-through">{formatPrice(game.originalPrice, t)}</span>
              <span>{formatPrice(game.price, t)}</span>
            </div>
          ) : (
            <span className="text-base font-medium">{game.price === 0 ? t("Free") : t("Starting at {price}", { price: formatPrice(game.price, t) })}</span>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Link to={gamePath} className="pointer-events-auto flex min-h-11 items-center rounded-lg bg-white px-4 text-sm font-semibold text-black transition-colors hover:bg-[#dedede] md:min-h-12 md:px-7">
              {t(primaryLabel)}
            </Link>
            {game.releaseStatus === "released" && game.price > 0 && (
              <Link to={`${gamePath}?gift=base`} aria-label={t("Gift")} title={t("Gift")} className={heroAction}>
                <Gift size={19} aria-hidden="true" />
              </Link>
            )}
            <button type="button" aria-label={wishlistLabel} title={wishlistLabel} aria-pressed={isWishlisted} disabled={wishlistBusy} onClick={toggleWishlist} className={`${heroAction} aria-pressed:border-white/60 aria-pressed:bg-white/25 disabled:opacity-50`}>
              <Bookmark size={19} fill={isWishlisted ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="absolute right-4 top-4 z-20 flex gap-2 lg:hidden">
          <button aria-label={t("Previous game")} onClick={() => selectGame((activeIndex - 1 + games.length) % games.length)} className="rounded-full bg-black/50 p-2">
            <ChevronLeft size={20} />
          </button>
          <button aria-label={t("Next game")} onClick={() => selectGame((activeIndex + 1) % games.length)} className="rounded-full bg-black/50 p-2">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="hidden w-[19%] min-w-[170px] flex-col gap-2 lg:flex">
        {games.map((item, index) => {
          const isActive = activeIndex === index;

          return (
            <button
              type="button"
              key={item.id}
              aria-pressed={isActive}
              onClick={() => selectGame(index)}
              className={`relative flex flex-1
                                items-center gap-3 overflow-hidden
                                rounded-xl p-3 text-left
                                transition-colors duration-200
                                ${isActive ? "bg-[#242428]" : "hover:bg-[#202024]"}`}>
              {isActive && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-white/10"
                  style={{
                    width: `${progress}%`
                  }}
                />
              )}
              <MediaImage src={item.cover} alt="" className="relative z-10 w-[48px] shrink-0 rounded-md xl:w-[58px]" />
              <span className="relative z-10 text-xs font-medium leading-relaxed xl:text-sm">{item.title}</span>
            </button>
          );
        })}
      </div>
      <div className="flex justify-center gap-2 lg:hidden">
        {games.map((item, index) => (
          <button key={item.id} aria-label={t("Show {title}", { title: item.title })} onClick={() => selectGame(index)} className={`h-2 rounded-full transition-all duration-300 ${activeIndex === index ? "w-6 bg-white" : "w-2 bg-white/30"}`} />
        ))}
      </div>
    </section>
  );
}

export default HeroSlider;
