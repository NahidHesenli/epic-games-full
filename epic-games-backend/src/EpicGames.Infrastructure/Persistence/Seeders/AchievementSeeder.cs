using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Persistence.Seeders;

public static class AchievementSeeder
{
    public static async Task<int> SeedAsync(AppDbContext context, CancellationToken ct = default)
    {
        var gameIds = await context.Games
            .Where(game => game.IsPublished && !game.IsArchived && game.ReleaseStatus == GameReleaseStatus.Released &&
                !context.Achievements.Any(achievement => achievement.GameId == game.Id))
            .Select(game => game.Id).ToListAsync(ct);

        foreach (var gameId in gameIds)
        {
            context.Achievements.AddRange(
                Create(gameId, "First Launch", "Start your first local session.", "sessions", 1, 25),
                Create(gameId, "Back for More", "Start two local sessions.", "sessions", 2, 25),
                Create(gameId, "Finding Your Feet", "Log 30 seconds of local play time.", "play-seconds", 30, 75),
                Create(gameId, "Regular Player", "Start three local sessions.", "sessions", 3, 75),
                Create(gameId, "One Minute In", "Log one minute of local play time.", "play-seconds", 60, 200),
                Create(gameId, "Hidden Habit", "Log two minutes of local play time.", "play-seconds", 120, 200, hidden: true),
                Create(gameId, "High Five", "Start five local sessions.", "sessions", 5, 200),
                Create(gameId, "Dedicated Player", "Log five minutes of local play time.", "play-seconds", 300, 200));
        }

        await context.SaveChangesAsync(ct);
        return gameIds.Count;
    }

    private static Achievement Create(int gameId, string title, string description, string metric, int target, int xp, bool hidden = false) =>
        new() { GameId = gameId, Title = title, Description = description, Metric = metric, Target = target, Xp = xp, Hidden = hidden };
}
