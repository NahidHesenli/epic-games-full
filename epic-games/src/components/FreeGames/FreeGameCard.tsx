import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff } from "lucide-react";
import type { FreeGame, FreeGameStatus } from "../../types/freeGame";
import { formatFreeGameDate } from "../../utils/freeGameStatus";
import { useLanguage } from "../../i18n/language";

interface FreeGameCardProps {
  game: FreeGame;
  status: FreeGameStatus;
}

function FreeGameCard({ game, status }: FreeGameCardProps) {
  const { language, t } = useLanguage();
  const [imageError, setImageError] = useState(false);

  const isActive = status === "active";
  const isPermanent = status === "permanent";

  if (status === "expired") {
    return null;
  }

  return (
    <Link to={`/game/${game.slug}`} className="group block min-w-0">
      <div className="overflow-hidden rounded-xl">
        <div className="relative aspect-video overflow-hidden bg-[#303034]">
          {imageError ? (
            <div className="flex h-full w-full items-center justify-center">
              <ImageOff size={42} strokeWidth={1} className="text-white/20" />
            </div>
          ) : (
            <MediaImage src={game.image} alt={game.title} loading="lazy" onError={() => setImageError(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          )}
          <div className="absolute inset-0 bg-white/0 transition-colors duration-300 group-hover:bg-white/10" />
        </div>
        <div
          className={`py-2.5 text-center
                        text-sm font-semibold tracking-wide
                        ${isActive || isPermanent ? "bg-epic-blue text-black" : "bg-epic-bg text-white"}`}>
          {isActive ? t("FREE NOW") : isPermanent ? t("FREE") : t("COMING SOON")}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 pt-4">
        <h3 className="text-base font-semibold">{game.title}</h3>
        <p className="text-sm leading-relaxed text-white/55">
          {isPermanent
            ? t("Free to Play")
            : isActive
              ? t("Free Now – {end}", { end: formatFreeGameDate(game.endDate, true, language) })
              : t("Free {start} – {end}", {
                start: formatFreeGameDate(game.startDate, false, language),
                end: formatFreeGameDate(game.endDate, false, language)
              })}
        </p>
      </div>
    </Link>
  );
}

export default FreeGameCard;
