using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Wishlist;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class WishlistService : IWishlistService
{
    private readonly AppDbContext _context;

    public WishlistService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<WishlistItemDto>> GetAsync(
        Guid userId,
        WishlistQuery query,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        var wishlist = VisibleItems(userId);

        var totalCount = await wishlist.CountAsync(cancellationToken);
        var offset = ((long)query.Page - 1) * query.PageSize;

        if (offset >= totalCount)
        {
            return new PagedResult<WishlistItemDto>(
                Array.Empty<WishlistItemDto>(),
                totalCount,
                query.Page,
                query.PageSize
            );
        }

        var items = await wishlist
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((int)offset)
            .Take(query.PageSize)
            .Select(x => new
            {
                x.GameId,
                x.Game.Title,
                x.Game.Slug,
                x.Game.Description,
                x.Game.BasePrice,
                x.Game.CoverImage,
                x.Game.BannerImage,
                x.Game.ReleaseStatus,
                AddedAt = x.CreatedAt,
                DiscountPercent = x.Game.Promotions
                    .Where(p =>
                        x.Game.BasePrice > 0 &&
                        p.IsEnabled &&
                        p.StartsAt <= now &&
                        p.EndsAt > now &&
                        (p.DiscountPercent < 100 ||
                         x.Game.ReleaseStatus ==
                            GameReleaseStatus.Released)
                    )
                    .Select(p => (int?)p.DiscountPercent)
                    .Max() ?? 0,
                DiscountEndsAt = x.Game.Promotions
                    .Where(p =>
                        x.Game.BasePrice > 0 &&
                        p.IsEnabled &&
                        p.StartsAt <= now &&
                        p.EndsAt > now &&
                        (p.DiscountPercent < 100 ||
                         x.Game.ReleaseStatus ==
                            GameReleaseStatus.Released)
                    )
                    .OrderByDescending(p => p.DiscountPercent)
                    .ThenByDescending(p => p.EndsAt)
                    .ThenBy(p => p.Id)
                    .Select(p => (DateTimeOffset?)p.EndsAt)
                    .FirstOrDefault()
            })
            .ToListAsync(cancellationToken);

        var result = items.Select(x =>
        {
            var price = GamePricingCalculator.Create(
                x.BasePrice,
                x.ReleaseStatus,
                x.DiscountPercent,
                x.DiscountEndsAt
            );

            return new WishlistItemDto(
                x.GameId,
                x.Title,
                x.Slug,
                x.Description,
                price.Price,
                price.OriginalPrice,
                price.DiscountPercent,
                price.DiscountEndsAt,
                price.IsFreePromotion,
                x.CoverImage,
                x.BannerImage,
                ToReleaseStatus(x.ReleaseStatus),
                x.AddedAt
            );
        }).ToList();

        return new PagedResult<WishlistItemDto>(
            result,
            totalCount,
            query.Page,
            query.PageSize
        );
    }

    public async Task<WishlistMutationResult> AddAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default)
    {
        var gameExists = await _context.Games
            .AsNoTracking()
            .AnyAsync(x =>
                x.Id == gameId &&
                x.IsPublished &&
                !x.IsArchived,
                cancellationToken
            );

        if (!gameExists)
        {
            return Fail(404, "Game not found.");
        }

        if (await OwnedGameIds(userId).ContainsAsync(gameId, cancellationToken))
        {
            return Fail(409, "Game is already in the library.");
        }

        var alreadyExists = await _context.WishlistItems
            .AsNoTracking()
            .AnyAsync(x =>
                x.UserId == userId && x.GameId == gameId,
                cancellationToken
            );

        if (alreadyExists)
        {
            return Fail(409, "Game is already in the wishlist.");
        }

        _context.WishlistItems.Add(new WishlistItem
        {
            UserId = userId,
            GameId = gameId,
            CreatedAt = DateTimeOffset.UtcNow
        });

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
            return new WishlistMutationResult(
                true,
                201,
                "Game added to the wishlist."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Fail(409, "Game is already in the wishlist.");
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return Fail(409, "User or game is no longer available.");
        }
    }

    public async Task<WishlistMutationResult> RemoveAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default)
    {
        var deleted = await _context.WishlistItems
            .Where(x => x.UserId == userId && x.GameId == gameId)
            .ExecuteDeleteAsync(cancellationToken);

        return deleted == 0
            ? Fail(404, "Wishlist item not found.")
            : new WishlistMutationResult(
                true,
                204,
                "Game removed from the wishlist."
            );
    }

    public Task<bool> ExistsAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default)
    {
        return VisibleItems(userId)
            .AnyAsync(x => x.GameId == gameId, cancellationToken);
    }

    public Task<int> CountAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return VisibleItems(userId).CountAsync(cancellationToken);
    }

    private IQueryable<WishlistItem> VisibleItems(Guid userId)
    {
        var ownedGameIds = OwnedGameIds(userId);
        return _context.WishlistItems
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId &&
                x.Game.IsPublished &&
                !x.Game.IsArchived &&
                !ownedGameIds.Contains(x.GameId)
            );
    }

    private IQueryable<int> OwnedGameIds(Guid userId)
    {
        return _context.UserEntitlements
            .Where(x => x.UserId == userId &&
                (x.Type == EntitlementType.BaseGame || x.Type == EntitlementType.Edition))
            .Select(x => x.GameId);
    }

    private static WishlistMutationResult Fail(
        int statusCode,
        string message)
    {
        return new WishlistMutationResult(
            false,
            statusCode,
            message
        );
    }

    private static string ToReleaseStatus(GameReleaseStatus status)
    {
        return status switch
        {
            GameReleaseStatus.Released => "released",
            GameReleaseStatus.Upcoming => "upcoming",
            GameReleaseStatus.PrePurchase => "pre-purchase",
            _ => "unknown"
        };
    }
}
