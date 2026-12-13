export type NewsCategory = "Store News" | "Game Updates" | "Announcements" | "Guides";

export interface NewsArticle {
  id: number;
  slug: string;
  title: string;
  description: string;
  image: string;
  category: NewsCategory;
  author: string;
  publishedAt: string;
  featured: boolean;
  content: string[];
  gameSlug?: string;
}
