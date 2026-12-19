import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight, PackageOpen } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import GameGallery from "../../components/GameGallery/GameGallery";
import GamePurchasePanel from "../../components/GamePurchasePanel/GamePurchasePanel";
import GameOfferCard from "../../components/GameOfferCard/GameOfferCard";
import SystemRequirements from "../../components/SystemRequirements/SystemRequirements";
import { toFeaturedGame, useGetGameBySlugQuery, useGetGameOffersQuery } from "../../features/games/gamesApi";
import type { GameDetailsInfo, SystemSpecs } from "../../types/gameDetails";
import { backendMediaUrl } from "../../utils/backendMedia";
import { useLanguage } from "../../i18n/language";

const emptySpecs: SystemSpecs = { os: "—", processor: "—", memory: "—", graphics: "—", storage: "—" };

function GameDetails() {
  const { t } = useLanguage();
  const { slug = "" } = useParams<{ slug: string }>();
  const detailsQuery = useGetGameBySlugQuery(slug, { skip: !slug });
  const offersQuery = useGetGameOffersQuery(slug, { skip: !slug });
  const details = detailsQuery.data;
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
          thumbnail: backendMediaUrl(item.thumbnail ?? item.src)
        })),
      requirements: details.requirements?.length
        ? {
            minimum: requirement(details.requirements.find((item) => item.type.toLowerCase() === "minimum")),
            recommended: requirement(details.requirements.find((item) => item.type.toLowerCase() === "recommended"))
          }
        : undefined
    };
  }, [details]);

  if (detailsQuery.isLoading)
    return (
      <div className="grid animate-pulse gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="aspect-video rounded-xl bg-white/5" />
        <div className="h-[560px] rounded-xl bg-white/5" />
      </div>
    );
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

  const editions = (offersQuery.data ?? []).filter((item) => item.type === "edition");
  const dlcs = (offersQuery.data ?? []).filter((item) => item.type === "dlc");

  return (
    <div className="pb-20">
      <nav className="mb-6 flex items-center gap-2 text-xs text-white/45">
        <Link to="/browse" className="hover:text-white">
          {t("Store")}
        </Link>
        <ChevronRight size={13} />
        <span>{game.title}</span>
      </nav>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
        <main className="min-w-0">
          <GameGallery media={mappedDetails.media} title={game.title} />
          <section className="mt-10">
            <h1 className="text-3xl font-bold sm:text-4xl">{game.title}</h1>
            <p className="mt-5 max-w-[850px] text-base leading-8 text-white/70">{mappedDetails.about}</p>
          </section>
          <div className="mt-9 flex flex-wrap gap-2">
            {game.genres?.map((item) => (
              <Link key={item} to={`/browse?genre=${encodeURIComponent(item.toLowerCase())}`} className="rounded-full bg-white/10 px-4 py-2 text-xs">
                {item}
              </Link>
            ))}
            {game.features?.map((item) => (
              <span key={item} className="rounded-full bg-white/5 px-4 py-2 text-xs text-white/60">
                {item}
              </span>
            ))}
          </div>
          {(editions.length > 0 || dlcs.length > 0) && (
            <section className="mt-14">
              <h2 className="mb-6 text-2xl font-semibold">{t("Editions & Add-Ons")}</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {[...editions, ...dlcs].map((offer) => (
                  <GameOfferCard key={offer.id} offer={offer} gamePath={`/game/${game.slug}`} giftable={game.releaseStatus === "released"} />
                ))}
              </div>
            </section>
          )}
          {mappedDetails.requirements && (
            <div className="mt-14">
              <SystemRequirements minimum={mappedDetails.requirements.minimum} recommended={mappedDetails.requirements.recommended} />
            </div>
          )}
        </main>
        <div className="lg:sticky lg:top-24">
          <GamePurchasePanel game={game} details={mappedDetails} />
        </div>
      </div>
    </div>
  );
}

function requirement(item: { os: string; processor: string; memory: string; graphics: string; storage: string; directX: string | null } | undefined): SystemSpecs {
  return item ? { os: item.os, processor: item.processor, memory: item.memory, graphics: item.graphics, storage: item.storage, directX: item.directX ?? undefined } : emptySpecs;
}

export default GameDetails;
