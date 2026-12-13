import type { CartItem } from "../types/backend";
import type { FeaturedGame } from "../types/game";
import { backendMediaUrl } from "./backendMedia";

export function cartItemToGame(item: CartItem): FeaturedGame {
  return {
    id: item.gameId,
    slug: item.slug,
    title: item.title,
    description: "",
    status: item.isAvailable ? "Available Now" : "Unavailable",
    price: item.price,
    originalPrice: item.originalPrice,
    discount: item.discountPercent || undefined,
    cover: backendMediaUrl(item.image),
    banner: backendMediaUrl(item.image),
    type: item.type === "base-game" ? "Base Game" : "Add-On",
    releaseStatus: item.isAvailable ? "released" : "upcoming"
  };
}
