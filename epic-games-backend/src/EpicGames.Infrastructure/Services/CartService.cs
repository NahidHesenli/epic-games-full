using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Cart;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class CartService : ICartService
{
    private readonly AppDbContext _context;

    public CartService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<CartDto> GetAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var now = DateTimeOffset.UtcNow;

        var items = await _context.CartItems
            .AsNoTracking()
            .Where(x => x.Cart.UserId == userId)
            .Include(x => x.Game)
                .ThenInclude(x => x.Promotions.Where(p =>
                    p.IsEnabled &&
                    p.StartsAt <= now &&
                    p.EndsAt > now
                ))
            .Include(x => x.GameOffer)
            .OrderBy(x => x.CreatedAt)
            .ThenBy(x => x.Id)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        if (items.Count == 0)
        {
            return EmptyCart();
        }

        var entitlements = await _context.UserEntitlements
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => new
            {
                x.GameId,
                x.GameOfferId,
                x.Type
            })
            .ToListAsync(cancellationToken);

        var ownedBaseGames = entitlements
            .Where(x => x.Type == EntitlementType.BaseGame ||
                        x.Type == EntitlementType.Edition)
            .Select(x => x.GameId)
            .ToHashSet();

        var ownedOffers = entitlements
            .Where(x => x.GameOfferId.HasValue)
            .Select(x => x.GameOfferId!.Value)
            .ToHashSet();

        var baseGamesInCart = items
            .Where(x => x.GrantsBaseGame)
            .Select(x => x.GameId)
            .ToHashSet();

        var editionIdsInCart = items
            .Where(x => x.Type == CartItemType.Edition && x.GameOfferId.HasValue)
            .Select(x => x.GameOfferId!.Value)
            .ToArray();

        var bundledDlcIds = (await _context.EditionIncludedDlcs
            .AsNoTracking()
            .Where(x => editionIdsInCart.Contains(x.EditionOfferId))
            .Select(x => x.DlcOfferId)
            .ToListAsync(cancellationToken))
            .ToHashSet();

        var mappedItems = items
            .Select(x => MapItem(
                x,
                ownedBaseGames,
                ownedOffers,
                baseGamesInCart,
                bundledDlcIds
            ))
            .ToList();

        var availableItems = mappedItems
            .Where(x => x.IsAvailable)
            .ToList();

        var subtotal = availableItems.Sum(x => x.OriginalPrice);
        var total = availableItems.Sum(x => x.Price);
        var hasUnavailableItems = mappedItems.Any(x => !x.IsAvailable);

        return new CartDto(
            mappedItems,
            mappedItems.Count,
            subtotal,
            subtotal - total,
            total,
            hasUnavailableItems,
            mappedItems.Count > 0 && !hasUnavailableItems
        );
    }

    public async Task<CartOperationResult> AddBaseGameAsync(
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
            return Fail(404, "Game not found or unavailable.");
        }

        if (await OwnsBaseGameAsync(
                userId, gameId, cancellationToken))
        {
            return Fail(409, "You already own this game.");
        }

        var cartId = await EnsureCartAsync(userId, cancellationToken);

        await using var transaction = await CartTransactionLock.BeginAsync(
            _context,
            cartId,
            cancellationToken
        );

        if (await OwnsBaseGameAsync(
                userId, gameId, cancellationToken))
        {
            return Fail(409, "You already own this game.");
        }

        var grantsBaseGameExists = await _context.CartItems
            .AsNoTracking()
            .AnyAsync(x =>
                x.CartId == cartId &&
                x.GameId == gameId &&
                x.GrantsBaseGame,
                cancellationToken
            );

        if (grantsBaseGameExists)
        {
            return Fail(
                409,
                "A base game or edition for this game is already in the cart."
            );
        }

        var result = await AddItemAsync(
            new CartItem
            {
                CartId = cartId,
                GameId = gameId,
                Type = CartItemType.BaseGame,
                GrantsBaseGame = true,
                CreatedAt = DateTimeOffset.UtcNow
            },
            cancellationToken
        );

        if (result.Succeeded)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return result;
    }

    public async Task<CartOperationResult> AddOfferAsync(
        Guid userId,
        int offerId,
        CancellationToken cancellationToken = default)
    {
        var offer = await _context.GameOffers
            .AsNoTracking()
            .Where(x =>
                x.Id == offerId &&
                x.IsPublished &&
                x.Game.IsPublished &&
                !x.Game.IsArchived
            )
            .Select(x => new
            {
                x.Id,
                x.GameId,
                x.Type,
                IncludedDlcIds = x.IncludedDlcs
                    .Select(link => link.DlcOfferId)
                    .ToArray()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (offer is null)
        {
            return Fail(404, "Offer not found or unavailable.");
        }

        var ownsOffer = await _context.UserEntitlements
            .AsNoTracking()
            .AnyAsync(x =>
                x.UserId == userId &&
                x.GameOfferId == offer.Id,
                cancellationToken
            );

        if (ownsOffer)
        {
            return Fail(409, "You already own this product.");
        }

        var cartId = await EnsureCartAsync(userId, cancellationToken);

        await using var transaction = await CartTransactionLock.BeginAsync(
            _context,
            cartId,
            cancellationToken
        );

        if (await _context.UserEntitlements
            .AsNoTracking()
            .AnyAsync(x =>
                x.UserId == userId &&
                x.GameOfferId == offer.Id,
                cancellationToken))
        {
            return Fail(409, "You already own this product.");
        }

        if (offer.Type == GameOfferType.Edition)
        {
            var grantsBaseGameExists = await _context.CartItems
                .AsNoTracking()
                .AnyAsync(x =>
                    x.CartId == cartId &&
                    x.GameId == offer.GameId &&
                    x.GrantsBaseGame,
                    cancellationToken
                );

            if (grantsBaseGameExists)
            {
                return Fail(
                    409,
                    "A base game or edition for this game is already in the cart."
                );
            }

            var includedDlcAlreadyInCart = await _context.CartItems
                .AsNoTracking()
                .AnyAsync(x =>
                    x.CartId == cartId &&
                    x.GameOfferId.HasValue &&
                    offer.IncludedDlcIds.Contains(x.GameOfferId.Value),
                    cancellationToken
                );

            if (includedDlcAlreadyInCart)
            {
                return Fail(
                    409,
                    "Remove DLC products already included in this edition."
                );
            }
        }
        else
        {
            var ownsBaseGame = await OwnsBaseGameAsync(
                userId,
                offer.GameId,
                cancellationToken
            );

            var baseGameInCart = await _context.CartItems
                .AsNoTracking()
                .AnyAsync(x =>
                    x.CartId == cartId &&
                    x.GameId == offer.GameId &&
                    x.GrantsBaseGame,
                    cancellationToken
                );

            if (!ownsBaseGame && !baseGameInCart)
            {
                return Fail(
                    409,
                    "The base game must be owned or added to the cart before this DLC."
                );
            }

            var includedByEditionInCart = await _context.CartItems
                .AsNoTracking()
                .AnyAsync(x =>
                    x.CartId == cartId &&
                    x.Type == CartItemType.Edition &&
                    x.GameOffer!.IncludedDlcs.Any(link =>
                        link.DlcOfferId == offer.Id),
                    cancellationToken
                );

            if (includedByEditionInCart)
            {
                return Fail(409, "This DLC is already included in a cart edition.");
            }
        }

        var duplicate = await _context.CartItems
            .AsNoTracking()
            .AnyAsync(x =>
                x.CartId == cartId &&
                x.GameOfferId == offer.Id,
                cancellationToken
            );

        if (duplicate)
        {
            return Fail(409, "Product is already in the cart.");
        }

        var result = await AddItemAsync(
            new CartItem
            {
                CartId = cartId,
                GameId = offer.GameId,
                GameOfferId = offer.Id,
                Type = offer.Type == GameOfferType.Edition
                    ? CartItemType.Edition
                    : CartItemType.DLC,
                GrantsBaseGame = offer.Type == GameOfferType.Edition,
                CreatedAt = DateTimeOffset.UtcNow
            },
            cancellationToken
        );

        if (result.Succeeded)
        {
            await transaction.CommitAsync(cancellationToken);
        }

        return result;
    }

    public async Task<CartOperationResult> RemoveItemAsync(
        Guid userId,
        int cartItemId,
        CancellationToken cancellationToken = default)
    {
        var cartId = await _context.Carts
            .AsNoTracking()
            .Where(x =>
                x.UserId == userId
            )
            .Select(x => (int?)x.Id)
            .SingleOrDefaultAsync(cancellationToken);

        if (!cartId.HasValue)
        {
            return Fail(404, "Cart item not found.");
        }

        await using var transaction = await CartTransactionLock.BeginAsync(
            _context,
            cartId.Value,
            cancellationToken
        );

        var item = await _context.CartItems
            .AsNoTracking()
            .Where(x =>
                x.Id == cartItemId &&
                x.CartId == cartId.Value
            )
            .Select(x => new
            {
                x.Id,
                x.CartId,
                x.GameId,
                x.GrantsBaseGame
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (item is null)
        {
            return Fail(404, "Cart item not found.");
        }

        if (item.GrantsBaseGame &&
            !await OwnsBaseGameAsync(
                userId, item.GameId, cancellationToken))
        {
            var hasDependentDlc = await _context.CartItems
                .AsNoTracking()
                .AnyAsync(x =>
                    x.CartId == item.CartId &&
                    x.GameId == item.GameId &&
                    x.Type == CartItemType.DLC,
                    cancellationToken
                );

            if (hasDependentDlc)
            {
                return Fail(
                    409,
                    "Remove dependent DLC items before removing the base game or edition."
                );
            }
        }

        var deleted = await _context.CartItems
            .Where(x =>
                x.Id == cartItemId &&
                x.CartId == cartId.Value
            )
            .ExecuteDeleteAsync(cancellationToken);

        if (deleted == 0)
        {
            return Fail(404, "Cart item not found.");
        }

        await transaction.CommitAsync(cancellationToken);

        return new CartOperationResult(
                true,
                204,
                "Product removed from the cart."
            );
    }

    public async Task ClearAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var cartId = await _context.Carts
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.Id)
            .SingleOrDefaultAsync(cancellationToken);

        if (!cartId.HasValue)
        {
            return;
        }

        await using var transaction = await CartTransactionLock.BeginAsync(
            _context,
            cartId.Value,
            cancellationToken
        );

        await _context.CartItems
            .Where(x => x.CartId == cartId.Value)
            .ExecuteDeleteAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }

    private async Task<int> EnsureCartAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;

        await _context.Database.ExecuteSqlInterpolatedAsync(
            $"""
            INSERT INTO "Carts" ("UserId", "CreatedAt")
            VALUES ({userId}, {now})
            ON CONFLICT ("UserId") DO NOTHING
            """,
            cancellationToken
        );

        return await _context.Carts
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => x.Id)
            .SingleAsync(cancellationToken);
    }

    private Task<bool> OwnsBaseGameAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken)
    {
        return _context.UserEntitlements
            .AsNoTracking()
            .AnyAsync(x =>
                x.UserId == userId &&
                x.GameId == gameId &&
                (x.Type == EntitlementType.BaseGame ||
                 x.Type == EntitlementType.Edition),
                cancellationToken
            );
    }

    private async Task<CartOperationResult> AddItemAsync(
        CartItem item,
        CancellationToken cancellationToken)
    {
        _context.CartItems.Add(item);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);

            return new CartOperationResult(
                true,
                201,
                "Product added to the cart.",
                item.Id
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Fail(
                409,
                "This product or another base-granting product is already in the cart."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return Fail(409, "Related user, game, or offer is unavailable.");
        }
    }

    private static CartItemDto MapItem(
        CartItem item,
        IReadOnlySet<int> ownedBaseGames,
        IReadOnlySet<int> ownedOffers,
        IReadOnlySet<int> baseGamesInCart,
        IReadOnlySet<int> bundledDlcIds)
    {
        string? unavailableReason = null;

        if (!item.Game.IsPublished || item.Game.IsArchived)
        {
            unavailableReason = "Game is no longer available.";
        }
        else if (item.Type != CartItemType.BaseGame &&
                 (item.GameOffer is null ||
                  !item.GameOffer.IsPublished))
        {
            unavailableReason = "Offer is no longer available.";
        }
        else if (item.Type == CartItemType.BaseGame &&
                 ownedBaseGames.Contains(item.GameId))
        {
            unavailableReason = "Game is already owned.";
        }
        else if (item.GameOfferId.HasValue &&
                 ownedOffers.Contains(item.GameOfferId.Value))
        {
            unavailableReason = "Product is already owned.";
        }
        else if (item.Type == CartItemType.DLC &&
                 item.GameOfferId.HasValue &&
                 bundledDlcIds.Contains(item.GameOfferId.Value))
        {
            unavailableReason = "DLC is already included in a cart edition.";
        }
        else if (item.Type == CartItemType.DLC &&
                 !ownedBaseGames.Contains(item.GameId) &&
                 !baseGamesInCart.Contains(item.GameId))
        {
            unavailableReason = "DLC requires ownership of the base game.";
        }

        decimal originalPrice;
        decimal price;
        int discountPercent;
        DateTimeOffset? discountEndsAt;
        bool isFreePromotion;

        if (item.Type == CartItemType.BaseGame)
        {
            var promotion = item.Game.Promotions
                .Where(x =>
                    item.Game.BasePrice > 0 &&
                    (x.DiscountPercent < 100 ||
                     item.Game.ReleaseStatus ==
                        GameReleaseStatus.Released)
                )
                .OrderByDescending(x => x.DiscountPercent)
                .ThenByDescending(x => x.EndsAt)
                .ThenBy(x => x.Id)
                .FirstOrDefault();

            var calculated = GamePricingCalculator.Create(
                item.Game.BasePrice,
                item.Game.ReleaseStatus,
                promotion?.DiscountPercent ?? 0,
                promotion?.EndsAt
            );

            originalPrice = calculated.OriginalPrice ?? calculated.Price;
            price = calculated.Price;
            discountPercent = calculated.DiscountPercent;
            discountEndsAt = calculated.DiscountEndsAt;
            isFreePromotion = calculated.IsFreePromotion;
        }
        else
        {
            originalPrice = item.GameOffer?.Price ?? 0;
            price = originalPrice;
            discountPercent = 0;
            discountEndsAt = null;
            isFreePromotion = false;
        }

        return new CartItemDto(
            item.Id,
            ToType(item.Type),
            item.GameId,
            item.GameOfferId,
            item.Type == CartItemType.BaseGame
                ? item.Game.Title
                : item.GameOffer?.Title ?? item.Game.Title,
            item.Type == CartItemType.BaseGame
                ? item.Game.Slug
                : item.GameOffer?.Slug ?? item.Game.Slug,
            item.Type == CartItemType.BaseGame
                ? item.Game.CoverImage
                : item.GameOffer?.ImageUrl,
            1,
            originalPrice,
            price,
            originalPrice - price,
            discountPercent,
            discountEndsAt,
            isFreePromotion,
            unavailableReason is null,
            unavailableReason,
            item.CreatedAt
        );
    }

    private static string ToType(CartItemType type)
    {
        return type switch
        {
            CartItemType.BaseGame => "base-game",
            CartItemType.Edition => "edition",
            CartItemType.DLC => "dlc",
            _ => "unknown"
        };
    }

    private static CartDto EmptyCart()
    {
        return new CartDto(
            Array.Empty<CartItemDto>(),
            0,
            0,
            0,
            0,
            false,
            false
        );
    }

    private static CartOperationResult Fail(
        int statusCode,
        string message)
    {
        return new CartOperationResult(false, statusCode, message);
    }
}
