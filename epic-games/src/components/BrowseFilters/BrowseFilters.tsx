import { Search, X } from "lucide-react";
import FilterGroup from "./FilterGroup";
import type { BrowseFilterState } from "../../types/browse";
import { useGetCategoriesQuery, useGetFeaturesQuery, useGetPlatformsQuery } from "../../features/games/gamesApi";
import { useLanguage } from "../../i18n/language";

type FilterKey = "price" | "genres" | "features" | "platforms" | "availability";

interface BrowseFiltersProps {
  filters: BrowseFilterState;
  hideGenres?: boolean;
  onToggle: (key: FilterKey, value: string) => void;
  onSearch: (value: string) => void;
  onReset: () => void;
}

const priceOptions = [
  { label: "Free", value: "free" },
  { label: "Under $10", value: "under-10" },
  { label: "Under $20", value: "under-20" },
  { label: "Under $30", value: "under-30" },
  { label: "Discounted", value: "discounted" }
];

const availabilityOptions = [
  { label: "Available Now", value: "released" },
  { label: "Coming Soon", value: "upcoming" },
  { label: "Pre-Purchase", value: "prepurchase" },
];

function BrowseFilters({ filters, hideGenres = false, onToggle, onSearch, onReset }: BrowseFiltersProps) {
  const { t } = useLanguage();
  const { data: categories = [] } = useGetCategoriesQuery(undefined, { skip: hideGenres });
  const { data: features = [] } = useGetFeaturesQuery();
  const { data: platforms = [] } = useGetPlatformsQuery();
  const genreOptions = categories.map((item) => ({ label: item.name, value: item.slug }));
  const featureOptions = features.map((item) => ({ label: item.name, value: item.slug }));
  const platformOptions = platforms.map((item) => ({ label: item.name, value: item.slug }));

  const filterCount = filters.price.length + filters.genres.length + filters.features.length + filters.platforms.length + filters.availability.length;

  return (
    <aside className="w-full">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {t("Filters")}
          {filterCount > 0 && ` (${filterCount})`}
        </h2>
        <button type="button" onClick={onReset} className="text-xs font-medium text-white/50 hover:text-white">
          {t("RESET")}
        </button>
      </div>
      <div className="mb-3 flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-[#202024] px-3 focus-within:border-epic-blue">
        <Search size={17} className="shrink-0 text-white/50" />
        <input type="text" placeholder={t("Keywords")} aria-label={t("Filter by keyword")} value={filters.search} onChange={(event) => onSearch(event.target.value)} className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-white/40" />
        {filters.search && (
          <button type="button" aria-label={t("Clear keyword")} onClick={() => onSearch("")}>
            <X size={16} />
          </button>
        )}
      </div>
      <FilterGroup title={t("Price")} options={priceOptions} selected={filters.price} onChange={(value) => onToggle("price", value)} defaultOpen={filters.price.length > 0} />
      {!hideGenres && <FilterGroup title={t("Genre")} options={genreOptions} selected={filters.genres} onChange={(value) => onToggle("genres", value)} defaultOpen={filters.genres.length > 0} />}
      <FilterGroup title={t("Features")} options={featureOptions} selected={filters.features} onChange={(value) => onToggle("features", value)} />
      <FilterGroup title={t("Release Status")} options={availabilityOptions} selected={filters.availability} onChange={(value) => onToggle("availability", value)} />
      <FilterGroup title={t("Platform")} options={platformOptions} selected={filters.platforms} onChange={(value) => onToggle("platforms", value)} />
    </aside>
  );
}

export default BrowseFilters;
