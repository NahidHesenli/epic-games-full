using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Reviews;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class GameReviewService(AppDbContext context) : IGameReviewService
{
    private const int PageSize = 3;
    private static readonly HashSet<string> AllowedTags = ["beginner-friendly", "relaxing", "strong-characters", "intuitive-controls", "fun", "recommended"];

    public async Task<GameReviewsDto?> GetAsync(string slug, Guid? userId, int page, CancellationToken ct)
    {
        var gameId = await FindGameAsync(slug, ct);
        if (gameId is null) return null;

        var ratings = context.GameReviews.AsNoTracking().Where(x => x.GameId == gameId &&
            context.Users.Any(user => user.Id == x.UserId && user.IsActive));
        var summary = await ratings.GroupBy(_ => 1).Select(group => new
        {
            Count = group.Count(),
            Average = group.Average(x => (decimal)x.Score),
            Recommended = group.Count(x => x.Score >= 4)
        })
            .SingleOrDefaultAsync(ct);
        var tags = await ratings.Select(x => x.Tags).ToListAsync(ct);
        var votes = tags.SelectMany(x => x).GroupBy(x => x)
            .Select(x => new GameRatingTag(x.Key, x.Count())).OrderByDescending(x => x.Votes).ThenBy(x => x.Key).ToArray();
        var mine = userId.HasValue ? await ratings.Where(x => x.UserId == userId.Value)
            .Select(x => new GameReviewWrite { Score = x.Score, Comment = x.Comment, Tags = x.Tags }).SingleOrDefaultAsync(ct) : null;
        var canReview = userId.HasValue && await OwnsGameAsync(gameId.Value, userId.Value, ct);

        var comments = from review in ratings
                       join user in context.Users.AsNoTracking() on review.UserId equals user.Id
                       where review.Comment != ""
                       select new { review.Id, user.DisplayName, review.Score, review.Comment, review.UpdatedAt };
        var commentCount = await comments.CountAsync(ct);
        var offset = ((long)page - 1) * PageSize;
        var items = offset >= commentCount ? [] : await comments.OrderByDescending(x => x.UpdatedAt).ThenByDescending(x => x.Id)
            .Skip((int)offset).Take(PageSize)
            .Select(x => new GameReviewDto(x.Id, x.DisplayName, x.Score, x.Comment, x.UpdatedAt))
            .ToListAsync(ct);
        return new GameReviewsDto(summary is null ? null : decimal.Round(summary.Average, 1), summary?.Count ?? 0,
            summary is null ? null : (int)decimal.Round(summary.Recommended * 100m / summary.Count),
            votes, canReview, mine, new PagedResult<GameReviewDto>(items, commentCount, page, PageSize));
    }

    public async Task<GameReviewResult> WriteAsync(string slug, Guid userId, GameReviewWrite? review, CancellationToken ct)
    {
        var gameId = await FindGameAsync(slug, ct);
        if (gameId is null) return new(404, "Game not found.");

        if (review is null)
        {
            await context.GameReviews.Where(x => x.GameId == gameId && x.UserId == userId).ExecuteDeleteAsync(ct);
            return new(204, "Review removed.");
        }

        if (!await OwnsGameAsync(gameId.Value, userId, ct))
            return new(403, "Only owners can review this game.");
        if (review.Tags is null || review.Tags.Any(tag => !AllowedTags.Contains(tag)))
            return new(400, "Choose valid player tags.");

        var tags = review.Tags.Distinct().ToArray();
        var comment = review.Comment?.Trim() ?? string.Empty;
        var now = DateTimeOffset.UtcNow;
        await context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "GameReviews" ("GameId", "UserId", "Score", "Comment", "Tags", "UpdatedAt")
            VALUES ({gameId.Value}, {userId}, {review.Score}, {comment}, {tags}, {now})
            ON CONFLICT ("GameId", "UserId") DO UPDATE SET
                "Score" = EXCLUDED."Score", "Comment" = EXCLUDED."Comment",
                "Tags" = EXCLUDED."Tags", "UpdatedAt" = EXCLUDED."UpdatedAt"
            """, ct);
        return new(200, "Review saved.");
    }

    private Task<int?> FindGameAsync(string slug, CancellationToken ct) =>
        context.Games.AsNoTracking().Where(x => x.Slug == slug && x.IsPublished && !x.IsArchived)
            .Select(x => (int?)x.Id).SingleOrDefaultAsync(ct);

    private Task<bool> OwnsGameAsync(int gameId, Guid userId, CancellationToken ct) =>
        context.UserEntitlements.AsNoTracking().AnyAsync(x => x.GameId == gameId && x.UserId == userId &&
            (x.Type == EntitlementType.BaseGame || x.Type == EntitlementType.Edition), ct);
}
