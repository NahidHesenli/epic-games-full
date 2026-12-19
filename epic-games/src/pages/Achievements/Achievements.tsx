import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Award, Gamepad2, Trophy, Zap } from "lucide-react";
import AchievementBadge from "../../components/AchievementBadge/AchievementBadge";
import EmptyState from "../../components/EmptyState/EmptyState";
import MediaImage from "../../components/MediaImage/MediaImage";
import { tierLabels, useGetAchievementProfileQuery } from "../../features/achievements/achievementsApi";
import { useLanguage } from "../../i18n/language";
import { backendMediaUrl } from "../../utils/backendMedia";

const filterClass = "min-h-11 rounded-lg border border-white/10 bg-[#202024] px-3 text-sm text-white [color-scheme:dark]";

export default function Achievements() {
  const { t, language } = useLanguage();
  const { data, isLoading, isError, refetch } = useGetAchievementProfileQuery(undefined, { refetchOnMountOrArgChange: true });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("recent");

  if (isLoading)
    return (
      <p role="status" className="py-16 text-center">
        {t("Loading...")}
      </p>
    );
  if (isError || !data)
    return (
      <div className="space-y-4 py-16 text-center" role="alert">
        <p>{t("Unable to load achievements.")}</p>
        <button type="button" className={filterClass} onClick={() => void refetch()}>
          {t("Try again")}
        </button>
      </div>
    );

  const keyword = search.trim().toLocaleLowerCase(language);
  const games = data.games.filter(
    (game) =>
      game.title.toLocaleLowerCase(language).includes(keyword) && (filter === "all" || (filter === "platinum" ? game.platinumAt : game.unlocked > 0 && game.unlocked < game.total)),
  );
  if (sort === "name") games.sort((a, b) => a.title.localeCompare(b.title, language));
  if (sort === "progress") games.sort((a, b) => b.unlocked / b.total - a.unlocked / a.total);
  const number = new Intl.NumberFormat(language);
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" });

  return (
    <div className="space-y-7 pb-16">
      <section className="rounded-2xl border border-sky-300/15 bg-linear-to-br from-[#182d3e] via-[#1d232d] to-[#202024] px-5 py-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Trophy className="shrink-0 text-sky-300" size={29} />
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("My Achievements")}</h1>
        </div>
        <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2 sm:max-w-xl sm:gap-3">
          {[
            { label: "Total XP", value: data.totalXp, icon: Zap },
            { label: "Unlocked", value: data.unlocked, icon: Award },
            { label: "Platinum trophies", value: data.platinums, icon: Trophy },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-white/10 bg-black/15 p-3 sm:p-4">
              <dt className="flex flex-wrap items-center gap-2 text-xs text-white/70">
                <Icon size={15} className="text-sky-300" />
                {t(label)}
              </dt>
              <dd className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl">{number.format(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!!data.recent.length && (
        <section className="space-y-3" aria-labelledby="achievement-recent">
          <h2 id="achievement-recent" className="text-xl font-semibold">
            {t("Recent unlocks")}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.recent.map((item) => (
              <li key={`${item.gameSlug}:${item.achievementId}`}>
                <Link
                  to={`/game/${item.gameSlug}/achievements`}
                  className="flex h-full items-center gap-3 rounded-xl border border-white/10 bg-[#202024] p-3 hover:border-sky-300/45"
                >
                  <AchievementBadge tier={item.tier} />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-semibold">{t(item.title)}</p>
                    <p className="mt-0.5 truncate text-xs text-white/60">
                      {item.gameTitle} · {t(tierLabels[item.tier])}
                    </p>
                    <p className="mt-1 text-xs text-white/55">
                      <time dateTime={item.unlockedAt}>{date.format(new Date(item.unlockedAt))}</time>
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-sky-300">+{number.format(item.xp)} XP</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4" aria-labelledby="achievement-game-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="achievement-game-list" className="text-xl font-semibold">
            {t("Games")}
          </h2>
          {data.games.length > 0 && (
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <input
                className={`${filterClass} min-w-0 flex-1`}
                type="search"
                aria-label={t("Search games")}
                placeholder={t("Search games")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select className={filterClass} aria-label={t("Achievement filter")} value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option value="all">{t("All games")}</option>
                <option value="progress">{t("In progress")}</option>
                <option value="platinum">{t("Platinum")}</option>
              </select>
              <select className={filterClass} aria-label={t("Sort achievements")} value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="recent">{t("Recently played")}</option>
                <option value="name">{t("Name A–Z")}</option>
                <option value="progress">{t("Progress")}</option>
              </select>
            </div>
          )}
        </div>
        {data.games.length === 0 ? (
          <EmptyState
            icon={Gamepad2}
            title={t("No achievement games yet")}
            description={t("Claim a game with achievements to start tracking your progress.")}
            actionLabel={t("Browse Games")}
          />
        ) : !games.length ? (
          <p className="rounded-xl bg-white/5 px-4 py-8 text-center text-white/65">{t("No games found")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {games.map((game) => (
              <li key={game.gameId}>
                <Link
                  to={`/game/${game.slug}/achievements`}
                  className="flex h-full items-center gap-3 rounded-xl border border-white/10 bg-[#202024] p-3 hover:border-sky-300/45 sm:p-4"
                >
                  <div className="grid aspect-[3/4] w-12 shrink-0 place-items-center overflow-hidden rounded-md bg-white/5 sm:w-14">
                    {game.cover ? <MediaImage src={backendMediaUrl(game.cover)} alt="" className="size-full object-cover" /> : <Gamepad2 size={20} className="text-white/55" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-semibold">{game.title}</h3>
                      {game.platinumAt && <Trophy size={16} aria-label={t("Platinum")} className="shrink-0 text-sky-300" />}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-white/65">
                      <span>{t("{unlocked} of {total} unlocked", { unlocked: game.unlocked, total: game.total })}</span>
                      <span>{number.format(game.earnedXp)} XP</span>
                    </div>
                    <progress
                      className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10 [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-sky-400 [&::-moz-progress-bar]:bg-sky-400"
                      value={game.unlocked}
                      max={game.total}
                      aria-label={t("Progress")}
                    />
                  </div>
                  <ArrowUpRight size={17} className="shrink-0 text-white/45" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
