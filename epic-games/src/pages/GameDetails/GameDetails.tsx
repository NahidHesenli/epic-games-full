import { useId, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, PackageOpen, Trophy } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import GameGallery from "../../components/GameGallery/GameGallery";
import GamePurchasePanel from "../../components/GamePurchasePanel/GamePurchasePanel";
import GameOfferCard from "../../components/GameOfferCard/GameOfferCard";
import SystemRequirements from "../../components/SystemRequirements/SystemRequirements";
import GiftCheckout from "../../components/GiftCheckout/GiftCheckout";
import GamePageHeading from "../../components/GamePageHeading/GamePageHeading";
import AchievementBadge from "../../components/AchievementBadge/AchievementBadge";
import GameReviews, { RatingStars } from "../../components/GameReviews/GameReviews";
import { useAppSelector } from "../../app/hooks";
import { useGetGameAchievementsQuery } from "../../features/achievements/achievementsApi";
import { useGetGameReviewsQuery } from "../../features/reviews/reviewsApi";
import { toFeaturedGame, useGetGameBySlugQuery, useGetGameOffersQuery } from "../../features/games/gamesApi";
import type { GameDetailsInfo, SystemSpecs } from "../../types/gameDetails";
import { backendMediaUrl } from "../../utils/backendMedia";
import { useLanguage } from "../../i18n/language";

const emptySpecs: SystemSpecs = { os: "—", processor: "—", memory: "—", graphics: "—", storage: "—" };

function OverviewDescription({ text }: { text: string }) {
  const { t } = useLanguage();
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const collapsible = text.length > 500;
  return (
    <div className="max-w-[900px]">
      <p id={id} className={`whitespace-pre-line text-base leading-8 text-white/75 ${collapsible && !expanded ? "line-clamp-5" : ""}`}>
        {text}
      </p>
      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls={id}
          className="mt-2 min-h-10 text-sm font-medium text-sky-300 hover:underline"
        >
          {t(expanded ? "Show less" : "Show more")}
        </button>
      )}
    </div>
  );
}

function GameDetails() {
  const { t, language } = useLanguage();
  const { slug = "" } = useParams<{ slug: string }>();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const gift = params.get("gift");
  const detailsQuery = useGetGameBySlugQuery(slug, { skip: !slug });
  const details = detailsQuery.currentData;
  const skipStoreQueries = !details || !!details.officialPageUrl;
  const offersQuery = useGetGameOffersQuery(slug, { skip: skipStoreQueries });
  const { currentData: achievements } = useGetGameAchievementsQuery(slug, { skip: skipStoreQueries });
  const { currentData: ratings } = useGetGameReviewsQuery({ slug, page: 1 }, { skip: skipStoreQueries });
  const game = details ? toFeaturedGame(details.game) : null;
  const mappedDetails = useMemo<GameDetailsInfo | undefined>(() => {
    if (!details) return undefined;
    return {
      slug: details.game.slug,
      developer: details.developer,
      publisher: details.publisher,
      releaseDate: details.releaseDate ?? "To be announced",
      ageRating: details.ageRating ?? undefined,
      logo: backendMediaUrl(details.logo),
      keyArt: backendMediaUrl(details.game.banner),
      about: details.about,
      media: [...(details.media ?? [])]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((item) => ({
          id: item.id,
          type: item.type.toLowerCase() === "video" ? "video" : "image",
          src: backendMediaUrl(item.src),
          thumbnail: backendMediaUrl(item.thumbnail ?? item.src),
        })),
      requirements: details.requirements?.length
        ? {
            minimum: requirement(details.requirements.find((item) => item.type.toLowerCase() === "minimum")),
            recommended: requirement(details.requirements.find((item) => item.type.toLowerCase() === "recommended")),
          }
        : undefined,
    };
  }, [details]);

  if (detailsQuery.isFetching && !details)
    return (
      <div className="grid animate-pulse gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="aspect-video rounded-xl bg-white/5" />
        <div className="h-[560px] rounded-xl bg-white/5" />
      </div>
    );
  if (detailsQuery.error && "status" in detailsQuery.error && detailsQuery.error.status === 404) {
    return <Navigate to="/404" replace />;
  }

  if (detailsQuery.isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load this game.")}</p>
        <button onClick={() => detailsQuery.refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  if (!game || !details || !mappedDetails) return <EmptyState icon={PackageOpen} title={t("Game not found")} actionLabel={t("Browse Games")} actionLink="/browse" />;

  if (details.officialPageUrl) {
    return (
      <article className="max-w-5xl space-y-6 pb-20">
        <h1 className="text-3xl font-bold md:text-5xl">{game.title}</h1>
        <GameGallery key={game.slug} media={mappedDetails.media} title={game.title} />
        <OverviewDescription key={game.id} text={details.about || game.description} />
        <a href={details.officialPageUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white/10 px-4 py-2 font-medium hover:bg-white/15">
          {t("Official game site")} <ArrowRight size={16} aria-hidden="true" />
        </a>
      </article>
    );
  }

  const editions = (offersQuery.data ?? []).filter((item) => item.type === "edition");
  const dlcs = (offersQuery.data ?? []).filter((item) => item.type === "dlc");
  const preview = achievements?.achievements.filter((item) => item.title !== null).slice(0, 5) ?? [];
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });

  return (
    <div className="pb-20">
      <GamePageHeading title={game.title} slug={game.slug}>
        {ratings?.average != null && (
          <a href="#player-reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-white/75 hover:text-white">
            <RatingStars score={ratings.average} />
            <span>
              {number.format(ratings.average)}/5 · {t("{count} ratings", { count: number.format(ratings.ratingCount) })}
            </span>
          </a>
        )}
      </GamePageHeading>
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-10 xl:gap-x-14">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <GameGallery key={game.slug} media={mappedDetails.media} title={game.title} />
        </div>
        <div className="lg:sticky lg:top-40 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <GamePurchasePanel game={game} details={mappedDetails} discountEndsAt={details.game.discountEndsAt} hasOffers={editions.length + dlcs.length > 0} />
        </div>
        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-2">
          <OverviewDescription key={game.id} text={mappedDetails.about || game.description} />
          <div className="grid gap-4 sm:grid-cols-2">
            {!!game.genres?.length && (
              <div className="border-l border-white/15 pl-3">
                <h2 className="mb-2 text-sm text-white/60">{t("Genres")}</h2>
                <div className="flex flex-wrap gap-2">
                  {game.genres.map((item) => (
                    <Link key={item} to={`/browse?genre=${encodeURIComponent(item.toLowerCase())}`} className="rounded-md bg-white/10 px-3 py-1 text-xs hover:bg-white/15">
                      {item}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {((game.features?.length ?? 0) > 0 || preview.length > 0) && (
              <div className="border-l border-white/15 pl-3">
                <h2 className="mb-2 text-sm text-white/60">{t("Features")}</h2>
                <div className="flex flex-wrap gap-2">
                  {preview.length > 0 && (
                    <Link to={`/game/${game.slug}/achievements`} className="rounded-md bg-sky-300/10 px-3 py-1 text-xs text-sky-200">
                      {t("Achievements")}
                    </Link>
                  )}
                  {game.features
                    ?.filter((item) => !preview.length || item.toLowerCase() !== "achievements")
                    .map((item) => (
                      <span key={item} className="rounded-md bg-white/10 px-3 py-1 text-xs">
                        {item}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>
          {preview.length > 0 && achievements && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold sm:text-2xl">{t("Available Achievements")}</h2>
              <ul className="grid grid-cols-2 gap-3 min-[430px]:grid-cols-3 xl:grid-cols-5">
                {preview.map((item) => (
                  <li key={item.id} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                    <AchievementBadge tier={item.tier} metric={item.metric} artwork />
                    <p className="mt-2 line-clamp-2 text-sm font-semibold">{t(item.title!)}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-white/65">
                      <Trophy size={14} /> {number.format(item.xp)} XP
                    </p>
                  </li>
                ))}
              </ul>
              <Link to={`/game/${game.slug}/achievements`} className="inline-flex items-center gap-2 text-sm font-medium text-sky-300 hover:underline">
                {t("See all {count} achievements", { count: number.format(achievements.total) })} <ArrowRight size={17} />
              </Link>
            </section>
          )}
          <GameReviews key={game.id} slug={game.slug} />
          {(editions.length > 0 || dlcs.length > 0) && (
            <section id="editions" className="scroll-mt-44">
              <h2 className="mb-6 text-2xl font-semibold">{t("Editions & Add-Ons")}</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {[...editions, ...dlcs].map((offer) => (
                  <GameOfferCard key={offer.id} offer={offer} gamePath={`/game/${game.slug}`} giftable={game.releaseStatus === "released"} />
                ))}
              </div>
            </section>
          )}
          {mappedDetails.requirements && <SystemRequirements minimum={mappedDetails.requirements.minimum} recommended={mappedDetails.requirements.recommended} />}
        </div>
      </div>
      {gift &&
        (authenticated ? (
          <GiftCheckout
            key={`${game.id}:${gift}`}
            gameId={game.id}
            offerId={gift === "base" ? undefined : Number(gift)}
            modal
            onCancel={() =>
              setParams(
                (previous) => {
                  const next = new URLSearchParams(previous);
                  next.delete("gift");
                  return next;
                },
                { replace: true, preventScrollReset: true },
              )
            }
          />
        ) : (
          <Navigate to="/login" state={{ from: location }} replace />
        ))}
    </div>
  );
}

function requirement(item: { os: string; processor: string; memory: string; graphics: string; storage: string; directX: string | null } | undefined): SystemSpecs {
  return item ? { os: item.os, processor: item.processor, memory: item.memory, graphics: item.graphics, storage: item.storage, directX: item.directX ?? undefined } : emptySpecs;
}

export default GameDetails;
