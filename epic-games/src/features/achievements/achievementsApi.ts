import { backendApi } from "../../services/backendApi";

export type AchievementTier = "bronze" | "silver" | "gold" | "platinum";

export const tierLabels: Record<AchievementTier, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
};

export interface Achievement {
  id: number;
  title: string | null;
  description: string | null;
  metric: "sessions" | "play-seconds" | "xp" | null;
  target: number | null;
  xp: number;
  tier: AchievementTier;
  hidden: boolean;
  progress: number | null;
  unlockedAt: string | null;
  rarity: number | null;
}

export interface GameAchievements {
  gameId: number;
  title: string;
  slug: string;
  cover: string | null;
  banner: string | null;
  earnedXp: number;
  unlocked: number;
  total: number;
  canTrack: boolean;
  sessionId: string | null;
  startedAt: string | null;
  achievements: Achievement[];
}

export interface AchievementGameSummary {
  gameId: number;
  title: string;
  slug: string;
  cover: string | null;
  earnedXp: number;
  unlocked: number;
  total: number;
  lastPlayedAt: string | null;
  platinumAt: string | null;
}

export interface RecentAchievement {
  achievementId: number;
  title: string;
  gameTitle: string;
  gameSlug: string;
  xp: number;
  tier: AchievementTier;
  unlockedAt: string;
}

interface AchievementProfile {
  totalXp: number;
  unlocked: number;
  platinums: number;
  games: AchievementGameSummary[];
  recent: RecentAchievement[];
}

interface AchievementSession {
  sessionId: string | null;
  startedAt: string | null;
  unlocked: RecentAchievement[];
}

const achievementsApi = backendApi.injectEndpoints({
  endpoints: (builder) => ({
    getGameAchievements: builder.query<GameAchievements, string>({
      query: (slug) => ({ url: `achievements/games/${encodeURIComponent(slug)}`, cache: "no-store" }),
      providesTags: ["Achievements"],
    }),
    getAchievementProfile: builder.query<AchievementProfile, void>({
      query: () => ({ url: "achievements/me", cache: "no-store" }),
      providesTags: ["Achievements"],
    }),
    trackAchievementSession: builder.mutation<AchievementSession, { gameId: number; sessionId?: string }>({
      query: ({ gameId, sessionId }) => ({
        url: `achievements/games/${gameId}/session/${sessionId ? "finish" : "start"}`,
        method: "POST",
        body: sessionId ? { sessionId } : undefined,
      }),
      invalidatesTags: (_result, error) => (!error || error.status === 409 ? ["Achievements"] : []),
    }),
  }),
});

export const { useGetGameAchievementsQuery, useGetAchievementProfileQuery, useTrackAchievementSessionMutation } = achievementsApi;
