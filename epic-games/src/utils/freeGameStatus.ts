import type { FreeGame, FreeGameStatus } from "../types/freeGame";

export function getFreeGameStatus(game: FreeGame, now: number = Date.now()): FreeGameStatus {
  if (game.isPermanent) {
    return "permanent";
  }

  const start = new Date(game.startDate).getTime();
  const end = new Date(game.endDate).getTime();

  if (now >= end) {
    return "expired";
  }

  if (now < start) {
    return "upcoming";
  }

  return "active";
}

export function formatFreeGameDate(date: string, includeTime = false, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(includeTime
      ? {
          hour: "numeric",
          minute: "2-digit"
        }
      : {})
  }).format(new Date(date));
}
