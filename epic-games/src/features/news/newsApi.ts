import { backendApi } from "../../services/backendApi";
import type { NewsDetails, NewsPage } from "../../types/backend";

export const newsApi = backendApi.injectEndpoints({
  endpoints: (builder) => ({
    getNews: builder.query<NewsPage, { search?: string; page?: number; pageSize?: number }>({
      query: (params) => ({ url: "news", params }),
      providesTags: ["News"]
    }),
    getNewsDetails: builder.query<NewsDetails, string>({
      query: (slug) => `news/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: "News", id: slug }]
    })
  })
});

export const { useGetNewsQuery, useGetNewsDetailsQuery } = newsApi;
