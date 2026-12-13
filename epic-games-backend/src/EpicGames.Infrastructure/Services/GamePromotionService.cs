using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Common;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class GamePromotionService : IGamePromotionService
{
    private readonly AppDbContext _context;

    public GamePromotionService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<GamePromotionDto>?>
        GetAllAsync(
            int gameId,
            CancellationToken ct = default)
    {
        var game = await _context.Games
            .AsNoTracking()
            .Include(x => x.Promotions)
            .FirstOrDefaultAsync(x => x.Id == gameId, ct);

        if (game is null)
        {
            return null;
        }

        var now = DateTimeOffset.UtcNow;

        return game.Promotions
            .OrderByDescending(x => x.StartsAt)
            .Select(x => new GamePromotionDto(
                x.Id,
                x.GameId,
                x.Name,
                x.DiscountPercent,
                game.BasePrice,
                GamePricingCalculator.CalculatePrice(
                    game.BasePrice,
                    x.DiscountPercent
                ),
                x.StartsAt,
                x.EndsAt,
                x.IsEnabled,
                GetStatus(x, now)
            ))
            .ToList();
    }

    // CREATE

    public async Task<GamePromotionResult> CreateAsync(
        int gameId,
        GamePromotionRequest request,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .FirstOrDefaultAsync(x => x.Id == gameId, ct);

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        var validation = Validate(game, request);

        if (validation is not null)
        {
            return validation;
        }

        var promotion = new GamePromotion
        {
            GameId = gameId,
            CreatedAt = DateTimeOffset.UtcNow
        };

        ApplyData(promotion, request);

        _context.GamePromotions.Add(promotion);

        return await SaveAsync(
            promotion,
            201,
            "Promotion created successfully.",
            ct
        );
    }

    // UPDATE

    public async Task<GamePromotionResult> UpdateAsync(
        int gameId,
        int promotionId,
        GamePromotionRequest request,
        CancellationToken ct = default)
    {
        var promotion = await _context.GamePromotions
            .Include(x => x.Game)
            .FirstOrDefaultAsync(x =>
                x.Id == promotionId &&
                x.GameId == gameId,
                ct
            );

        if (promotion is null)
        {
            return Fail(404, "Promotion not found.");
        }

        var validation = Validate(
            promotion.Game, request
        );

        if (validation is not null)
        {
            return validation;
        }

        ApplyData(promotion, request);

        promotion.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            promotion,
            200,
            "Promotion updated successfully.",
            ct
        );
    }

    // DISABLE

    public async Task<GamePromotionResult> DisableAsync(
        int gameId,
        int promotionId,
        CancellationToken ct = default)
    {
        var promotion = await _context.GamePromotions
            .FirstOrDefaultAsync(x =>
                x.Id == promotionId &&
                x.GameId == gameId,
                ct
            );

        if (promotion is null)
        {
            return Fail(404, "Promotion not found.");
        }

        promotion.IsEnabled = false;

        promotion.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            promotion,
            200,
            "Promotion disabled successfully.",
            ct
        );
    }

    // VALIDATION

    private static GamePromotionResult? Validate(
        Game game,
        GamePromotionRequest request)
    {
        if (game.IsArchived)
        {
            return Fail(
                409,
                "Archived games cannot have new or edited promotions."
            );
        }

        if (game.BasePrice <= 0)
        {
            return Fail(
                400,
                "Permanently free games cannot be discounted."
            );
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Fail(400, "Promotion name is required.");
        }

        if (request.DiscountPercent is null ||
            request.DiscountPercent is < 1 or > 100)
        {
            return Fail(400, "Invalid discount percent.");
        }

        if (!request.StartsAt.HasValue ||
            !request.EndsAt.HasValue ||
            request.EndsAt.Value <= request.StartsAt.Value)
        {
            return Fail(400, "Invalid promotion dates.");
        }

        if (request.IsEnabled &&
            request.EndsAt.Value <= DateTimeOffset.UtcNow)
        {
            return Fail(
                400,
                "Cannot enable an expired promotion."
            );
        }

        if (request.DiscountPercent == 100 &&
            game.ReleaseStatus != GameReleaseStatus.Released)
        {
            return Fail(
                400,
                "Only released games can have free promotions."
            );
        }

        return null;
    }

    // MAPPING

    private static void ApplyData(
        GamePromotion promotion,
        GamePromotionRequest request)
    {
        promotion.Name = request.Name.Trim();

        promotion.DiscountPercent =
            request.DiscountPercent!.Value;

        promotion.StartsAt =
            request.StartsAt!.Value.ToUniversalTime();

        promotion.EndsAt =
            request.EndsAt!.Value.ToUniversalTime();

        promotion.IsEnabled = request.IsEnabled;
    }

    // PRICE CALCULATION

    // STATUS

    private static string GetStatus(
        GamePromotion promotion,
        DateTimeOffset now)
    {
        if (!promotion.IsEnabled)
        {
            return "disabled";
        }

        if (now < promotion.StartsAt)
        {
            return "scheduled";
        }

        if (now >= promotion.EndsAt)
        {
            return "expired";
        }

        return "active";
    }

    // SAVE

    private async Task<GamePromotionResult> SaveAsync(
        GamePromotion promotion,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new GamePromotionResult(
                true,
                statusCode,
                message,
                promotion.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "Promotion was changed by another operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState ==
                    PostgresErrorCodes.ForeignKeyViolation)
        {
            return Fail(
                409,
                "Related game no longer exists."
            );
        }
    }

    private static GamePromotionResult Fail(
        int statusCode,
        string message)
    {
        return new GamePromotionResult(
            false,
            statusCode,
            message
        );
    }
}
