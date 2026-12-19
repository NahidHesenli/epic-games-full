import { backendApi } from "../../services/backendApi";
import type { FeaturedGame } from "../../types/game";
import type { ReleaseFilter, SortOption } from "../../types/browse";
import type { FreeGame } from "../../types/freeGame";
import type { BackendGame, BackendGameDetails, CatalogFacet, Category, GameOffer, Homepage, HomepageGame, PagedResult, WishlistItem } from "../../types/backend";
import { backendMediaUrl } from "../../utils/backendMedia";

export interface GamesQuery {
  search?: string;
  category?: string | string[];
  platform?: string | string[];
  feature?: string | string[];
  price?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOption;
  releaseStatus?: ReleaseFilter | ReleaseFilter[];
  page?: number;
  pageSize?: number;
  freePromotionOnly?: boolean;
  discountedOnly?: boolean;
}

export function toFeaturedGame(game: BackendGame | HomepageGame): FeaturedGame {
  const homepage = "coverImage" in game;
  const releaseStatus = game.releaseStatus.toLowerCase() === "prepurchase" ? "pre-purchase" : game.releaseStatus.toLowerCase();
  return {
    id: game.id,
    slug: game.slug,
    title: game.title,
    description: game.description,
    status: releaseStatus === "upcoming" ? "Coming Soon" : "Available Now",
    price: game.price,
    cover: backendMediaUrl(homepage ? game.coverImage : game.cover),
    banner: backendMediaUrl(homepage ? game.bannerImage : game.banner),
    originalPrice: game.originalPrice ?? undefined,
    discount: game.discountPercent || undefined,
    genres: homepage ? [] : game.categories,
    features: homepage ? [] : game.features,
    platforms: homepage ? [] : game.platforms,
    releaseStatus: releaseStatus as FeaturedGame["releaseStatus"]
  };
}

export function wishlistToFeatured(game: WishlistItem): FeaturedGame {
  return {
    id: game.gameId,
    slug: game.slug,
    title: game.title,
    description: game.description,
    status: game.releaseStatus === "upcoming" ? "Coming Soon" : "Available Now",
    price: game.price,
    cover: backendMediaUrl(game.cover),
    banner: backendMediaUrl(game.banner),
    originalPrice: game.originalPrice ?? undefined,
    discount: game.discountPercent || undefined,
    releaseStatus: game.releaseStatus as FeaturedGame["releaseStatus"]
  };
}

export const gamesApi = backendApi.injectEndpoints({
  endpoints: (builder) => ({
    getHomepage: builder.query<Homepage, void>({
      query: () => ({ url: "homepage", cache: "no-store" }),
      providesTags: ["Homepage"]
    }),
    getGames: builder.query<PagedResult<BackendGame>, GamesQuery>({
      query: (params) => {
        const query = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
          if (Array.isArray(value)) {
            for (const item of value) query.append(key, item);
          } else if (value !== undefined) {
            query.set(key, String(value));
          }
        }
        return `games?${query}`;
      },
      providesTags: ["Games"]
    }),
    getGameBySlug: builder.query<BackendGameDetails, string>({
      query: (slug) => `games/slug/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: "Games", id: slug }]
    }),
    getGameOffers: builder.query<GameOffer[], string>({
      query: (slug) => `games/${encodeURIComponent(slug)}/offers`,
      providesTags: (_result, _error, slug) => [{ type: "Offers", id: slug }]
    }),
    getCategories: builder.query<Category[], void>({ query: () => "categories", providesTags: ["Categories"] }),
    getPlatforms: builder.query<CatalogFacet[], void>({ query: () => "platforms", providesTags: ["Platforms"] }),
    getFeatures: builder.query<CatalogFacet[], void>({ query: () => "features", providesTags: ["Features"] })
  })
});

export const { useGetHomepageQuery, useGetGamesQuery, useGetGameBySlugQuery, useGetGameOffersQuery, useGetCategoriesQuery, useGetPlatformsQuery, useGetFeaturesQuery } = gamesApi;

export function useGetFeaturedGamesQuery() {
  const query = useGetHomepageQuery();
  const slides = query.data?.heroSlides ?? [];
  const data = slides
    .filter((slide) => slide.game)
    .map((slide) => ({
      ...toFeaturedGame(slide.game!),
      title: slide.title,
      description: slide.description,
      banner: backendMediaUrl(slide.imageUrl)
    }));
  return { ...query, data };
}

export function useGetFreeGamesQuery() {
  const query = useGetHomepageQuery();
  const data: FreeGame[] = (query.data?.sections ?? [])
    .filter((section) => section.sectionType === 5 || section.sectionType === 6)
    .flatMap((section) =>
      section.games.map((game) => ({
        id: game.id,
        slug: game.slug,
        title: game.title,
        image: backendMediaUrl(game.bannerImage ?? game.coverImage),
        originalPrice: game.originalPrice ?? game.price,
        startDate: game.promotionStartsAt ?? game.upcomingFreeStartsAt ?? query.data!.generatedAt,
        endDate: game.promotionEndsAt ?? game.upcomingFreeEndsAt ?? query.data!.generatedAt,
        isPermanent: game.isPermanentlyFree
      }))
    );
  return { ...query, data };
}
