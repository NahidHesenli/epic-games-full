export type SortOption = "release-date" | "newest" | "relevance" | "price-asc" | "price-desc" | "name-asc" | "name-desc";
export type ReleaseFilter = "released" | "upcoming" | "prepurchase";

export interface BrowseFilterState {
  search: string;
  price: string[];
  genres: string[];
  features: string[];
  platforms: string[];
  availability: ReleaseFilter[];
  sort: SortOption;
}

export const sortOptions: {
  value: SortOption;
  label: string;
}[] = [
  { value: "release-date", label: "New Releases" },
  { value: "newest", label: "Recently Added" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Alphabetical A-Z" },
  { value: "name-desc", label: "Alphabetical Z-A" }
];
