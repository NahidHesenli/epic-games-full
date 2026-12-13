import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { Link } from "react-router-dom";
import FreeGameCard from "./FreeGameCard";
import { useGetFreeGamesQuery } from "../../features/games/gamesApi";
import { getFreeGameStatus } from "../../utils/freeGameStatus";
import { useLanguage } from "../../i18n/language";

function FreeGames() {
  const { t } = useLanguage();
  const { data: games = [], isLoading, isError, refetch } = useGetFreeGamesQuery();

  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const visibleGames = games
    .map((game) => ({
      game,
      status: getFreeGameStatus(game, now)
    }))
    .filter((item) => item.status !== "expired")
    .sort((a, b) => {
      const priority = { active: 3, permanent: 2, upcoming: 1, expired: 0 };
      return priority[b.status] - priority[a.status];
    });
  const featuredFreeGames = visibleGames.slice(0, 2);

  return (
    <section className="rounded-2xl bg-[#202024] p-5 sm:p-8">
      <div className="mb-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Gift size={32} strokeWidth={1.5} />
          <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{t("Free Games")}</h2>
        </div>
        <Link to="/browse?price=free" className="rounded-lg border border-white/40 px-4 py-2.5 text-xs font-semibold hover:border-white hover:bg-white/10">
          {t("VIEW MORE")}
        </Link>
      </div>
      {isLoading && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div key={item} className="animate-pulse">
              <div className="aspect-video rounded-xl bg-white/5" />
              <div className="mt-4 h-4 w-1/2 rounded bg-white/10" />
              <div className="mt-2 h-3 w-3/4 rounded bg-white/5" />
            </div>
          ))}
        </div>
      )}
      {isError && (
        <div className="py-8 text-center">
          <p className="text-white/60">{t("Unable to load free games.")}</p>
          <button onClick={() => refetch()} className="mt-4 rounded-lg bg-white px-5 py-2 text-sm text-black">
            {t("Try Again")}
          </button>
        </div>
      )}
      {!isLoading &&
        !isError &&
        (featuredFreeGames.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {featuredFreeGames.map(({ game, status }) => (
              <FreeGameCard key={game.id} game={game} status={status} />
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-white/50">{t("No free games available right now.")}</p>
        ))}
    </section>
  );
}

export default FreeGames;
