import { useState } from "react";
import { LibraryBig, Search, SearchX, Trophy, X } from "lucide-react";
import { Link } from "react-router-dom";
import EmptyState from "../../components/EmptyState/EmptyState";
import LibraryGameCard from "../../components/LibraryGameCard/LibraryGameCard";
import Pagination from "../../components/Pagination/Pagination";
import { useGetLibraryQuery } from "../../services/backendApi";
import { useGetAchievementProfileQuery } from "../../features/achievements/achievementsApi";
import { backendMediaUrl } from "../../utils/backendMedia";
import type { FeaturedGame } from "../../types/game";
import { useLanguage } from "../../i18n/language";

function Library() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useGetLibraryQuery({ search: search.trim() || undefined, sort, page, pageSize: 20 });
  const { data: achievements } = useGetAchievementProfileQuery(undefined);
  if (isLoading) return <div className="h-96 animate-pulse rounded-xl bg-white/5" />;
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load your library.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  const items = data?.items ?? [];
  const achievementsByGame = new Map(achievements?.games.map((game) => [game.gameId, game]));
  const games: FeaturedGame[] = items.map((item) => ({
    id: item.gameId,
    slug: item.slug,
    title: item.title,
    description: `${item.developer} · ${item.publisher}`,
    status: "In Library",
    price: 0,
    cover: backendMediaUrl(item.cover),
    banner: backendMediaUrl(item.cover),
    type: "Base Game",
    releaseStatus: "released"
  }));
  return (
    <div className="pb-20">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">{t("My Library")}</h1>
        <Link to="/achievements" className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-sm font-medium hover:bg-white/15">
          <Trophy size={17} /> {t("My Achievements")}
        </Link>
      </div>
      {(data?.totalCount ?? 0) === 0 && !search ? (
        <EmptyState icon={LibraryBig} title={t("Your library is empty")} description={t("Purchase or claim games to start building your collection.")} />
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex w-full items-center gap-3 rounded-lg bg-[#202024] px-4 py-3 sm:w-[300px]">
              <Search size={18} className="text-white/50" />
              <input
                value={search}
                aria-label={t("Search library")}
                placeholder={t("Search library")}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="w-full bg-transparent text-sm outline-none"
              />
              {search && (
                <button
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}>
                  <X size={17} />
                </button>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-white/50">{data?.totalCount ?? 0}{" " + t("Games")}</span>
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg bg-[#202024] px-4 py-3 text-sm">
                <option value="recent">{t("Recently Added")}</option>
                <option value="oldest">{t("Oldest")}</option>
                <option value="name-asc">{t("Alphabetical A-Z")}</option>
                <option value="name-desc">{t("Alphabetical Z-A")}</option>
              </select>
            </div>
          </div>
          {games.length ? (
            <>
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {games.map((game) => (
                  <LibraryGameCard key={game.id} game={game} achievements={achievementsByGame.get(game.id)} />
                ))}
              </div>
              <Pagination page={data?.page ?? page} totalPages={Math.max(1, data?.totalPages ?? 1)} onChange={setPage} />
            </>
          ) : (
            <div className="flex min-h-[350px] flex-col items-center justify-center gap-4">
              <SearchX size={50} className="text-white/30" />
              <h2 className="text-xl font-semibold">{t("No games found")}</h2>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Library;
