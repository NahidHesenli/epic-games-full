import { backendApi } from "../../services/backendApi";
import type { PagedResult } from "../../types/backend";

export interface ReviewDraft {
  score: number;
  comment: string;
  tags: string[];
}

interface GameReview {
  id: number;
  author: string;
  score: number;
  comment: string;
  updatedAt: string;
}

interface GameReviews {
  average: number | null;
  ratingCount: number;
  recommendedPercent: number | null;
  tags: { key: string; votes: number }[];
  canReview: boolean;
  mine: ReviewDraft | null;
  reviews: PagedResult<GameReview>;
}

const reviewsApi = backendApi.injectEndpoints({
  endpoints: (builder) => ({
    getGameReviews: builder.query<GameReviews, { slug: string; page: number }>({
      query: ({ slug, page }) => ({ url: `games/${encodeURIComponent(slug)}/reviews`, params: { page }, cache: "no-store" }),
      providesTags: ["GameReviews"],
    }),
    writeGameReview: builder.mutation<void, { slug: string; review?: ReviewDraft }>({
      query: ({ slug, review }) => ({ url: `games/${encodeURIComponent(slug)}/reviews`, method: review ? "PUT" : "DELETE", body: review }),
      invalidatesTags: (_result, error) => (error ? [] : ["GameReviews"]),
    }),
  }),
});

export const { useGetGameReviewsQuery, useWriteGameReviewMutation } = reviewsApi;
