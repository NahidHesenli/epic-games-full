export interface FeaturedGame {
  id: number;
  slug: string;
  title: string;
  description: string;
  status: string;
  price: number;
  banner: string;
  cover: string;

  originalPrice?: number;
  discount?: number;
  type?: string;

  genres?: string[];
  features?: string[];
  platforms?: string[];

  releaseStatus?: "released" | "upcoming" | "pre-purchase";
}
