using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Homepage;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class HomepageService : IHomepageService
{
    private readonly AppDbContext _context;

    public HomepageService(AppDbContext context) => _context = context;

    public async Task<HomepageDto> GetAsync(bool preview = false, CancellationToken ct = default)
    {
        var now = DateTimeOffset.UtcNow;
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        var sectionsQuery = _context.HomepageSections.AsNoTracking();
        var slidesQuery = _context.HeroSlides.AsNoTracking();
        if (!preview)
        {
            sectionsQuery = sectionsQuery.Where(x => x.IsPublished &&
                (!x.VisibleFrom.HasValue || x.VisibleFrom <= now) &&
                (!x.VisibleUntil.HasValue || x.VisibleUntil > now));
            slidesQuery = slidesQuery.Where(x => x.IsPublished &&
                (!x.VisibleFrom.HasValue || x.VisibleFrom <= now) &&
                (!x.VisibleUntil.HasValue || x.VisibleUntil > now));
        }

        sectionsQuery = preview
    ? sectionsQuery.Include(x => x.Items)
    : sectionsQuery.Include(x => x.Items.Where(i =>
        i.Game.IsPublished &&
        !i.Game.IsArchived
    ));

var sections = await sectionsQuery
    .OrderBy(x => x.DisplayOrder)
    .ToListAsync(ct);
        var slides = await slidesQuery.OrderBy(x => x.DisplayOrder).ToListAsync(ct);

        var idsBySection = new Dictionary<int, IReadOnlyList<int>>();
        var paidSales = new Dictionary<int, long>();
        var automaticIds = new Dictionary<HomepageSectionType, IReadOnlyList<int>>();
        foreach (var section in sections)
        {
            IQueryable<Game> eligible = _context.Games.AsNoTracking()
                .Where(x => x.IsPublished && !x.IsArchived);
            IReadOnlyList<int> ids;
            if (section.Source == HomepageSectionSource.Manual)
            {
                ids = section.Items.OrderBy(x => x.DisplayOrder)
                    .Take(section.MaxItems).Select(x => x.GameId).ToArray();
            }
            else
            {
                if (!automaticIds.TryGetValue(section.SectionType, out var candidates))
                {
                    var queryLimit = sections.Where(x => x.Source == HomepageSectionSource.Automatic && x.SectionType == section.SectionType)
                        .Max(x => x.MaxItems);
                    candidates = section.SectionType switch
                    {
                    HomepageSectionType.TopSellers => await GetTopSellerIdsAsync(queryLimit, paidSales, ct),
                    HomepageSectionType.NewReleases => await eligible
                        .Where(x => x.ReleaseStatus == GameReleaseStatus.Released && x.ReleaseDate <= today)
                        .OrderByDescending(x => x.ReleaseDate).ThenByDescending(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct),
                    HomepageSectionType.ComingSoon => await eligible
                        .Where(x => x.ReleaseStatus != GameReleaseStatus.Released || x.ReleaseDate > today)
                        .OrderBy(x => x.ReleaseDate).ThenBy(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct),
                    HomepageSectionType.FreeGames => await eligible
                        .Where(x => x.ReleaseStatus == GameReleaseStatus.Released &&
                            (x.BasePrice == 0 || x.Promotions.Any(p =>
                                p.IsEnabled && p.DiscountPercent == 100 &&
                                p.StartsAt <= now && p.EndsAt > now)))
                        // Limited-time giveaways come first, then permanently free games.
                        .OrderBy(x => x.BasePrice == 0)
                        .ThenBy(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct),
                    HomepageSectionType.UpcomingFreeGames => await eligible
                        .Where(x => x.ReleaseStatus == GameReleaseStatus.Released && x.BasePrice > 0 &&
                            x.Promotions.Any(p => p.IsEnabled && p.DiscountPercent == 100 && p.StartsAt > now && p.EndsAt > p.StartsAt))
                        .OrderBy(x => x.Promotions.Where(p => p.IsEnabled && p.DiscountPercent == 100 && p.StartsAt > now)
                            .Min(p => p.StartsAt)).ThenBy(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct),
                    HomepageSectionType.DiscountedGames => await eligible
                        .Where(x => x.BasePrice > 0 && x.Promotions.Any(p => p.IsEnabled && p.DiscountPercent > 0 && p.DiscountPercent < 100 && p.StartsAt <= now && p.EndsAt > now))
                        .OrderByDescending(x => x.Promotions.Where(p => p.IsEnabled && p.DiscountPercent < 100 && p.StartsAt <= now && p.EndsAt > now)
                            .Max(p => p.DiscountPercent)).ThenByDescending(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct),
                    _ => await eligible.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
                        .Select(x => x.Id).Take(queryLimit).ToListAsync(ct)
                    };
                    automaticIds[section.SectionType] = candidates;
                }
                ids = candidates.Take(section.MaxItems).ToArray();
            }
            idsBySection[section.Id] = ids;
        }

        var allIds = idsBySection.Values.SelectMany(x => x)
            .Concat(slides.Where(x => x.GameId.HasValue).Select(x => x.GameId!.Value))
            .Distinct().ToArray();
        var games = await _context.Games.AsNoTracking()
            .Where(x => allIds.Contains(x.Id) && (preview || (x.IsPublished && !x.IsArchived)))
            .Include(x => x.Promotions).AsSplitQuery().ToDictionaryAsync(x => x.Id, ct);

        HomepageGameDto Map(Game game)
        {
            var active = game.Promotions.Where(p => p.IsEnabled && p.StartsAt <= now && p.EndsAt > now)
                .Where(p => p.DiscountPercent < 100 || game.ReleaseStatus == GameReleaseStatus.Released)
                .OrderByDescending(p => p.DiscountPercent).ThenByDescending(p => p.EndsAt).ThenBy(p => p.Id).FirstOrDefault();
            var upcoming = game.Promotions
    .Where(p =>
        game.BasePrice > 0 &&
        game.ReleaseStatus == GameReleaseStatus.Released &&
        p.IsEnabled &&
        p.DiscountPercent == 100 &&
        p.StartsAt > now
    )
    .OrderBy(p => p.StartsAt)
    .ThenBy(p => p.Id)
    .FirstOrDefault();
            var price = GamePricingCalculator.Create(game.BasePrice, game.ReleaseStatus,
                active?.DiscountPercent ?? 0, active?.EndsAt);
            return new HomepageGameDto(
    game.Id,
    game.Slug,
    game.Title,
    game.Description,
    game.ReleaseStatus.ToString(),
    game.ReleaseDate,
    game.CoverImage,
    game.BannerImage,
    price.Price,
    price.OriginalPrice,
    price.DiscountPercent,

    price.DiscountPercent > 0
        ? active?.StartsAt : null,

    price.DiscountPercent > 0
        ? active?.EndsAt : null,

    paidSales.GetValueOrDefault(game.Id),

    game.BasePrice == 0,

    upcoming?.StartsAt,
    upcoming?.EndsAt
);
        }

        var sectionDtos = sections.Select(section => new HomepageSectionDto(
            section.Id, section.Title, section.Slug, section.SectionType, section.Source,
            section.DisplayOrder, section.MaxItems, section.IsPublished, section.VisibleFrom, section.VisibleUntil,
            idsBySection[section.Id].Where(games.ContainsKey).Select(id => Map(games[id])).ToArray())).ToArray();
        var slideDtos = slides.Where(x => !x.GameId.HasValue || games.ContainsKey(x.GameId.Value))
            .Select(x => new HeroSlideDto(x.Id, x.Title, x.Description, x.ImageUrl, x.ButtonText,
                x.DisplayOrder, x.IsPublished, x.VisibleFrom, x.VisibleUntil,
                x.GameId.HasValue ? Map(games[x.GameId.Value]) : null)).ToArray();
        return new HomepageDto(now, slideDtos, sectionDtos);
    }

    private async Task<IReadOnlyList<int>> GetTopSellerIdsAsync(
        int limit, Dictionary<int, long> paidSales, CancellationToken ct)
    {
        var rows = await _context.OrderItems.AsNoTracking()
            .Where(x => x.Order.Status == OrderStatus.Completed && x.FinalPrice > 0 &&
                x.Game.IsPublished && !x.Game.IsArchived)
            .GroupBy(x => x.GameId)
            .Select(x => new { GameId = x.Key, Count = x.LongCount() })
            .OrderByDescending(x => x.Count).ThenBy(x => x.GameId)
            .Take(limit).ToListAsync(ct);
        foreach (var row in rows) paidSales[row.GameId] = row.Count;
        return rows.Select(x => x.GameId).ToArray();
    }
}
