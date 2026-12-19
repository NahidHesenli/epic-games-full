using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Categories;
using EpicGames.Application.DTOs.Games;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class GameService : IGameService
{
    private static readonly IReadOnlyDictionary<string, string> ReferenceGames = new Dictionary<string, string>
    {
        ["unreal-tournament"] = "https://www.epicgames.com/unrealtournament/",
        ["infinity-blade"] = "https://www.epicgames.com/infinityblade/en-US/game-info/infinity-blade-i",
        ["robo-recall"] = "https://www.epicgames.com/roborecall/en-US/home",
    };

    private readonly AppDbContext _context;

    public GameService(AppDbContext context)
    {
        _context = context;
    }

    

    public async Task<PagedResult<GameDto>> GetGamesAsync(
    GameQuery query,
    CancellationToken cancellationToken = default)
{
    var now = DateTimeOffset.UtcNow;

    IQueryable<Game> games = _context.Games
        .AsNoTracking()
        .Where(x => x.IsPublished && !x.IsArchived);

    // SEARCH

    var search = query.Search?.Trim().ToLowerInvariant() ?? "";

    if (search.Length > 0)
    {
        games = games.Where(x =>
            x.Title.ToLower().Contains(search) ||
            x.Description.ToLower().Contains(search)
        );
    }

    // CATEGORY

    if (!string.IsNullOrWhiteSpace(query.Category))
    {
        var category = query.Category
            .Trim()
            .ToLowerInvariant();

        games = games.Where(x =>
            x.GameCategories.Any(gc =>
                gc.Category.Slug == category
            )
        );
    }

    // PLATFORM

    if (!string.IsNullOrWhiteSpace(query.Platform))
    {
        var platform = query.Platform
            .Trim()
            .ToLowerInvariant();

        games = games.Where(x =>
            x.Platforms.Any(p => p.Slug == platform)
        );
    }

    // FEATURE

    if (!string.IsNullOrWhiteSpace(query.Feature))
    {
        var feature = query.Feature
            .Trim()
            .ToLowerInvariant();

        games = games.Where(x =>
            x.Features.Any(f => f.Slug == feature)
        );
    }

    // ACTIVE PROMOTION

    var pricing = games.Select(x => new
    {
        x.Id,
        x.Title,
        x.CreatedAt,
        x.BasePrice,
        x.ReleaseStatus,

        DiscountPercent = x.Promotions
            .Where(p =>
                x.BasePrice > 0 &&
                p.IsEnabled &&
                p.StartsAt <= now &&
                p.EndsAt > now &&
                (
                    p.DiscountPercent < 100 ||
                    x.ReleaseStatus ==
                        GameReleaseStatus.Released
                )
            )
            .Select(p => (int?)p.DiscountPercent)
            .Max() ?? 0,

        DiscountEndsAt = x.Promotions
            .Where(p =>
                x.BasePrice > 0 &&
                p.IsEnabled &&
                p.StartsAt <= now &&
                p.EndsAt > now &&
                (
                    p.DiscountPercent < 100 ||
                    x.ReleaseStatus ==
                        GameReleaseStatus.Released
                )
            )
            .OrderByDescending(p => p.DiscountPercent)
            .ThenByDescending(p => p.EndsAt)
            .ThenBy(p => p.Id)
            .Select(p => (DateTimeOffset?)p.EndsAt)
            .FirstOrDefault()
    });

    // EFFECTIVE PRICE

    var pricesInCents = pricing.Select(x => new
    {
        x.Id,
        x.Title,
        x.CreatedAt,
        x.BasePrice,
        x.ReleaseStatus,
        x.DiscountPercent,
        x.DiscountEndsAt,
        PriceInCents = x.BasePrice * (100 - x.DiscountPercent)
    });

    var pricedGames = pricesInCents.Select(x => new
    {
        x.Id,
        x.Title,
        x.CreatedAt,
        x.BasePrice,
        x.ReleaseStatus,
        x.DiscountPercent,
        x.DiscountEndsAt,

        // Keep filtering and sorting consistent with GamePricingCalculator.
        Price = x.PriceInCents > 0 && x.PriceInCents < 1
            ? 0.01m
            : Math.Floor(x.PriceInCents) / 100m
    });

    // FREE PROMOTIONS

    if (query.FreePromotionOnly)
    {
        pricedGames = pricedGames.Where(x =>
            x.BasePrice > 0 &&
            x.DiscountPercent == 100 &&
            x.ReleaseStatus ==
                GameReleaseStatus.Released
        );
    }

    if (query.DiscountedOnly)
    {
        pricedGames = pricedGames.Where(x => x.DiscountPercent > 0 && x.DiscountPercent < 100);
    }

    // PRICE FILTER

    if (query.MinPrice.HasValue)
    {
        pricedGames = pricedGames.Where(x =>
            x.Price >= query.MinPrice.Value
        );
    }

    if (query.MaxPrice.HasValue)
    {
        pricedGames = pricedGames.Where(x =>
            x.Price <= query.MaxPrice.Value
        );
    }

    if (query.MaxPrice == 0)
    {
        pricedGames = pricedGames.Where(x => x.ReleaseStatus == GameReleaseStatus.Released);
    }

    var totalCount = await pricedGames.CountAsync(
        cancellationToken
    );

    // SORTING

    pricedGames = query.Sort switch
    {
        "relevance" when search.Length > 0 => pricedGames
            .OrderByDescending(x => x.Title.ToLower() == search)
            .ThenByDescending(x => x.Title.ToLower().StartsWith(search))
            .ThenByDescending(x => x.Title.ToLower().Contains(search))
            .ThenBy(x => x.Title)
            .ThenBy(x => x.Id),

        "price-asc" => pricedGames
            .OrderBy(x => x.Price)
            .ThenBy(x => x.Id),

        "price-desc" => pricedGames
            .OrderByDescending(x => x.Price)
            .ThenBy(x => x.Id),

        "name-asc" => pricedGames
            .OrderBy(x => x.Title)
            .ThenBy(x => x.Id),

        "name-desc" => pricedGames
            .OrderByDescending(x => x.Title)
            .ThenBy(x => x.Id),

        _ => pricedGames
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
    };

    // PAGINATION

    var offset = ((long)query.Page - 1)
        * query.PageSize;

    if (offset >= totalCount)
    {
        return new PagedResult<GameDto>(
            Array.Empty<GameDto>(),
            totalCount,
            query.Page,
            query.PageSize
        );
    }

    var pageItems = await pricedGames
        .Skip((int)offset)
        .Take(query.PageSize)
        .ToListAsync(cancellationToken);

    var ids = pageItems
        .Select(x => x.Id)
        .ToArray();

    var entities = await _context.Games
        .AsNoTracking()
        .Where(x =>
            ids.Contains(x.Id) &&
            x.IsPublished &&
            !x.IsArchived
        )
        .Include(x => x.GameCategories)
            .ThenInclude(x => x.Category)
        .Include(x => x.Platforms)
        .Include(x => x.Features)
        .AsSplitQuery()
        .ToDictionaryAsync(
            x => x.Id,
            cancellationToken
        );

    var items = new List<GameDto>();

    foreach (var item in pageItems)
    {
        if (entities.TryGetValue(
            item.Id, out var game))
        {
            items.Add(
                MapGame(
                    game,
                    item.DiscountPercent,
                    item.DiscountEndsAt
                )
            );
        }
    }

    return new PagedResult<GameDto>(
        items,
        totalCount,
        query.Page,
        query.PageSize
    );
}

    public async Task<GameDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var game = await GetDetailsQuery()
            .FirstOrDefaultAsync(
                x => x.Id == id,
                cancellationToken
            );

        return game is null
            ? null
            : MapDetails(game);
    }

    public async Task<GameDetailsDto?> GetBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = slug
            .Trim()
            .ToLowerInvariant();

        ReferenceGames.TryGetValue(normalizedSlug, out var officialPageUrl);
        var game = await GetDetailsQuery(includeReference: officialPageUrl is not null)
            .FirstOrDefaultAsync(
                x => x.Slug == normalizedSlug,
                cancellationToken
            );

        return game is null
            ? null
            : MapDetails(game) with { OfficialPageUrl = officialPageUrl };
    }

    public async Task<IReadOnlyList<CategoryDto>>
        GetCategoriesAsync(
            CancellationToken cancellationToken = default)
    {
        return await _context.Categories
            .AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new CategoryDto(
                x.Id,
                x.Name,
                x.Slug,
                x.ImageUrl,
                x.GameCategories.Count(gc =>
    gc.Game.IsPublished && !gc.Game.IsArchived
)
            ))
            .ToListAsync(cancellationToken);
    }

    private IQueryable<Game> GetDetailsQuery(bool includeReference = false)
{
    var now = DateTimeOffset.UtcNow;

    return _context.Games
        .AsNoTracking()
        .Where(x => (x.IsPublished || includeReference) && !x.IsArchived)
        .Include(x => x.GameCategories)
            .ThenInclude(x => x.Category)
        .Include(x => x.Media)
        .Include(x => x.SystemRequirements)
        .Include(x => x.Platforms)
        .Include(x => x.Features)
        .Include(x => x.Promotions.Where(p =>
            p.IsEnabled &&
            p.StartsAt <= now &&
            p.EndsAt > now
        ))
        .AsSplitQuery();
}

    private static GameDto MapGame(
    Game game,
    int discountPercent = 0,
    DateTimeOffset? discountEndsAt = null)
{
    if (game.BasePrice <= 0)
    {
        discountPercent = 0;
        discountEndsAt = null;
    }

    if (discountPercent == 100 &&
        game.ReleaseStatus != GameReleaseStatus.Released)
    {
        discountPercent = 0;
        discountEndsAt = null;
    }

    var price = GamePricingCalculator.Create(
        game.BasePrice,
        game.ReleaseStatus,
        discountPercent,
        discountEndsAt
    );

    return new GameDto(
        game.Id,
        game.Title,
        game.Slug,
        game.Description,
        price.Price,
        game.CoverImage,
        game.BannerImage,

        game.ReleaseStatus switch
        {
            GameReleaseStatus.Released => "released",
            GameReleaseStatus.Upcoming => "upcoming",
            GameReleaseStatus.PrePurchase => "pre-purchase",
            _ => "unknown"
        },

        game.GameCategories
            .Select(x => x.Category.Name)
            .OrderBy(x => x)
            .ToList(),

        game.Platforms
            .Select(x => x.Slug)
            .OrderBy(x => x)
            .ToList(),

        game.Features
            .Select(x => x.Slug)
            .OrderBy(x => x)
            .ToList(),

        price.OriginalPrice,

        price.DiscountPercent,

        price.DiscountEndsAt,

        price.IsFreePromotion
    );
}

    private static GameDetailsDto MapDetails(Game game)
    {
        var promotion = game.Promotions
    .Where(x =>
        game.BasePrice > 0 &&
        (
            x.DiscountPercent < 100 ||
            game.ReleaseStatus ==
                GameReleaseStatus.Released
        )
    )
    .OrderByDescending(x => x.DiscountPercent)
    .ThenByDescending(x => x.EndsAt)
    .ThenBy(x => x.Id)
    .FirstOrDefault();
        return new GameDetailsDto(
            MapGame(
    game,
    promotion?.DiscountPercent ?? 0,
    promotion?.EndsAt
),
            game.About,
            game.Developer,
            game.Publisher,
            game.ReleaseDate,
            game.AgeRating,
            game.LogoImage,

            game.Media
                .OrderBy(x => x.DisplayOrder)
                .ThenBy(x => x.Id)
                .Select(x => new GameMediaDto(
                    x.Id,
                    x.Type.ToString().ToLowerInvariant(),
                    x.Url,
                    x.ThumbnailUrl,
                    x.DisplayOrder
                ))
                .ToList(),

            game.SystemRequirements
                .OrderBy(x => x.Type)
                .Select(x => new SystemRequirementDto(
                    x.Type.ToString().ToLowerInvariant(),
                    x.OS,
                    x.Processor,
                    x.Memory,
                    x.Graphics,
                    x.Storage,
                    x.DirectX,
                    x.AdditionalNotes
                ))
                .ToList()
        );
    }
}
