export interface FreeGame {
  id: number;
  slug: string;
  title: string;
  image: string;
  originalPrice: number;
  startDate: string;
  endDate: string;
  isPermanent: boolean;
}

export type FreeGameStatus = "active" | "upcoming" | "permanent" | "expired";
