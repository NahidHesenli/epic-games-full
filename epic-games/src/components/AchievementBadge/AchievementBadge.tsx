import { Gamepad2, LockKeyhole, Medal, Timer, Trophy } from "lucide-react";
import type { AchievementTier } from "../../features/achievements/achievementsApi";

const colors: Record<AchievementTier, string> = {
  bronze: "bg-orange-300/10 text-orange-300 ring-orange-300/20",
  silver: "bg-slate-300/10 text-slate-200 ring-slate-300/20",
  gold: "bg-amber-300/10 text-amber-300 ring-amber-300/20",
  platinum: "bg-sky-300/10 text-sky-200 ring-sky-300/25",
};

export default function AchievementBadge({
  tier,
  hidden = false,
  artwork = false,
  metric,
}: {
  tier: AchievementTier;
  hidden?: boolean;
  artwork?: boolean;
  metric?: string | null;
}) {
  const Icon = hidden ? LockKeyhole : tier === "platinum" ? Trophy : artwork && metric === "sessions" ? Gamepad2 : artwork && metric === "play-seconds" ? Timer : Medal;
  return (
    <span
      aria-hidden="true"
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-xl ring-1 ring-inset ${artwork ? "aspect-square w-full bg-linear-to-br from-white/10 to-transparent" : "size-11"} ${hidden ? "bg-white/5 text-white/50 ring-white/10" : colors[tier]}`}
    >
      {artwork && <div className="absolute inset-[14%] rotate-12 rounded-[28%] border border-current opacity-25" />}
      <Icon className={artwork ? "size-[42%]" : "size-[22px]"} strokeWidth={artwork ? 1.3 : 2} />
    </span>
  );
}
