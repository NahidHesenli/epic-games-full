import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { Check, Gamepad2, LockKeyhole, Play, SlidersHorizontal, Square, Trophy } from "lucide-react";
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
import "./gameAchievementSort.css";

const tiers: AchievementTier[] = ["bronze", "silver", "gold", "platinum"];
const selectClass = "min-h-11 min-w-0 rounded-lg border border-white/10 bg-[#202024] px-3 text-sm [color-scheme:dark]";
const primary =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-epic-blue px-4 py-2 text-sm font-semibold text-black hover:bg-sky-300 disabled:opacity-50";
const progressClass =
  "h-1.5 w-full overflow-hidden rounded-full bg-white/10 [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-sky-400 [&::-moz-progress-bar]:bg-sky-400";
const sortOptions = [
  { value: "name", label: "Alphabetical" },
  { value: "rarity", label: "Rarity" },
  { value: "progress-desc", label: "Progress: High to Low" },
  { value: "progress-asc", label: "Progress: Low to High" },
  { value: "xp-desc", label: "XP: High to Low" },
  { value: "xp-asc", label: "XP: Low to High" },
] as const;
type AchievementSort = (typeof sortOptions)[number]["value"];

function completion(item: Achievement) {
  if (item.unlockedAt) return 1;
  return item.progress !== null && item.target && item.target > 0 ? item.progress / item.target : null;
}

function compareNumbers(a: number | null, b: number | null, direction = 1) {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * direction;
}

const compareBySort: Record<AchievementSort, (a: Achievement, b: Achievement) => number> = {
  name: () => 0,
  rarity: (a, b) => compareNumbers(a.rarity, b.rarity),
  "progress-desc": (a, b) => compareNumbers(completion(a), completion(b), -1),
  "progress-asc": (a, b) => compareNumbers(completion(a), completion(b)),
  "xp-desc": (a, b) => b.xp - a.xp,
  "xp-asc": (a, b) => a.xp - b.xp,
};

function AchievementRow({ item, showStatus }: { item: Achievement; showStatus: boolean }) {
  const { t, language } = useLanguage();
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" });
  const number = new Intl.NumberFormat(language);
  const concealed = item.hidden && !item.unlockedAt;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-b border-white/10 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
      <div className="w-16 sm:w-24 lg:w-28">
        <AchievementBadge tier={item.tier} hidden={concealed} metric={item.metric} artwork />
      </div>
      <div className="min-w-0">
        <h3 className="break-words font-semibold">{item.title ? t(item.title) : t("Hidden achievement")}</h3>
        <p className="mt-1 break-words text-sm text-white/65">{item.description ? t(item.description) : t("Details appear after this achievement is unlocked.")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
          <span>{number.format(item.xp)} XP <span className="ml-1 text-white/50">· {t(tierLabels[item.tier])}</span></span>
          {item.rarity !== null && <span>{t("{percent}% of owners unlocked", { percent: number.format(item.rarity) })}</span>}
        </div>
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
      {showStatus && <div className="col-start-2 text-xs sm:col-start-3 sm:text-right">
        {item.unlockedAt ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
            <Check size={15} /> <time dateTime={item.unlockedAt}>{date.format(new Date(item.unlockedAt))}</time>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-white/55">
            <LockKeyhole size={14} /> {t("Locked")}
          </span>
        )}
      </div>}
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
  const { currentData: game, isFetching, isError, error, refetch } = useGetGameAchievementsQuery(slug, { skip: !slug, refetchOnMountOrArgChange: true });
  const [track, { isLoading: tracking }] = useTrackAchievementSessionMutation();
  const [filter, setFilter] = useState("all");
  const [tier, setTier] = useState("all");
  const [sort, setSort] = useState<AchievementSort>("name");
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
  if (error && "status" in error && error.status === 404) {
    return <Navigate to="/404" replace />;
  }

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
  const collator = new Intl.Collator(language, { sensitivity: "base", numeric: true });
  sorted.sort((a, b) => compareBySort[sort](a, b) ||
    collator.compare(t(a.title ?? "Hidden achievement"), t(b.title ?? "Hidden achievement")) || a.id - b.id);
  const availableXp = game.achievements.reduce((sum, item) => sum + item.xp, 0);
  const number = new Intl.NumberFormat(language);

  return (
    <div className="space-y-6 pb-16">
      <GamePageHeading title={game.title} slug={game.slug} />
      <section className="grid gap-5 rounded-xl bg-[#202024] p-4 sm:p-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-8 lg:gap-12">
        {game.banner || game.cover ? (
          <MediaImage src={backendMediaUrl(game.banner || game.cover)} alt="" className="aspect-video w-full rounded-lg bg-black object-contain" />
        ) : (
          <div className="grid min-h-32 place-items-center bg-sky-300/5 text-sky-200">
            <Trophy size={40} />
          </div>
        )}
        <div className="flex min-w-0 flex-col justify-center gap-5 md:pr-4">
          <dl className="grid grid-cols-2 items-start gap-4">
            <div className="border-l-2 border-sky-300/65 pl-3 sm:pl-4">
              <dt className="text-xs text-white/65 sm:text-sm">{t("Available Achievements")}</dt>
              <dd className="mt-2 text-xl font-semibold sm:text-3xl">{number.format(game.total)}</dd>
            </div>
            <div className="border-l border-white/15 pl-3 sm:pl-4">
              <dt className="text-xs text-white/65 sm:text-sm">{t("Available XP")}</dt>
              <dd className="mt-2 text-xl font-semibold sm:text-3xl">{number.format(availableXp)} XP</dd>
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
          {!authenticated && game.total > 0 && (
            <Link to="/login" state={{ from: location }} className="self-start text-sm text-sky-200 hover:underline">
              {t("Sign in to see your achievement progress")}
            </Link>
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
      {game.total === 0 ? (
        <EmptyState icon={Trophy} title={t("This game has no achievements yet")} actionLabel={t("Browse Games")} />
      ) : (
        <section className="space-y-4 pt-3 sm:pt-5">
          <h2 className="text-xl font-semibold sm:text-2xl">
            {t("Achievements")} <span className="ml-1 text-sm text-white/60">({number.format(game.total)})</span>
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-w-0 items-center gap-3 text-sm text-white/65">
              <span aria-hidden="true">{t("Sort")}</span>
              <select className="achievement-sort min-h-9 min-w-0 max-w-full rounded-md border border-white/20 bg-[#202024] px-2.5 py-1.5 text-sm text-white [color-scheme:dark]" aria-label={t("Sort achievements")} value={sort} onChange={(event) => setSort(event.target.value as AchievementSort)}>
                {sortOptions.map(({ value, label }) => <option key={value} value={value}>{t(label)}</option>)}
              </select>
            </label>
          </div>
          <details>
            <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-md py-1 text-sm text-white/65 hover:text-white [&::-webkit-details-marker]:hidden">
              <SlidersHorizontal size={15} aria-hidden="true" /> {t("Filters")}
              {(filter !== "all" || tier !== "all") && <span className="size-1.5 rounded-full bg-sky-300" />}
            </summary>
            <div className="mt-2 flex flex-wrap gap-2">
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
            </div>
          </details>
          {sorted.length ? (
            <ul className="grid gap-2">
              {sorted.map((item) => (
                <AchievementRow key={item.id} item={item} showStatus={authenticated} />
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
