using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class AdminGameService : IAdminGameService
{
    private readonly AppDbContext _context;

    public AdminGameService(AppDbContext context)
    {
        _context = context;
    }

    // GET ALL GAMES

    public async Task<PagedResult<AdminGameDto>> GetAllAsync(
        string? search,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        var query = _context.Games.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var keyword = search.Trim().ToLowerInvariant();

            query = query.Where(x =>
                x.Title.ToLower().Contains(keyword) ||
                x.Slug.Contains(keyword)
            );
        }

        var totalCount = await query.CountAsync(ct);

        var offset = ((long)page - 1) * pageSize;

        if (offset >= totalCount)
        {
            return new PagedResult<AdminGameDto>(
                Array.Empty<AdminGameDto>(),
                totalCount,
                page,
                pageSize
            );
        }

        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((int)offset)
            .Take(pageSize)
            .Select(x => new AdminGameDto(
                x.Id,
                x.Title,
                x.Slug,
                x.BasePrice,
                x.CoverImage,
                x.IsPublished,
                x.IsArchived,
                x.CreatedAt,
                x.UpdatedAt
            ))
            .ToListAsync(ct);

        return new PagedResult<AdminGameDto>(
            items,
            totalCount,
            page,
            pageSize
        );
    }

    // GET BY ID

    public async Task<AdminGameDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .AsNoTracking()
            .Include(x => x.GameCategories)
            .Include(x => x.Media)
            .Include(x => x.SystemRequirements)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (game is null)
        {
            return null;
        }

        return new AdminGameDetailsDto(
            game.Id,
            game.IsPublished,
            game.IsArchived,
            game.ArchivedAt,
            MapGame(game)
        );
    }

    // CREATE GAME

    public async Task<AdminGameResult> CreateAsync(
        GameWriteRequest request,
        CancellationToken ct = default)
    {
        var validation = await ValidateAsync(
            request, null, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        var game = new Game
        {
            IsPublished = false,
            IsArchived = false,
            CreatedAt = DateTimeOffset.UtcNow
        };

        ApplyGameData(game, request);

        _context.Games.Add(game);

        UpdateRelations(game, request);

        return await SaveAsync(
            game,
            201,
            "Game created successfully.",
            ct
        );
    }

    // UPDATE GAME

    public async Task<AdminGameResult> UpdateAsync(
        int id,
        GameWriteRequest request,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .Include(x => x.GameCategories)
            .Include(x => x.Media)
            .Include(x => x.SystemRequirements)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        if (game.IsArchived)
        {
            return Fail(
                409,
                "Restore the game before editing it."
            );
        }

        var validation = await ValidateAsync(
            request, id, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        ApplyGameData(game, request);

        UpdateRelations(game, request);

        game.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            game,
            200,
            "Game updated successfully.",
            ct
        );
    }

    // ARCHIVE GAME

    public async Task<AdminGameResult> ArchiveAsync(
        int id,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        if (game.IsArchived)
        {
            return new AdminGameResult(
                true, 200, "Game is already archived.", id
            );
        }

        game.IsPublished = false;
        game.IsArchived = true;
        game.ArchivedAt = DateTimeOffset.UtcNow;
        game.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            game,
            200,
            "Game archived successfully.",
            ct
        );
    }

    // PUBLISH / UNPUBLISH

    public async Task<AdminGameResult> SetPublishedAsync(
        int id,
        bool published,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        if (game.IsArchived)
        {
            return Fail(
                409,
                "Archived games must be restored first."
            );
        }

        game.IsPublished = published;
        game.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            game,
            200,
            published
                ? "Game published successfully."
                : "Game unpublished successfully.",
            ct
        );
    }

    // RESTORE GAME

    public async Task<AdminGameResult> RestoreAsync(
        int id,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (game is null)
        {
            return Fail(404, "Game not found.");
        }

        if (!game.IsArchived)
        {
            return new AdminGameResult(
                true, 200, "Game is not archived.", id
            );
        }

        game.IsArchived = false;
        game.IsPublished = false;
        game.ArchivedAt = null;
        game.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            game,
            200,
            "Game restored as draft.",
            ct
        );
    }

    // VALIDATION

    private async Task<AdminGameResult?> ValidateAsync(
        GameWriteRequest request,
        int? gameId,
        CancellationToken ct)
    {
        if (request.CategoryIds is null ||
            request.Media is null ||
            request.Requirements is null)
        {
            return Fail(
                400,
                "Related collections cannot be null."
            );
        }

        if (request.Media.Any(x => x is null) ||
            request.Requirements.Any(x => x is null))
        {
            return Fail(
                400,
                "Invalid collection item."
            );
        }

        if (decimal.Round(request.BasePrice, 2)
            != request.BasePrice)
        {
            return Fail(
                400,
                "Price must have at most two decimal places."
            );
        }

        var slugExists = await _context.Games
            .AnyAsync(x =>
                x.Slug == request.Slug &&
                (!gameId.HasValue || x.Id != gameId.Value),
                ct
            );

        if (slugExists)
        {
            return Fail(409, "This slug already exists.");
        }

        var categoryIds = request.CategoryIds
            .Distinct()
            .ToArray();

        var categoryCount = await _context.Categories
            .CountAsync(x =>
                categoryIds.Contains(x.Id),
                ct
            );

        if (categoryCount != categoryIds.Length)
        {
            return Fail(
                400,
                "One or more categories do not exist."
            );
        }

        if (request.Requirements
            .GroupBy(x => x.Type)
            .Any(x => x.Count() > 1))
        {
            return Fail(
                400,
                "Duplicate system requirement type."
            );
        }

        if (request.Media
            .GroupBy(x => x.DisplayOrder)
            .Any(x => x.Count() > 1))
        {
            return Fail(
                400,
                "Media display orders must be unique."
            );
        }

        if (!IsValidMediaUrl(request.CoverImage) ||
            !IsValidMediaUrl(request.BannerImage) ||
            !IsValidMediaUrl(request.LogoImage) ||
            request.Media.Any(x =>
                !IsValidMediaUrl(x.Url) ||
                !IsValidMediaUrl(x.ThumbnailUrl)))
        {
            return Fail(400, "Invalid media URL.");
        }

        return null;
    }

    private static bool IsValidMediaUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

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
        ) && uri.Scheme == Uri.UriSchemeHttps;
    }

    // MAPPING BASIC PROPERTIES

    private static void ApplyGameData(
        Game game,
        GameWriteRequest request)
    {
        game.Title = request.Title.Trim();
        game.Slug = request.Slug;
        game.Description = request.Description.Trim();
        game.About = request.About.Trim();
        game.BasePrice = request.BasePrice;
        game.Developer = request.Developer.Trim();
        game.Publisher = request.Publisher.Trim();
        game.ReleaseDate = request.ReleaseDate;
        game.AgeRating = request.AgeRating;
        game.CoverImage = request.CoverImage;
        game.BannerImage = request.BannerImage;
        game.LogoImage = request.LogoImage;

        game.ReleaseStatus = request.ReleaseStatus switch
        {
            "released" => GameReleaseStatus.Released,
            "upcoming" => GameReleaseStatus.Upcoming,
            "pre-purchase" => GameReleaseStatus.PrePurchase,

            _ => throw new InvalidOperationException(
                "Invalid release status."
            )
        };
    }

    // UPDATE RELATIONSHIPS

    private void UpdateRelations(
        Game game,
        GameWriteRequest request)
    {
        // Categories

        var categoryIds = request.CategoryIds
            .Distinct()
            .ToHashSet();

        var removedCategories = game.GameCategories
            .Where(x =>
                !categoryIds.Contains(x.CategoryId)
            )
            .ToList();

        foreach (var item in removedCategories)
        {
            _context.GameCategories.Remove(item);
            game.GameCategories.Remove(item);
        }

        var existingIds = game.GameCategories
            .Select(x => x.CategoryId)
            .ToHashSet();

        foreach (var categoryId in categoryIds)
        {
            if (!existingIds.Contains(categoryId))
            {
                game.GameCategories.Add(new GameCategory
                {
                    Game = game,
                    CategoryId = categoryId
                });
            }
        }

        // Media

        _context.GameMedia.RemoveRange(
            game.Media.ToList()
        );

        game.Media.Clear();

        foreach (var item in request.Media)
        {
            game.Media.Add(new GameMedia
            {
                Game = game,

                Type = item.Type == "video"
                    ? MediaType.Video
                    : MediaType.Image,

                Url = item.Url,
                ThumbnailUrl = item.ThumbnailUrl,
                DisplayOrder = item.DisplayOrder
            });
        }

        // System Requirements

        var requestedTypes = request.Requirements
            .Select(x => ParseRequirementType(x.Type))
            .ToHashSet();

        var removedRequirements = game.SystemRequirements
            .Where(x => !requestedTypes.Contains(x.Type))
            .ToList();

        foreach (var item in removedRequirements)
        {
            _context.SystemRequirements.Remove(item);
            game.SystemRequirements.Remove(item);
        }

        foreach (var item in request.Requirements)
        {
            var type = ParseRequirementType(item.Type);

            var requirement = game.SystemRequirements
                .FirstOrDefault(x => x.Type == type);

            if (requirement is null)
            {
                requirement = new SystemRequirement
                {
                    Game = game,
                    Type = type
                };

                game.SystemRequirements.Add(requirement);
            }

            requirement.OS = item.OS;
            requirement.Processor = item.Processor;
            requirement.Memory = item.Memory;
            requirement.Graphics = item.Graphics;
            requirement.Storage = item.Storage;
            requirement.DirectX = item.DirectX;

            requirement.AdditionalNotes =
                item.AdditionalNotes;

            requirement.UpdatedAt = DateTimeOffset.UtcNow;
        }
    }

    private static RequirementType ParseRequirementType(
        string type)
    {
        return type == "minimum"
            ? RequirementType.Minimum
            : RequirementType.Recommended;
    }

    // MAP ENTITY TO EDIT DTO

    private static GameWriteRequest MapGame(Game game)
    {
        return new GameWriteRequest
        {
            Title = game.Title,
            Slug = game.Slug,
            Description = game.Description,
            About = game.About,
            BasePrice = game.BasePrice,
            Developer = game.Developer,
            Publisher = game.Publisher,
            ReleaseDate = game.ReleaseDate,
            AgeRating = game.AgeRating,
            CoverImage = game.CoverImage,
            BannerImage = game.BannerImage,
            LogoImage = game.LogoImage,

            ReleaseStatus = game.ReleaseStatus switch
            {
                GameReleaseStatus.Released => "released",
                GameReleaseStatus.Upcoming => "upcoming",
                GameReleaseStatus.PrePurchase => "pre-purchase",
                _ => "unknown"
            },

            CategoryIds = game.GameCategories
                .Select(x => x.CategoryId)
                .ToList(),

            Media = game.Media
                .OrderBy(x => x.DisplayOrder)
                .Select(x => new GameMediaRequest
                {
                    Type = x.Type.ToString().ToLowerInvariant(),
                    Url = x.Url,
                    ThumbnailUrl = x.ThumbnailUrl,
                    DisplayOrder = x.DisplayOrder
                })
                .ToList(),

            Requirements = game.SystemRequirements
                .OrderBy(x => x.Type)
                .Select(x => new SystemRequirementRequest
                {
                    Type = x.Type.ToString().ToLowerInvariant(),
                    OS = x.OS,
                    Processor = x.Processor,
                    Memory = x.Memory,
                    Graphics = x.Graphics,
                    Storage = x.Storage,
                    DirectX = x.DirectX,
                    AdditionalNotes = x.AdditionalNotes
                })
                .ToList()
        };
    }

    // SAVE CHANGES

    private async Task<AdminGameResult> SaveAsync(
        Game game,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new AdminGameResult(
                true,
                statusCode,
                message,
                game.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "The game was changed by another operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  (pg.SqlState == PostgresErrorCodes.UniqueViolation ||
                   pg.SqlState == PostgresErrorCodes.ForeignKeyViolation))
        {
            return Fail(
                409,
                "The operation conflicts with existing data."
            );
        }
    }

    private static AdminGameResult Fail(
        int statusCode,
        string message)
    {
        return new AdminGameResult(
            false,
            statusCode,
            message
        );
    }
}