using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Library;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class LibraryService : ILibraryService
{
    private readonly AppDbContext _context;

    public LibraryService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<LibraryGameDto>> GetAsync(
        Guid userId,
        LibraryQuery query,
        CancellationToken cancellationToken = default)
    {
        var ownedGames = _context.Games
            .AsNoTracking()
            .Where(game => _context.UserEntitlements.Any(entitlement =>
                entitlement.UserId == userId &&
                entitlement.GameId == game.Id &&
                (entitlement.Type == EntitlementType.BaseGame ||
                 entitlement.Type == EntitlementType.Edition)
            ));

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var pattern = $"%{query.Search.Trim()}%";
            ownedGames = ownedGames.Where(x =>
                EF.Functions.ILike(x.Title, pattern) ||
                EF.Functions.ILike(x.Developer, pattern) ||
                EF.Functions.ILike(x.Publisher, pattern)
            );
        }

        var projected = ownedGames.Select(game => new
        {
            game.Id,
            game.Title,
            game.Slug,
            game.CoverImage,
            game.Developer,
            game.Publisher,
            game.IsPublished,
            game.IsArchived,
            AcquiredAt = _context.UserEntitlements
                .Where(x =>
                    x.UserId == userId &&
                    x.GameId == game.Id &&
                    (x.Type == EntitlementType.BaseGame ||
                     x.Type == EntitlementType.Edition))
                .Min(x => x.AcquiredAt)
        });

        var totalCount = await projected.CountAsync(cancellationToken);
        var offset = ((long)query.Page - 1) * query.PageSize;

        if (offset >= totalCount)
        {
            return new PagedResult<LibraryGameDto>(
                Array.Empty<LibraryGameDto>(),
                totalCount,
                query.Page,
                query.PageSize
            );
        }

        projected = query.Sort switch
        {
            "oldest" => projected
                .OrderBy(x => x.AcquiredAt)
                .ThenBy(x => x.Id),
            "name-asc" => projected
                .OrderBy(x => x.Title)
                .ThenBy(x => x.Id),
            "name-desc" => projected
                .OrderByDescending(x => x.Title)
                .ThenBy(x => x.Id),
            _ => projected
                .OrderByDescending(x => x.AcquiredAt)
                .ThenByDescending(x => x.Id)
        };

        var games = await projected
            .Skip((int)offset)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        var gameIds = games.Select(x => x.Id).ToArray();
        var entitlements = await _context.UserEntitlements
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId &&
                gameIds.Contains(x.GameId)
            )
            .Select(x => new EntitlementRow(
                x.GameId,
                x.GameOfferId,
                x.Type,
                x.AcquiredAt,
                x.OrderId,
                x.GameOffer != null ? x.GameOffer.Title : null,
                x.GameOffer != null ? x.GameOffer.Slug : null,
                x.SourceOrderItem != null
                    ? (CartItemType?)x.SourceOrderItem.ProductType
                    : null,
                x.SourceOrderItem != null
                    ? x.SourceOrderItem.GameOfferId
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.BasePrice
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.FinalPrice
                    : null,
                x.Order != null && x.Order.UserId != x.UserId
            ))
            .ToListAsync(cancellationToken);

        var entitlementsByGame = entitlements
            .GroupBy(x => x.GameId)
            .ToDictionary(x => x.Key, x => x.ToList());

        var items = games.Select(game =>
        {
            var ownerships = entitlementsByGame[game.Id];
            var baseOwnership = ownerships
                .Where(x => x.Type == EntitlementType.BaseGame)
                .OrderBy(x => x.AcquiredAt)
                .FirstOrDefault()
                ?? ownerships
                    .Where(x => x.Type == EntitlementType.Edition)
                    .OrderBy(x => x.AcquiredAt)
                    .First();

            return new LibraryGameDto(
                game.Id,
                game.Title,
                game.Slug,
                game.CoverImage,
                game.Developer,
                game.Publisher,
                game.IsPublished,
                game.IsArchived,
                baseOwnership.AcquiredAt,
                baseOwnership.OrderId,
                GetSource(baseOwnership),
                MapOffers(ownerships, EntitlementType.Edition),
                MapOffers(ownerships, EntitlementType.DLC)
            );
        }).ToList();

        return new PagedResult<LibraryGameDto>(
            items,
            totalCount,
            query.Page,
            query.PageSize
        );
    }

    public Task<int> CountAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return _context.UserEntitlements
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId &&
                (x.Type == EntitlementType.BaseGame ||
                 x.Type == EntitlementType.Edition)
            )
            .Select(x => x.GameId)
            .Distinct()
            .CountAsync(cancellationToken);
    }

    public async Task<OwnershipDto> OwnsGameAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default)
    {
        var row = await _context.UserEntitlements
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId &&
                x.GameId == gameId &&
                (x.Type == EntitlementType.BaseGame ||
                 x.Type == EntitlementType.Edition)
            )
            .OrderBy(x => x.Type == EntitlementType.BaseGame ? 0 : 1)
            .ThenBy(x => x.AcquiredAt)
            .Select(x => new EntitlementRow(
                x.GameId,
                x.GameOfferId,
                x.Type,
                x.AcquiredAt,
                x.OrderId,
                null,
                null,
                x.SourceOrderItem != null
                    ? (CartItemType?)x.SourceOrderItem.ProductType
                    : null,
                x.SourceOrderItem != null
                    ? x.SourceOrderItem.GameOfferId
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.BasePrice
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.FinalPrice
                    : null,
                x.Order != null && x.Order.UserId != x.UserId
            ))
            .FirstOrDefaultAsync(cancellationToken);

        return row is null
            ? new OwnershipDto(false)
            : new OwnershipDto(
                true,
                row.AcquiredAt,
                row.OrderId,
                GetSource(row)
            );
    }

    public async Task<OwnershipDto> OwnsOfferAsync(
        Guid userId,
        int offerId,
        CancellationToken cancellationToken = default)
    {
        var row = await _context.UserEntitlements
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId &&
                x.GameOfferId == offerId
            )
            .Select(x => new EntitlementRow(
                x.GameId,
                x.GameOfferId,
                x.Type,
                x.AcquiredAt,
                x.OrderId,
                null,
                null,
                x.SourceOrderItem != null
                    ? (CartItemType?)x.SourceOrderItem.ProductType
                    : null,
                x.SourceOrderItem != null
                    ? x.SourceOrderItem.GameOfferId
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.BasePrice
                    : null,
                x.SourceOrderItem != null
                    ? (decimal?)x.SourceOrderItem.FinalPrice
                    : null,
                x.Order != null && x.Order.UserId != x.UserId
            ))
            .SingleOrDefaultAsync(cancellationToken);

        return row is null
            ? new OwnershipDto(false)
            : new OwnershipDto(
                true,
                row.AcquiredAt,
                row.OrderId,
                GetSource(row)
            );
    }

    private static IReadOnlyList<LibraryOfferOwnershipDto> MapOffers(
        IReadOnlyList<EntitlementRow> ownerships,
        EntitlementType type)
    {
        return ownerships
            .Where(x => x.Type == type && x.GameOfferId.HasValue)
            .OrderBy(x => x.AcquiredAt)
            .ThenBy(x => x.GameOfferId)
            .Select(x => new LibraryOfferOwnershipDto(
                x.GameOfferId!.Value,
                x.OfferTitle ?? "Unavailable offer",
                x.OfferSlug ?? string.Empty,
                x.AcquiredAt,
                x.OrderId,
                GetSource(x)
            ))
            .ToArray();
    }

    private static string GetSource(EntitlementRow row)
    {
        if (row.IsGift) return "gift";

        if (!row.SourceProductType.HasValue)
        {
            return "legacy";
        }

        if (row.Type == EntitlementType.DLC &&
            row.SourceProductType == CartItemType.Edition &&
            row.SourceOfferId != row.GameOfferId)
        {
            return "edition-bundle";
        }

        if (row.Type == EntitlementType.BaseGame &&
            row.SourceProductType == CartItemType.Edition)
        {
            return "edition";
        }

        if (row.SourceFinalPrice == 0)
        {
            return row.SourceBasePrice > 0
                ? "free-promotion"
                : "free-game";
        }

        return "purchase";
    }

    private sealed record EntitlementRow(
        int GameId,
        int? GameOfferId,
        EntitlementType Type,
        DateTimeOffset AcquiredAt,
        Guid? OrderId,
        string? OfferTitle,
        string? OfferSlug,
        CartItemType? SourceProductType,
        int? SourceOfferId,
        decimal? SourceBasePrice,
        decimal? SourceFinalPrice,
        bool IsGift
    );
}
