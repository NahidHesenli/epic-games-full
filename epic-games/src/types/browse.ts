export type SortOption = "newest" | "relevance" | "price-asc" | "price-desc" | "name-asc" | "name-desc" | "discount" | "top-sellers" | "most-played" | "top-upcoming";

export interface BrowseFilterState {
  search: string;
  price: string[];
  genres: string[];
  features: string[];
  platforms: string[];
  sort: SortOption;
}

export const sortOptions: {
  value: SortOption;
  label: string;
}[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Alphabetical A-Z" },
  { value: "name-desc", label: "Alphabetical Z-A" }
];
