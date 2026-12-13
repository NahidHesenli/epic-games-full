using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class GameOfferService : IGameOfferService
{
    private readonly AppDbContext _context;

    public GameOfferService(AppDbContext context)
    {
        _context = context;
    }

    // PUBLIC OFFERS

    public async Task<IReadOnlyList<GameOfferDto>?>
        GetPublicAsync(
            string slug,
            CancellationToken ct = default)
    {
        var normalizedSlug =
            slug.Trim().ToLowerInvariant();

        var gameId = await _context.Games
            .AsNoTracking()
            .Where(x =>
                x.Slug == normalizedSlug &&
                x.IsPublished &&
                !x.IsArchived
            )
            .Select(x => (int?)x.Id)
            .FirstOrDefaultAsync(ct);

        if (gameId is null)
        {
            return null;
        }

        var offers = await _context.GameOffers
            .AsNoTracking()
            .Include(x => x.IncludedDlcs)
            .Where(x =>
                x.GameId == gameId.Value &&
                x.IsPublished &&
                x.Game.IsPublished &&
                !x.Game.IsArchived
            )
            .OrderBy(x => x.Type)
            .ThenBy(x => x.DisplayOrder)
            .ThenBy(x => x.Id)
            .ToListAsync(ct);

        return offers.Select(MapOffer).ToList();
    }

    // ADMIN OFFERS

    public async Task<IReadOnlyList<GameOfferDto>?>
        GetAdminAsync(
            int gameId,
            CancellationToken ct = default)
    {
        var exists = await _context.Games
            .AnyAsync(x => x.Id == gameId, ct);

        if (!exists)
        {
            return null;
        }

        var offers = await _context.GameOffers
            .AsNoTracking()
            .Include(x => x.IncludedDlcs)
            .Where(x => x.GameId == gameId)
            .OrderBy(x => x.Type)
            .ThenBy(x => x.DisplayOrder)
            .ThenBy(x => x.Id)
            .ToListAsync(ct);

        return offers.Select(MapOffer).ToList();
    }

    // CREATE OFFER

    public async Task<GameOfferResult> CreateAsync(
        int gameId,
        GameOfferWriteRequest request,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .FirstOrDefaultAsync(
                x => x.Id == gameId, ct
            );

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        if (game.IsArchived)
        {
            return Fail(
                409,
                "Restore the game before adding offers."
            );
        }

        var validation = await ValidateAsync(
            gameId, null, request, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        var offer = new GameOffer
        {
            GameId = gameId,

            Type = ParseType(request.Type),

            IsPublished = false,

            CreatedAt = DateTimeOffset.UtcNow
        };

        ApplyData(offer, request);

        _context.GameOffers.Add(offer);

        return await SaveAsync(
            offer,
            201,
            "Offer created successfully.",
            ct
        );
    }

    // UPDATE OFFER

    public async Task<GameOfferResult> UpdateAsync(
        int gameId,
        int offerId,
        GameOfferWriteRequest request,
        CancellationToken ct = default)
    {
        var offer = await _context.GameOffers
            .Include(x => x.Game)
            .FirstOrDefaultAsync(x =>
                x.Id == offerId &&
                x.GameId == gameId,
                ct
            );

        if (offer is null)
        {
            return Fail(404, "Offer not found.");
        }

        if (offer.Game.IsArchived)
        {
            return Fail(
                409,
                "Restore the game before editing offers."
            );
        }

        var validation = await ValidateAsync(
            gameId, offerId, request, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        if (offer.Type != ParseType(request.Type))
        {
            return Fail(
                409,
                "Offer type cannot be changed."
            );
        }

        ApplyData(offer, request);

        offer.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            offer,
            200,
            "Offer updated successfully.",
            ct
        );
    }

    // PUBLISH / UNPUBLISH

    public async Task<GameOfferResult> SetPublishedAsync(
        int gameId,
        int offerId,
        bool published,
        CancellationToken ct = default)
    {
        var offer = await _context.GameOffers
            .Include(x => x.Game)
            .FirstOrDefaultAsync(x =>
                x.Id == offerId &&
                x.GameId == gameId,
                ct
            );

        if (offer is null)
        {
            return Fail(404, "Offer not found.");
        }

        if (published && offer.Game.IsArchived)
        {
            return Fail(
                409,
                "Cannot publish an offer for an archived game."
            );
        }

        offer.IsPublished = published;

        offer.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            offer,
            200,
            published
                ? "Offer published successfully."
                : "Offer unpublished successfully.",
            ct
        );
    }

    public async Task<GameOfferResult> UpdateIncludedDlcsAsync(
        int gameId,
        int editionOfferId,
        EditionIncludedDlcsRequest request,
        CancellationToken ct = default)
    {
        var edition = await _context.GameOffers
            .Include(x => x.IncludedDlcs)
            .FirstOrDefaultAsync(x =>
                x.Id == editionOfferId &&
                x.GameId == gameId,
                ct
            );

        if (edition is null)
        {
            return Fail(404, "Edition not found.");
        }

        if (edition.Type != GameOfferType.Edition)
        {
            return Fail(409, "Only editions can include DLC products.");
        }

        var requestedIds = request.DlcOfferIds.Distinct().ToArray();

        if (requestedIds.Length != request.DlcOfferIds.Count)
        {
            return Fail(400, "DLC identifiers must be unique.");
        }

        var validDlcIds = await _context.GameOffers
            .AsNoTracking()
            .Where(x =>
                requestedIds.Contains(x.Id) &&
                x.GameId == gameId &&
                x.Type == GameOfferType.DLC
            )
            .Select(x => x.Id)
            .ToListAsync(ct);

        if (validDlcIds.Count != requestedIds.Length)
        {
            return Fail(
                400,
                "Every included product must be a DLC from the same game."
            );
        }

        var requestedSet = validDlcIds.ToHashSet();
        var removed = edition.IncludedDlcs
            .Where(x => !requestedSet.Contains(x.DlcOfferId))
            .ToList();

        _context.EditionIncludedDlcs.RemoveRange(removed);

        var existingIds = edition.IncludedDlcs
            .Select(x => x.DlcOfferId)
            .ToHashSet();

        foreach (var dlcId in validDlcIds.Where(x => !existingIds.Contains(x)))
        {
            _context.EditionIncludedDlcs.Add(new EditionIncludedDlc
            {
                EditionOfferId = editionOfferId,
                DlcOfferId = dlcId,
                GameId = gameId,
                CreatedAt = DateTimeOffset.UtcNow
            });
        }

        edition.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            edition,
            200,
            "Edition DLC contents updated successfully.",
            ct
        );
    }

    // VALIDATION

    private async Task<GameOfferResult?> ValidateAsync(
        int gameId,
        int? offerId,
        GameOfferWriteRequest request,
        CancellationToken ct)
    {
        if (request.Price is not decimal price ||
            price < 0 ||
            price > 999999.99m ||
            decimal.Round(price, 2) != price)
        {
            return Fail(400, "Invalid price.");
        }

        if (request.Type != "edition" &&
            request.Type != "dlc")
        {
            return Fail(400, "Invalid offer type.");
        }

        var exists = await _context.GameOffers
            .AnyAsync(x =>
                x.GameId == gameId &&
                x.Slug == request.Slug &&
                (!offerId.HasValue ||
                    x.Id != offerId.Value),
                ct
            );

        if (exists)
        {
            return Fail(
                409,
                "Offer slug already exists for this game."
            );
        }

        if (!IsValidImageUrl(request.ImageUrl))
        {
            return Fail(400, "Invalid image URL.");
        }

        return null;
    }

    // APPLY DATA

    private static void ApplyData(
        GameOffer offer,
        GameOfferWriteRequest request)
    {
        offer.Title = request.Title.Trim();

        offer.Slug = request.Slug;

        offer.Description = request.Description.Trim();

        offer.Price = request.Price!.Value;

        offer.ImageUrl =
            string.IsNullOrWhiteSpace(request.ImageUrl)
                ? null
                : request.ImageUrl.Trim();

        offer.DisplayOrder = request.DisplayOrder;
    }

    // TYPE MAPPING

    private static GameOfferType ParseType(string type)
    {
        return type switch
        {
            "edition" => GameOfferType.Edition,

            "dlc" => GameOfferType.DLC,

            _ => throw new InvalidOperationException(
                "Invalid offer type."
            )
        };
    }

    // IMAGE VALIDATION

    private static bool IsValidImageUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        value = value.Trim();

        if ((value.StartsWith("/images/") ||
     value.StartsWith("/uploads/")) &&
    !value.Contains('\\') &&
    !value.Contains(".."))
{
    return true;
}

        return Uri.TryCreate(
            value,
            UriKind.Absolute,
            out var uri
        )
        && uri.Scheme == Uri.UriSchemeHttps
        && !string.IsNullOrWhiteSpace(uri.Host);
    }

    // DTO MAPPING

    private static GameOfferDto MapOffer(GameOffer offer)
    {
        return new GameOfferDto(
            offer.Id,
            offer.GameId,
            offer.Title,
            offer.Slug,
            offer.Description,
            offer.Type == GameOfferType.Edition
                ? "edition"
                : "dlc",
            offer.Price,
            offer.ImageUrl,
            offer.Type == GameOfferType.Edition,
            offer.Type == GameOfferType.DLC,
            offer.IsPublished,
            offer.DisplayOrder,
            offer.IncludedDlcs
                .Select(x => x.DlcOfferId)
                .OrderBy(x => x)
                .ToArray()
        );
    }

    // SAVE

    private async Task<GameOfferResult> SaveAsync(
        GameOffer offer,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new GameOfferResult(
                true,
                statusCode,
                message,
                offer.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "Offer was changed by another operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  (pg.SqlState ==
                    PostgresErrorCodes.UniqueViolation ||
                   pg.SqlState ==
                    PostgresErrorCodes.ForeignKeyViolation))
        {
            return Fail(
                409,
                "Operation conflicts with existing data."
            );
        }
    }

    private static GameOfferResult Fail(
        int statusCode,
        string message)
    {
        return new GameOfferResult(
            false,
            statusCode,
            message
        );
    }
}
