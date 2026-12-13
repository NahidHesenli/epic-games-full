using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class CatalogFacetService : ICatalogFacetService
{
    private readonly AppDbContext _context;

    public CatalogFacetService(AppDbContext context)
    {
        _context = context;
    }

    // PUBLIC METHODS

    public Task<IReadOnlyList<CatalogFacetDto>> GetAllAsync(
        CatalogFacetKind kind,
        CancellationToken ct = default)
    {
        return kind switch
        {
            CatalogFacetKind.Platform =>
                GetAllInternalAsync(_context.Platforms, ct),

            CatalogFacetKind.Feature =>
                GetAllInternalAsync(_context.Features, ct),

            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        };
    }

    public Task<CatalogFacetResult> CreateAsync(
        CatalogFacetKind kind,
        CatalogFacetRequest request,
        CancellationToken ct = default)
    {
        return kind switch
        {
            CatalogFacetKind.Platform =>
                CreateInternalAsync(_context.Platforms, request, ct),

            CatalogFacetKind.Feature =>
                CreateInternalAsync(_context.Features, request, ct),

            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        };
    }

    public Task<CatalogFacetResult> UpdateAsync(
        CatalogFacetKind kind,
        int id,
        CatalogFacetRequest request,
        CancellationToken ct = default)
    {
        return kind switch
        {
            CatalogFacetKind.Platform =>
                UpdateInternalAsync(_context.Platforms, id, request, ct),

            CatalogFacetKind.Feature =>
                UpdateInternalAsync(_context.Features, id, request, ct),

            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        };
    }

    public Task<CatalogFacetResult> DeleteAsync(
        CatalogFacetKind kind,
        int id,
        CancellationToken ct = default)
    {
        return kind switch
        {
            CatalogFacetKind.Platform =>
                DeleteInternalAsync(_context.Platforms, id, ct),

            CatalogFacetKind.Feature =>
                DeleteInternalAsync(_context.Features, id, ct),

            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        };
    }

    // GENERIC GET ALL

    private async Task<IReadOnlyList<CatalogFacetDto>>
        GetAllInternalAsync<T>(
            DbSet<T> entities,
            CancellationToken ct)
        where T : BaseEntity, ICatalogFacet
    {
        return await entities
            .AsNoTracking()
            .OrderBy(x => EF.Property<string>(x, "Name"))
            .Select(x => new CatalogFacetDto(
                x.Id,
                EF.Property<string>(x, "Name"),
                EF.Property<string>(x, "Slug")
            ))
            .ToListAsync(ct);
    }

    // GENERIC CREATE

    private async Task<CatalogFacetResult>
        CreateInternalAsync<T>(
            DbSet<T> entities,
            CatalogFacetRequest request,
            CancellationToken ct)
        where T : BaseEntity, ICatalogFacet, new()
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Fail(400, "Name is required.");
        }

        var exists = await entities.AnyAsync(
            x => EF.Property<string>(x, "Slug")
                == request.Slug,
            ct
        );

        if (exists)
        {
            return Fail(409, "Slug already exists.");
        }

        var entity = new T
        {
            Name = request.Name.Trim(),
            Slug = request.Slug,
            CreatedAt = DateTimeOffset.UtcNow
        };

        entities.Add(entity);

        return await SaveAsync(
            entity, 201, "Created successfully.", ct
        );
    }

    // GENERIC UPDATE

    private async Task<CatalogFacetResult>
        UpdateInternalAsync<T>(
            DbSet<T> entities,
            int id,
            CatalogFacetRequest request,
            CancellationToken ct)
        where T : BaseEntity, ICatalogFacet
    {
        var entity = await entities
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (entity is null)
        {
            return Fail(404, "Item not found.");
        }

        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Fail(400, "Name is required.");
        }

        var exists = await entities.AnyAsync(
            x => EF.Property<string>(x, "Slug")
                == request.Slug && x.Id != id,
            ct
        );

        if (exists)
        {
            return Fail(409, "Slug already exists.");
        }

        entity.Name = request.Name.Trim();
        entity.Slug = request.Slug;
        entity.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            entity, 200, "Updated successfully.", ct
        );
    }

    // GENERIC DELETE

    private async Task<CatalogFacetResult>
    DeleteInternalAsync<T>(
        DbSet<T> entities,
        int id,
        CancellationToken ct)
    where T : BaseEntity, ICatalogFacet
{
    var entity = await entities
        .FirstOrDefaultAsync(x => x.Id == id, ct);

    if (entity is null)
    {
        return Fail(404, "Item not found.");
    }

    if (typeof(T) == typeof(Platform))
    {
        var isUsed = await _context.Games
            .AnyAsync(g =>
                g.Platforms.Any(p => p.Id == id), ct);

        if (isUsed)
        {
            return Fail(
                409,
                "Bu platforma oyuna bağlı olduğu üçün silinə bilməz."
            );
        }
    }

    if (typeof(T) == typeof(Feature))
    {
        var isUsed = await _context.Games
            .AnyAsync(g =>
                g.Features.Any(f => f.Id == id), ct);

        if (isUsed)
        {
            return Fail(
                409,
                "Bu xüsusiyyət oyuna bağlı olduğu üçün silinə bilməz."
            );
        }
    }

    entities.Remove(entity);

    return await SaveAsync(
        entity, 200, "Deleted successfully.", ct
    );
}

    // GET GAME PLATFORMS AND FEATURES

    public async Task<GameFacetsDto?> GetGameFacetsAsync(
        int gameId,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .AsNoTracking()
            .Include(x => x.Platforms)
            .Include(x => x.Features)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == gameId, ct);

        if (game is null)
        {
            return null;
        }

        return new GameFacetsDto(
            game.Platforms.Select(x => x.Id).ToList(),
            game.Features.Select(x => x.Id).ToList()
        );
    }

    // UPDATE GAME PLATFORMS AND FEATURES

    public async Task<CatalogFacetResult> UpdateGameFacetsAsync(
        int gameId,
        GameFacetsRequest request,
        CancellationToken ct = default)
    {
        var game = await _context.Games
            .Include(x => x.Platforms)
            .Include(x => x.Features)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == gameId, ct);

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

        if (request.PlatformIds is null ||
            request.FeatureIds is null)
        {
            return Fail(400, "Collections cannot be null.");
        }

        var platformIds = request.PlatformIds
            .Distinct()
            .ToArray();

        var featureIds = request.FeatureIds
            .Distinct()
            .ToArray();

        var platforms = await _context.Platforms
            .Where(x => platformIds.Contains(x.Id))
            .ToListAsync(ct);

        var features = await _context.Features
            .Where(x => featureIds.Contains(x.Id))
            .ToListAsync(ct);

        if (platforms.Count != platformIds.Length)
        {
            return Fail(
                400,
                "One or more platforms do not exist."
            );
        }

        if (features.Count != featureIds.Length)
        {
            return Fail(
                400,
                "One or more features do not exist."
            );
        }

        // Remove unnecessary platforms

        foreach (var item in game.Platforms
            .Where(x => !platformIds.Contains(x.Id))
            .ToList())
        {
            game.Platforms.Remove(item);
        }

        // Add new platforms

        foreach (var item in platforms)
        {
            if (!game.Platforms.Any(x => x.Id == item.Id))
            {
                game.Platforms.Add(item);
            }
        }

        // Remove unnecessary features

        foreach (var item in game.Features
            .Where(x => !featureIds.Contains(x.Id))
            .ToList())
        {
            game.Features.Remove(item);
        }

        // Add new features

        foreach (var item in features)
        {
            if (!game.Features.Any(x => x.Id == item.Id))
            {
                game.Features.Add(item);
            }
        }

        game.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            game,
            200,
            "Game platforms and features updated.",
            ct
        );
    }

    // SAVE

    private async Task<CatalogFacetResult> SaveAsync(
        BaseEntity entity,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new CatalogFacetResult(
                true,
                statusCode,
                message,
                entity.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "Data was changed by another operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Fail(
                409,
                "Duplicate data already exists."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.ForeignKeyViolation)
        {
            return Fail(
                409,
                "Operation conflicts with existing game relationships."
            );
        }
    }

    private static CatalogFacetResult Fail(
        int statusCode,
        string message)
    {
        return new CatalogFacetResult(
            false,
            statusCode,
            message
        );
    }
}