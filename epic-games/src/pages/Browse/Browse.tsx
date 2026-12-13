import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, SearchX, SlidersHorizontal, X } from "lucide-react";
import BrowseFilters from "../../components/BrowseFilters/BrowseFilters";
import GameCard from "../../components/GameCard/GameCard";
import Pagination from "../../components/Pagination/Pagination";
import { toFeaturedGame, useGetGamesQuery } from "../../features/games/gamesApi";
import type { BrowseFilterState, SortOption } from "../../types/browse";
import { sortOptions } from "../../types/browse";
import { useLanguage } from "../../i18n/language";

const PAGE_SIZE = 12;
type FilterKey = "price" | "genres" | "features" | "platforms";
const paramKeys: Record<FilterKey, string> = { price: "price", genres: "genre", features: "feature", platforms: "platform" };

function priceRange(value?: string) {
  if (value === "free") return { minPrice: 0, maxPrice: 0 };
  if (value === "under-10") return { maxPrice: 10 };
  if (value === "under-20") return { maxPrice: 20 };
  if (value === "under-30") return { maxPrice: 30 };
  return {};
}

function Browse() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFilters, setMobileFilters] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const requestedPage = Math.max(1, Number(searchParams.get("page")) || 1);
  const sort = (sortOptions.some((item) => item.value === searchParams.get("sort")) ? searchParams.get("sort") : "newest") as SortOption;
  const backendSort = (["newest", "price-asc", "price-desc", "name-asc", "name-desc"] as const).find((value) => value === sort) ?? "newest";
  const price = searchParams.get("price") ?? undefined;
  const queryArgs = {
    search: searchParams.get("q") || undefined,
    category: searchParams.get("genre") || undefined,
    platform: searchParams.get("platform") || undefined,
    feature: searchParams.get("feature") || undefined,
    sort: backendSort,
    page: requestedPage,
    pageSize: PAGE_SIZE,
    ...(price === "discounted" ? {} : priceRange(price))
  };
  const { data, isLoading, isError, refetch } = useGetGamesQuery(queryArgs);
  const visibleGames = useMemo(() => {
    const games = (data?.items ?? []).map(toFeaturedGame);
    return price === "discounted" ? games.filter((game) => (game.discount ?? 0) > 0) : games;
  }, [data?.items, price]);
  const filters: BrowseFilterState = {
    search: searchParams.get("q") ?? "",
    price: price ? [price] : [],
    genres: searchParams.get("genre") ? [searchParams.get("genre")!] : [],
    features: searchParams.get("feature") ? [searchParams.get("feature")!] : [],
    platforms: searchParams.get("platform") ? [searchParams.get("platform")!] : [],
    sort
  };

  const updateParam = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next, { replace });
  };
  const toggleFilter = (key: FilterKey, value: string) => {
    const param = paramKeys[key];
    updateParam(param, searchParams.get(param) === value ? "" : value);
  };
  const resetFilters = () => setSearchParams({});
  const changePage = (page: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(page));
    setSearchParams(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const activeFilters = (Object.keys(paramKeys) as FilterKey[]).flatMap((key) => filters[key].map((value) => ({ key, value })));
  const filterPanel = <BrowseFilters filters={filters} onToggle={toggleFilter} onSearch={(value) => updateParam("q", value, true)} onReset={resetFilters} />;

  return (
    <div className="pb-16">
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
      <div className="flex items-start gap-8">
        <div ref={resultsRef} className="min-w-0 flex-1 scroll-mt-28">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/50">{t("Sort by:")}</span>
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
            {!isLoading && !isError && <span className="text-xs text-white/45">{data?.totalCount ?? 0}{" " + t("Results")}</span>}
          </div>
          {(activeFilters.length > 0 || filters.search) && (
            <div className="mb-7 flex flex-wrap items-center gap-2">
              {filters.search && (
                <button onClick={() => updateParam("q", "")} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs">
                  &quot;{filters.search}&quot;
                  <X size={14} />
                </button>
              )}
              {activeFilters.map((filter) => (
                <button key={`${filter.key}-${filter.value}`} onClick={() => toggleFilter(filter.key, filter.value)} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs capitalize">
                  {filter.value.replaceAll("-", " ")}
                  <X size={14} />
                </button>
              ))}
              <button onClick={resetFilters} className="px-2 text-xs text-white/50">
                {t("Clear All")}
              </button>
            </div>
          )}
          {isLoading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: PAGE_SIZE }).map((_, index) => (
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
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 2xl:grid-cols-4">
                {visibleGames.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
              <Pagination page={data?.page ?? 1} totalPages={Math.max(1, data?.totalPages ?? 1)} onChange={changePage} />
            </>
          )}
        </div>
        <div className="hidden w-[240px] shrink-0 lg:block xl:w-[260px]">{filterPanel}</div>
      </div>
    </div>
  );
}

export default Browse;
