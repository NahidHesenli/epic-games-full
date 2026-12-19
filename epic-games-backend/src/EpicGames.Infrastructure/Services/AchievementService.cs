using EpicGames.Application.DTOs.Achievements;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;

namespace EpicGames.Infrastructure.Services;

public class AchievementService(AppDbContext context, IHostEnvironment environment) : IAchievementService
{
    private const int PlatinumTarget = 1000;
    private const int PlatinumXp = 250;
    private const string PlatinumTitle = "Platinum Trophy";

    public async Task<GameAchievementDto?> GetGameAsync(string slug, Guid? userId, CancellationToken ct)
    {
        var game = await context.Games.AsNoTracking().SingleOrDefaultAsync(x => x.Slug == slug, ct);
        if (game is null) return null;

        var owners = GameOwners(game.Id);
        var owned = userId.HasValue && await owners.AnyAsync(id => id == userId.Value, ct);
        if ((!game.IsPublished || game.IsArchived) && !owned) return null;

        var definitions = await context.Achievements.AsNoTracking().Where(x => x.GameId == game.Id)
            .OrderBy(x => x.Id).ToListAsync(ct);
        var activity = userId.HasValue ? await context.AchievementProgress.AsNoTracking()
            .SingleOrDefaultAsync(x => x.GameId == game.Id && x.UserId == userId.Value, ct) : null;
        var unlocks = userId.HasValue ? await context.AchievementUnlocks.AsNoTracking()
            .Where(x => x.UserId == userId.Value && x.Achievement.GameId == game.Id)
            .ToDictionaryAsync(x => x.AchievementId, ct) : new Dictionary<int, AchievementUnlock>();

        var ownerCount = await owners.CountAsync(ct);
        var unlockedBy = ownerCount > 0 ? await context.AchievementUnlocks.AsNoTracking()
            .Where(x => x.Achievement.GameId == game.Id && owners.Contains(x.UserId))
            .GroupBy(x => x.AchievementId).Select(group => new { Id = group.Key, Count = group.Count() })
            .ToDictionaryAsync(x => x.Id, x => x.Count, ct) : new Dictionary<int, int>();
        var earned = unlocks.Values.Sum(x => x.Xp);
        var rows = definitions.Where(x => !x.IsArchived || unlocks.ContainsKey(x.Id)).Select(achievement =>
        {
            unlocks.TryGetValue(achievement.Id, out var unlock);
            var concealed = achievement.Hidden && unlock is null;
            var xp = unlock?.Xp ?? achievement.Xp;
            var current = unlock is not null ? achievement.Target : Math.Min(Value(activity, achievement.Metric), achievement.Target);
            return new AchievementDto(achievement.Id, concealed ? null : achievement.Title, concealed ? null : achievement.Description,
                concealed ? null : achievement.Metric, concealed ? null : achievement.Target, xp, Tier(xp),
                achievement.Hidden, concealed || !userId.HasValue ? null : (int)current, unlock?.UnlockedAt,
                concealed ? null : Rarity(unlockedBy.GetValueOrDefault(achievement.Id), ownerCount));
        }).ToList();

        if (activity?.PlatinumAt is not null || rows.Sum(x => x.Xp) >= PlatinumTarget)
        {
            var platinumOwners = ownerCount == 0 ? 0 : await context.AchievementProgress.AsNoTracking()
                .CountAsync(x => x.GameId == game.Id && x.PlatinumAt != null && owners.Contains(x.UserId), ct);
            rows.Add(new AchievementDto(0, PlatinumTitle, "Earn 1,000 XP in this game.", "xp", PlatinumTarget,
                PlatinumXp, "platinum", false, userId.HasValue ? Math.Min(earned, PlatinumTarget) : null,
                activity?.PlatinumAt, Rarity(platinumOwners, ownerCount)));
        }

        var canTrack = environment.IsDevelopment() && owned && game.IsPublished && !game.IsArchived &&
            game.ReleaseStatus == GameReleaseStatus.Released && (activity?.SessionId is not null || definitions.Any(x => !x.IsArchived));
        return new GameAchievementDto(game.Id, game.Title, game.Slug, game.CoverImage, game.BannerImage,
            earned + (activity?.PlatinumAt is null ? 0 : PlatinumXp), unlocks.Count + (activity?.PlatinumAt is null ? 0 : 1),
            rows.Count, canTrack, activity?.SessionId, activity?.StartedAt, rows);
    }

    public async Task<AchievementProfileDto> GetProfileAsync(Guid userId, CancellationToken ct)
    {
        var ownedIds = context.UserEntitlements.AsNoTracking().Where(x => x.UserId == userId &&
            (x.Type == EntitlementType.BaseGame || x.Type == EntitlementType.Edition)).Select(x => x.GameId);
        var games = await context.Games.AsNoTracking().Where(game => ownedIds.Contains(game.Id) ||
            context.AchievementProgress.Any(x => x.UserId == userId && x.GameId == game.Id))
            .Select(x => new { x.Id, x.Title, x.Slug, x.CoverImage }).ToListAsync(ct);
        var ids = games.Select(x => x.Id).ToArray();
        var active = await context.Achievements.AsNoTracking().Where(x => ids.Contains(x.GameId) && !x.IsArchived)
            .Select(x => new { x.GameId, x.Xp, x.Id }).ToListAsync(ct);
        var unlocks = await context.AchievementUnlocks.AsNoTracking().Where(x => x.UserId == userId)
            .Select(x => new { x.Achievement.GameId, x.AchievementId, x.Achievement.Title, x.Xp, x.UnlockedAt })
            .ToListAsync(ct);
        var activities = await context.AchievementProgress.AsNoTracking().Where(x => x.UserId == userId).ToDictionaryAsync(x => x.GameId, ct);
        var definitionsByGame = active.ToLookup(x => x.GameId);
        var unlocksByGame = unlocks.ToLookup(x => x.GameId);
        var gameSummaries = new List<AchievementGameSummary>();
        var recent = new List<RecentAchievementDto>();

        foreach (var game in games)
        {
            var definitions = definitionsByGame[game.Id].ToDictionary(x => x.Id, x => x.Xp);
            var unlocked = unlocksByGame[game.Id].ToArray();
            foreach (var row in unlocked)
            {
                definitions[row.AchievementId] = row.Xp;
                recent.Add(new RecentAchievementDto(row.AchievementId, row.Title, game.Title, game.Slug, row.Xp, Tier(row.Xp), row.UnlockedAt));
            }
            if (definitions.Count == 0) continue;

            activities.TryGetValue(game.Id, out var progress);
            var platinumAt = progress?.PlatinumAt;
            if (platinumAt.HasValue)
                recent.Add(new RecentAchievementDto(0, PlatinumTitle, game.Title, game.Slug, PlatinumXp, "platinum", platinumAt.Value));

            var earned = unlocked.Sum(x => x.Xp);
            gameSummaries.Add(new AchievementGameSummary(game.Id, game.Title, game.Slug, game.CoverImage,
                earned + (platinumAt.HasValue ? PlatinumXp : 0), unlocked.Length + (platinumAt.HasValue ? 1 : 0),
                definitions.Count + (platinumAt.HasValue || definitions.Values.Sum() >= PlatinumTarget ? 1 : 0),
                progress?.LastPlayedAt, platinumAt));
        }

        return new AchievementProfileDto(gameSummaries.Sum(x => x.EarnedXp), gameSummaries.Sum(x => x.Unlocked),
            gameSummaries.Count(x => x.PlatinumAt.HasValue),
            gameSummaries.OrderByDescending(x => x.LastPlayedAt).ThenBy(x => x.Title).ToArray(),
            recent.OrderByDescending(x => x.UnlockedAt).ThenBy(x => x.Title).Take(8).ToArray());
    }

    public async Task<AchievementResult<AchievementSessionResult>> TrackAsync(Guid userId, int gameId, Guid? finishedSessionId, CancellationToken ct)
    {
        if (!environment.IsDevelopment()) return new(404, "Local play sessions are unavailable.");
        if (finishedSessionId == Guid.Empty) return new(400, "Choose an active play session.");

        var game = await context.Games.AsNoTracking().SingleOrDefaultAsync(x => x.Id == gameId && x.IsPublished && !x.IsArchived &&
            x.ReleaseStatus == GameReleaseStatus.Released, ct);
        if (game is null) return new(404, "Game not available for local play.");
        if (!await GameOwners(gameId).AnyAsync(id => id == userId, ct))
            return new(403, "Add this game to your library before starting a session.");

        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        // A per-account row lock serializes requests across tabs before any progress or XP is changed.
        var player = await context.Users.FromSqlInterpolated(
            $"SELECT * FROM \"AspNetUsers\" WHERE \"Id\" = {userId} FOR NO KEY UPDATE")
            .AsNoTracking().SingleOrDefaultAsync(ct);
        if (player is null || !player.IsActive) return new(403, "Your account is unavailable.");

        var definitions = await context.Achievements.AsNoTracking().Where(x => x.GameId == gameId && !x.IsArchived).ToListAsync(ct);
        var progress = await context.AchievementProgress.SingleOrDefaultAsync(x => x.UserId == userId && x.GameId == gameId, ct);
        var now = DateTimeOffset.UtcNow;
        if (finishedSessionId.HasValue)
        {
            if (progress?.SessionId is null) return new(200, "Session already ended.", new(null, null, []));
            if (progress.SessionId != finishedSessionId) return new(409, "A different play session is active.");
            var seconds = (long)Math.Clamp((now - progress.StartedAt!.Value).TotalSeconds, 0, TimeSpan.FromHours(4).TotalSeconds);
            progress.PlaySeconds += seconds;
            progress.SessionId = null;
            progress.StartedAt = null;
        }
        else
        {
            if (definitions.Count == 0) return new(404, "This game has no achievements.");
            if (progress?.SessionId is not null) return new(200, "Session already started.", new(progress.SessionId, progress.StartedAt, []));
            if (progress is null)
            {
                progress = new AchievementProgress { UserId = userId, GameId = gameId };
                context.AchievementProgress.Add(progress);
            }
            progress.Sessions++;
            progress.SessionId = Guid.NewGuid();
            progress.StartedAt = now;
        }

        progress.LastPlayedAt = now;
        var previousUnlocks = await context.AchievementUnlocks.AsNoTracking()
            .Where(x => x.UserId == userId && x.Achievement.GameId == gameId)
            .ToDictionaryAsync(x => x.AchievementId, x => x.Xp, ct);
        var earned = previousUnlocks.Values.Sum();
        var newlyUnlocked = new List<RecentAchievementDto>();
        foreach (var achievement in definitions)
        {
            if (previousUnlocks.ContainsKey(achievement.Id) || Value(progress, achievement.Metric) < achievement.Target) continue;
            context.AchievementUnlocks.Add(new AchievementUnlock
            {
                UserId = userId, AchievementId = achievement.Id, Xp = achievement.Xp, UnlockedAt = now
            });
            earned += achievement.Xp;
            newlyUnlocked.Add(new RecentAchievementDto(achievement.Id, achievement.Title, game.Title, game.Slug, achievement.Xp, Tier(achievement.Xp), now));
        }
        if (progress.PlatinumAt is null && earned >= PlatinumTarget)
        {
            progress.PlatinumAt = now;
            newlyUnlocked.Add(new RecentAchievementDto(0, PlatinumTitle, game.Title, game.Slug, PlatinumXp, "platinum", now));
        }

        await context.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return new(200, finishedSessionId.HasValue ? "Session ended." : "Session started.",
            new(progress.SessionId, progress.StartedAt, newlyUnlocked));
    }

    public async Task<IReadOnlyList<AdminAchievementDto>?> GetAdminAsync(int gameId, CancellationToken ct)
    {
        if (!await context.Games.AnyAsync(x => x.Id == gameId, ct)) return null;
        return await context.Achievements.AsNoTracking().Where(x => x.GameId == gameId).OrderBy(x => x.Id)
            .Select(x => new AdminAchievementDto(x.Id, x.Title, x.Description, x.Metric, x.Target, x.Xp, x.Hidden, x.IsArchived))
            .ToListAsync(ct);
    }

    public async Task<AchievementResult<AdminAchievementDto>> SaveAsync(int gameId, int? achievementId, AchievementWriteRequest request, CancellationToken ct)
    {
        if (request.Xp % 5 != 0) return new(400, "XP must be a multiple of five.");
        if (!await context.Games.AnyAsync(x => x.Id == gameId, ct)) return new(404, "Game not found.");

        var achievement = achievementId.HasValue
            ? await context.Achievements.SingleOrDefaultAsync(x => x.GameId == gameId && x.Id == achievementId.Value, ct)
            : new Achievement { GameId = gameId };
        if (achievement is null) return new(404, "Achievement not found.");

        achievement.Title = request.Title.Trim();
        achievement.Description = request.Description.Trim();
        achievement.Metric = request.Metric;
        achievement.Target = request.Target;
        achievement.Xp = request.Xp;
        achievement.Hidden = request.Hidden;
        achievement.IsArchived = request.IsArchived;
        if (!achievementId.HasValue) context.Achievements.Add(achievement);
        await context.SaveChangesAsync(ct);
        return new(achievementId.HasValue ? 200 : 201, "Achievement saved.", new AdminAchievementDto(
            achievement.Id, achievement.Title, achievement.Description, achievement.Metric, achievement.Target,
            achievement.Xp, achievement.Hidden, achievement.IsArchived));
    }

    private IQueryable<Guid> GameOwners(int gameId) =>
        context.UserEntitlements.AsNoTracking().Where(x => x.GameId == gameId &&
            (x.Type == EntitlementType.BaseGame || x.Type == EntitlementType.Edition)).Select(x => x.UserId).Distinct();

    private static long Value(AchievementProgress? progress, string metric) =>
        metric == "sessions" ? progress?.Sessions ?? 0 : progress?.PlaySeconds ?? 0;

    private static decimal? Rarity(int unlocked, int owners) =>
        owners == 0 ? null : decimal.Round(unlocked * 100m / owners, 1);

    private static string Tier(int xp) => xp < 50 ? "bronze" : xp < 100 ? "silver" : "gold";
}
