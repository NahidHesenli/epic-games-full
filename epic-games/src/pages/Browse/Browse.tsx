import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, SearchX, SlidersHorizontal, X } from "lucide-react";
import BrowseFilters from "../../components/BrowseFilters/BrowseFilters";
import GameCard from "../../components/GameCard/GameCard";
import Pagination from "../../components/Pagination/Pagination";
import PopularGenres from "../../components/ExploreCategories/PopularGenres";
import { toFeaturedGame, useGetCategoriesQuery, useGetGamesQuery } from "../../features/games/gamesApi";
import type { BrowseFilterState } from "../../types/browse";
import { sortOptions } from "../../types/browse";
import { useLanguage } from "../../i18n/language";

const PAGE_SIZE = 30;
const resultGrid = "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 xl:grid-cols-4 xl:gap-x-4";
type FilterKey = "price" | "genres" | "features" | "platforms" | "availability";
const paramKeys: Record<FilterKey, string> = { price: "price", genres: "genre", features: "feature", platforms: "platform", availability: "availability" };

function selectedValues(params: URLSearchParams, key: string) {
  return [...new Set(params.getAll(key).filter(Boolean))];
}

function Browse() {
  const { t } = useLanguage();
  const { genre: genreSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const categories = useGetCategoriesQuery(undefined, { skip: !genreSlug });
  const genre = categories.currentData?.find((category) => category.slug === genreSlug);

  useEffect(() => {
    if (genreSlug) window.scrollTo(0, 0);
  }, [genreSlug]);

  const requestedPage = Math.max(1, Number(searchParams.get("page")) || 1);
  const sort = sortOptions.find(({ value }) => value === searchParams.get("sort"))?.value ?? "release-date";
  const availability = selectedValues(searchParams, "availability");
  const filters: BrowseFilterState = {
    search: searchParams.get("q") ?? "",
    price: selectedValues(searchParams, "price"),
    genres: genreSlug ? [] : selectedValues(searchParams, "genre"),
    features: selectedValues(searchParams, "feature"),
    platforms: selectedValues(searchParams, "platform"),
    availability: (["released", "upcoming", "prepurchase"] as const).filter((value) => availability.includes(value)),
    sort
  };
  const queryArgs = {
    search: filters.search || undefined,
    category: genre?.slug ?? filters.genres,
    platform: filters.platforms,
    feature: filters.features,
    price: filters.price,
    sort,
    releaseStatus: filters.availability,
    page: requestedPage,
    pageSize: PAGE_SIZE
  };
  const { currentData: data, isFetching, isError, refetch } = useGetGamesQuery(queryArgs, { skip: !!genreSlug && !genre });
  const isLoading = isFetching && !data;
  const visibleGames = (data?.items ?? []).map(toFeaturedGame);
  const updateParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next, { replace });
  };
  const toggleFilter = (key: FilterKey, value: string) => {
    const param = paramKeys[key];
    const next = new URLSearchParams(searchParams);
    if (next.getAll(param).includes(value)) next.delete(param, value);
    else next.append(param, value);
    next.delete("page");
    setSearchParams(next);
  };
  const resetFilters = () => setSearchParams({});
  const changePage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(page));
    setSearchParams(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const activeFilters = (Object.keys(paramKeys) as FilterKey[]).flatMap((key) => filters[key].map((value) => ({ key, value })));
  const filterPanel = <BrowseFilters filters={filters} hideGenres={!!genre} onToggle={toggleFilter} onSearch={(value) => updateParam("q", value, true)} onReset={resetFilters} />;

  if (genreSlug && !genre) {
    if (categories.isFetching) {
      return <p role="status" className="py-16 text-center text-white/70">{t("Loading...")}</p>;
    }

    return (
      <div className="rounded-xl bg-white/5 p-10 text-center">
        {categories.isError ? (
          <button onClick={() => categories.refetch()} className="text-epic-blue hover:underline">
            {t("Unable to load categories. Try Again")}
          </button>
        ) : (
          <>
            <h1 className="mb-4 text-xl font-semibold">{t("Genre not found")}</h1>
            <Link to="/browse" className="text-epic-blue hover:underline">{t("Browse Games")}</Link>
          </>
        )}
      </div>
    );
  }

  const genreName = genre ? t(genre.name) : undefined;

  return (
    <div className="pb-16">
      {genreName ? (
        <header className="mb-8 pt-2 lg:mb-10 lg:pt-6">
          <Link to="/browse" className="mb-4 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white">
            <ArrowLeft size={16} aria-hidden="true" />{t("Browse Games")}
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">{t("{genre} Games", { genre: genreName })}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/70 sm:text-lg">{t("Explore {genre} games, including new releases and upcoming titles.", { genre: genreName })}</p>
        </header>
      ) : <PopularGenres />}
      <button type="button" aria-expanded={mobileFilters} onClick={() => setMobileFilters((value) => !value)} className="mb-6 flex items-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-sm lg:hidden">
        <SlidersHorizontal size={18} />{" " + t("Filters") + " "}{activeFilters.length > 0 && `(${activeFilters.length})`}
      </button>
      {mobileFilters && (
        <div className="mb-6 rounded-xl bg-[#18181c] p-5 lg:hidden">
          {filterPanel}
          <button onClick={() => setMobileFilters(false)} className="mt-4 w-full rounded-lg bg-epic-blue py-3 text-sm font-semibold text-black">
            {t("Show") + " "}{data?.totalCount ?? 0}{" " + t("Results")}
          </button>
        </div>
      )}
      <div className="flex items-start gap-4 xl:gap-5">
        <div ref={resultsRef} className="min-w-0 flex-1 scroll-mt-28">
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-sm text-white/55">{t("Show")}</span>
              <div className="relative">
                <select aria-label={t("Sort games")} value={sort} onChange={(event) => updateParam("sort", event.target.value)} className="cursor-pointer appearance-none bg-transparent py-2 pr-8 text-sm font-medium outline-none">
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value} className="bg-[#202024]">
                      {t(option.label)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2" />
              </div>
            </div>
            {(activeFilters.length > 0 || filters.search) && (
              <div className="flex flex-wrap items-center gap-2">
                {filters.search && (
                  <button onClick={() => updateParam("q", "")} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs">
                    &quot;{filters.search}&quot;
                    <X size={14} />
                  </button>
                )}
                {activeFilters.map((filter) => (
                  <button key={`${filter.key}-${filter.value}`} onClick={() => toggleFilter(filter.key, filter.value)} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs capitalize">
                    {filter.key === "availability" ? t(filter.value === "released" ? "Available Now" : filter.value === "upcoming" ? "Coming Soon" : "Pre-Purchase") : filter.value.replaceAll("-", " ")}
                    <X size={14} />
                  </button>
                ))}
                <button onClick={resetFilters} className="px-2 text-xs text-white/50">
                  {t("Clear All")}
                </button>
              </div>
            )}
            {!isLoading && !isError && <span className="ml-auto text-xs text-white/45">{data?.totalCount ?? 0}{" " + t("Results")}</span>}
          </div>
          {isLoading ? (
            <div className={resultGrid}>
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-[3/4] rounded-xl bg-white/5" />
                  <div className="mt-4 h-4 rounded bg-white/10" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl bg-white/5 p-10 text-center">
              <p>{t("Unable to load games.")}</p>
              <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-5 py-3 text-sm text-black">
                {t("Try Again")}
              </button>
            </div>
          ) : visibleGames.length === 0 ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center gap-5 text-center">
              <SearchX size={56} className="text-white/30" />
              <h2 className="text-xl font-semibold">{t("No games found")}</h2>
              <button onClick={resetFilters} className="rounded-lg bg-white px-6 py-3 text-sm text-black">
                {t("Clear Filters")}
              </button>
            </div>
          ) : (
            <>
              <div className={resultGrid}>
                {visibleGames.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
              <Pagination page={data?.page ?? 1} totalPages={Math.max(1, data?.totalPages ?? 1)} onChange={changePage} />
            </>
          )}
        </div>
        <div className="hidden w-52 shrink-0 rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-4 lg:block xl:w-60">{filterPanel}</div>
      </div>
    </div>
  );
}

export default Browse;
