import type { NewsListItem } from "../types/backend";
import type { NewsArticle } from "../types/news";
import { backendMediaUrl } from "./backendMedia";

export function toNewsArticle(item: NewsListItem): NewsArticle {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    description: item.summary,
    image: backendMediaUrl(item.coverImage),
    category: "Store News",
    author: item.author,
    publishedAt: item.publishedAt ?? "",
    featured: false,
    content: []
  };
}
