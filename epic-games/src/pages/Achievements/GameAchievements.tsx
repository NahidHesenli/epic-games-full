import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Check, Gamepad2, LockKeyhole, Play, Square, Trophy } from "lucide-react";
import AchievementBadge from "../../components/AchievementBadge/AchievementBadge";
import EmptyState from "../../components/EmptyState/EmptyState";
import MediaImage from "../../components/MediaImage/MediaImage";
import GamePageHeading from "../../components/GamePageHeading/GamePageHeading";
import { useAppSelector } from "../../app/hooks";
import { tierLabels, useGetGameAchievementsQuery, useTrackAchievementSessionMutation } from "../../features/achievements/achievementsApi";
import type { Achievement, AchievementTier, RecentAchievement } from "../../features/achievements/achievementsApi";
import { useLanguage } from "../../i18n/language";
import { backendMediaUrl } from "../../utils/backendMedia";
import { getApiError } from "../../utils/apiError";

const tiers: AchievementTier[] = ["bronze", "silver", "gold", "platinum"];
const selectClass = "min-h-11 min-w-0 rounded-lg border border-white/10 bg-[#202024] px-3 text-sm [color-scheme:dark]";
const primary =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-epic-blue px-4 py-2 text-sm font-semibold text-black hover:bg-sky-300 disabled:opacity-50";
const progressClass =
  "h-1.5 w-full overflow-hidden rounded-full bg-white/10 [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-sky-400 [&::-moz-progress-bar]:bg-sky-400";

function AchievementRow({ item }: { item: Achievement }) {
  const { t, language } = useLanguage();
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" });
  const number = new Intl.NumberFormat(language);
  const concealed = item.hidden && !item.unlockedAt;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-b border-white/10 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
      <div className="w-16 sm:w-24">
        <AchievementBadge tier={item.tier} hidden={concealed} metric={item.metric} artwork />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="break-words font-semibold">{item.title ? t(item.title) : t("Hidden achievement")}</h3>
          <span className="text-xs text-white/60">
            {t(tierLabels[item.tier])} · {number.format(item.xp)} XP
          </span>
        </div>
        <p className="mt-1 break-words text-sm text-white/65">{item.description ? t(item.description) : t("Details appear after this achievement is unlocked.")}</p>
        {!item.unlockedAt && item.progress !== null && item.target !== null && (
          <div className="mt-3 flex items-center gap-3">
            <progress className={`max-w-56 ${progressClass}`} value={item.progress} max={item.target} aria-label={t("Progress")} />
            <span className="shrink-0 text-xs text-white/65">
              {number.format(item.progress)} / {number.format(item.target)}
              {item.metric === "play-seconds" ? " s" : item.metric === "xp" ? " XP" : ""}
            </span>
          </div>
        )}
      </div>
      <div className="col-start-2 space-y-1 text-xs sm:col-start-3 sm:text-right">
        {item.unlockedAt ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
            <Check size={15} /> <time dateTime={item.unlockedAt}>{date.format(new Date(item.unlockedAt))}</time>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-white/55">
            <LockKeyhole size={14} /> {t("Locked")}
          </span>
        )}
        {item.rarity !== null && <p className="text-white/55">{t("{percent}% of owners unlocked", { percent: number.format(item.rarity) })}</p>}
      </div>
    </li>
  );
}

function SessionClock({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(handle);
  }, []);
  const elapsed = Math.min(14400, Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)));
  return (
    <span className="font-mono text-sm tabular-nums">
      {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
    </span>
  );
}

export default function GameAchievements() {
  const { t, language } = useLanguage();
  const { slug = "" } = useParams();
  const location = useLocation();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { currentData: game, isFetching, isError, refetch } = useGetGameAchievementsQuery(slug, { skip: !slug, refetchOnMountOrArgChange: true });
  const [track, { isLoading: tracking }] = useTrackAchievementSessionMutation();
  const [filter, setFilter] = useState("all");
  const [tier, setTier] = useState("all");
  const [sort, setSort] = useState("name");
  const [feedback, setFeedback] = useState<{ error?: string; unlocks?: RecentAchievement[] }>({});

  const trackSession = async () => {
    if (!game || tracking || isFetching) return;
    setFeedback({});
    try {
      const update = await track({ gameId: game.gameId, sessionId: game.sessionId ?? undefined }).unwrap();
      if (update.unlocked.length) setFeedback({ unlocks: update.unlocked });
    } catch (error) {
      setFeedback({ error: getApiError(error, "Could not update the play session.") });
    }
  };

  if (isFetching && !game)
    return (
      <p role="status" className="py-16 text-center">
        {t("Loading...")}
      </p>
    );
  if (isError || !game)
    return (
      <div className="space-y-4 py-16 text-center" role="alert">
        <p>{t("Unable to load achievements.")}</p>
        <button type="button" className={selectClass} onClick={() => void refetch()}>
          {t("Try again")}
        </button>
      </div>
    );

  const sorted = game.achievements.filter((item) => (tier === "all" || item.tier === tier) && (filter === "all" || (filter === "unlocked" ? item.unlockedAt : !item.unlockedAt)));
  if (sort === "progress") sorted.sort((a, b) => (b.progress ?? 0) / (b.target ?? 1) - (a.progress ?? 0) / (a.target ?? 1));
  if (sort === "rare") sorted.sort((a, b) => (a.rarity ?? Infinity) - (b.rarity ?? Infinity));
  if (sort === "name") sorted.sort((a, b) => t(a.title ?? "Hidden achievement").localeCompare(t(b.title ?? "Hidden achievement"), language));
  const availableXp = game.achievements.reduce((sum, item) => sum + item.xp, 0);
  const number = new Intl.NumberFormat(language);

  return (
    <div className="space-y-6 pb-16">
      <GamePageHeading title={game.title} slug={game.slug} />
      <section className="grid overflow-hidden rounded-2xl border border-white/10 bg-[#1d222a] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {game.banner || game.cover ? (
          <MediaImage src={backendMediaUrl(game.banner || game.cover)} alt="" className="aspect-video size-full object-cover" />
        ) : (
          <div className="grid min-h-32 place-items-center bg-sky-300/5 text-sky-200">
            <Trophy size={40} />
          </div>
        )}
        <div className="flex flex-col justify-center gap-5 p-5 sm:p-7">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-black/15 p-3">
              <dt className="text-xs text-white/65 sm:text-sm">{t("Available Achievements")}</dt>
              <dd className="mt-1 text-2xl font-bold sm:text-3xl">{number.format(game.total)}</dd>
            </div>
            <div className="rounded-lg bg-sky-300/[0.07] p-3">
              <dt className="text-xs text-sky-200 sm:text-sm">{t("Available XP")}</dt>
              <dd className="mt-1 text-2xl font-bold sm:text-3xl">
                {number.format(availableXp)} <span className="text-sm font-medium">XP</span>
              </dd>
            </div>
          </dl>
          {authenticated && game.total > 0 && (
            <div>
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-white/70">
                <span>{t("{unlocked} of {total} unlocked", { unlocked: game.unlocked, total: game.total })}</span>
                <strong className="text-sky-300">{number.format(game.earnedXp)} XP</strong>
              </div>
              <progress className={progressClass} max={game.total} value={game.unlocked} aria-label={t("Progress")} />
            </div>
          )}
        </div>
      </section>

      {game.canTrack && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#202024] p-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold">
              <Gamepad2 size={18} className="text-sky-300" />
              {t("Local play session")}
            </h2>
            <p className="mt-1 text-sm text-white/65">
              {game.startedAt ? <SessionClock startedAt={game.startedAt} /> : t("Start a session here to record local play time and unlock achievements.")}
            </p>
          </div>
          <button type="button" className={primary} onClick={() => void trackSession()} disabled={tracking || isFetching}>
            {game.sessionId ? <Square size={16} /> : <Play size={16} />}
            {t(game.sessionId ? "Finish session" : "Start session")}
          </button>
        </section>
      )}
      {feedback.error && (
        <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">
          {t(feedback.error)}
        </p>
      )}
      {!!feedback.unlocks?.length && (
        <div role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4">
          <p className="font-semibold text-emerald-300">{t("Achievement unlocked")}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {feedback.unlocks.map((item) => (
              <li key={item.achievementId}>
                {t(item.title)} · +{item.xp} XP
              </li>
            ))}
          </ul>
        </div>
      )}
      {!authenticated && game.total > 0 && (
        <Link to="/login" state={{ from: location }} className="inline-flex text-sm font-medium text-epic-blue hover:underline">
          {t("Sign in to see your achievement progress")}
        </Link>
      )}

      {game.total === 0 ? (
        <EmptyState icon={Trophy} title={t("This game has no achievements yet")} actionLabel={t("Browse Games")} />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">
              {t("Achievement list")} <span className="ml-1 text-sm text-white/60">({number.format(game.total)})</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              <select className={selectClass} aria-label={t("Achievement filter")} value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option value="all">{t("All")}</option>
                <option value="unlocked">{t("Unlocked")}</option>
                <option value="locked">{t("Locked")}</option>
              </select>
              <select className={selectClass} aria-label={t("Trophy tier")} value={tier} onChange={(event) => setTier(event.target.value)}>
                <option value="all">{t("All tiers")}</option>
                {tiers.map((value) => (
                  <option key={value} value={value}>
                    {t(tierLabels[value])}
                  </option>
                ))}
              </select>
              <select className={selectClass} aria-label={t("Sort achievements")} value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="default">{t("Default order")}</option>
                <option value="progress">{t("Progress")}</option>
                <option value="rare">{t("Rarest first")}</option>
                <option value="name">{t("Name A–Z")}</option>
              </select>
            </div>
          </div>
          {sorted.length ? (
            <ul className="grid gap-2">
              {sorted.map((item) => (
                <AchievementRow key={item.id} item={item} />
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-white/5 p-6 text-center text-white/65">{t("No achievements match these filters.")}</p>
          )}
        </section>
      )}
    </div>
  );
}
