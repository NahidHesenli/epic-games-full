import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, CheckCircle, ArrowUpRight, Trophy } from "lucide-react";
import type { FeaturedGame } from "../../types/game";
import type { AchievementGameSummary } from "../../features/achievements/achievementsApi";
import { useLanguage } from "../../i18n/language";

interface LibraryGameCardProps {
  game: FeaturedGame;
  achievements?: AchievementGameSummary;
}

function LibraryGameCard({ game, achievements }: LibraryGameCardProps) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-xl hover:bg-[#29292e]">
      <Link to={`/game/${game.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-[#303034]">
        {failed ? (
          <div className="flex h-full items-center justify-center">
            <ImageOff size={36} strokeWidth={1} className="text-white/20" />
          </div>
        ) : (
          <MediaImage src={game.cover} alt={game.title} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 transition-colors group-hover:bg-white/10" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link to={`/game/${game.slug}`} className="font-semibold leading-snug hover:underline">
          {game.title}
        </Link>
        <div className="flex items-center gap-2 text-xs text-green-400">
          <CheckCircle size={15} />
          {t("Owned")}
        </div>
        {achievements && (
          <Link to={`/game/${game.slug}/achievements`} className="flex items-start gap-2 text-xs text-sky-300 hover:underline">
            <Trophy size={14} className="shrink-0" />
            {t("{unlocked} of {total} unlocked", { unlocked: achievements.unlocked, total: achievements.total })}
          </Link>
        )}
        <Link to={`/game/${game.slug}`} className="mt-auto flex items-center justify-center gap-2 rounded-lg border border-white/15 py-2.5 text-xs font-semibold hover:bg-white/10">
          {t("VIEW DETAILS")}
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}

export default LibraryGameCard;
