using System.Text.Json;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Persistence.Seeders;

public static class StoreCatalogSeeder
{
    public static async Task SeedAsync(AppDbContext context, string path, CancellationToken ct = default)
    {
        await using var input = File.OpenRead(path);
        var catalog = await JsonSerializer.DeserializeAsync<Catalog>(input, new JsonSerializerOptions(JsonSerializerDefaults.Web), ct)
            ?? throw new InvalidDataException("Store catalog is empty.");

        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        await context.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(572104286)", ct);

        var slugs = catalog.Games.Select(x => x.Slug).Concat(catalog.Updates.Select(x => x.Slug)).ToArray();
        var games = await context.Games.Where(game => slugs.Contains(game.Slug))
            .Include(game => game.Media).Include(game => game.Offers).ThenInclude(offer => offer.IncludedDlcs)
            .Include(game => game.Promotions).AsSplitQuery().ToDictionaryAsync(game => game.Slug, ct);
        var categories = await context.Categories.ToDictionaryAsync(x => x.Slug, ct);
        var features = await context.Features.ToDictionaryAsync(x => x.Slug, ct);
        var platforms = await context.Platforms.ToDictionaryAsync(x => x.Slug, ct);
        var now = DateTimeOffset.UtcNow;

        var created = 0;
        foreach (var row in catalog.Games)
        {
            if (!games.TryGetValue(row.Slug, out var game))
            {
                game = new Game
                {
                    Slug = row.Slug, Title = row.Title, Description = row.Description, About = row.About,
                    BasePrice = row.Price, Developer = row.Developer, Publisher = row.Publisher,
                    ReleaseDate = row.ReleaseDate, CoverImage = row.Cover, BannerImage = row.Banner, LogoImage = row.Logo,
                    ReleaseStatus = row.ReleaseStatus ?? GameReleaseStatus.Released, IsPublished = row.Publish ?? true,
                };
                foreach (var genre in row.Genres)
                {
                    if (!categories.TryGetValue(genre, out var category))
                    {
                        category = new Category { Name = FacetName(genre), Slug = genre };
                        categories.Add(genre, category);
                    }

                    game.GameCategories.Add(new GameCategory { Category = category });
                }
                foreach (var slug in row.Features)
                {
                    if (features.TryGetValue(slug, out var feature)) game.Features.Add(feature);
                }
                foreach (var slug in row.Platforms)
                {
                    if (!platforms.TryGetValue(slug, out var platform))
                    {
                        platform = new Platform { Slug = slug, Name = FacetName(slug) };
                        platforms.Add(slug, platform);
                    }
                    game.Platforms.Add(platform);
                }

                context.Games.Add(game);
                games.Add(game.Slug, game);
                created++;
            }

            if (game.IsArchived) continue;
            if (row.Publish is bool publish)
            {
                game.IsPublished = publish;
                game.CoverImage = row.Cover;
                game.BannerImage = row.Banner;
                game.LogoImage = row.Logo ?? game.LogoImage;
                game.ReleaseDate ??= row.ReleaseDate;

                foreach (var oldMedia in game.Media.Where(x => x.Url.StartsWith("/images/")).ToArray())
                {
                    game.Media.Remove(oldMedia);
                    context.GameMedia.Remove(oldMedia);
                }
            }
            AddMedia(game, row.Media);
            AddOffers(game, row.Offers);
            if (row.Promotion is { } promo && !game.Promotions.Any(x => x.Name == promo.Name))
            {
                game.Promotions.Add(new GamePromotion
                {
                    Name = promo.Name, DiscountPercent = promo.Discount, IsEnabled = true,
                    StartsAt = now.AddDays(promo.StartOffsetDays), EndsAt = now.AddDays(promo.EndOffsetDays),
                });
            }
        }

        foreach (var row in catalog.Updates)
        {
            if (!games.TryGetValue(row.Slug, out var game) || game.IsArchived) continue;
            game.CoverImage ??= row.Cover;
            game.BannerImage ??= row.Banner;
            game.LogoImage ??= row.Logo;
            AddMedia(game, row.Media, prioritizeVideo: true);
            AddOffers(game, row.Offers);
        }

        var sections = await context.HomepageSections.Select(x => new { x.SectionType, x.DisplayOrder }).ToListAsync(ct);
        var sectionOrder = sections.Select(x => x.DisplayOrder).DefaultIfEmpty(-1).Max() + 1;
        foreach (var (type, slug, title) in new[]
        {
            (HomepageSectionType.ComingSoon, "coming-soon", "Coming Soon"),
            (HomepageSectionType.UpcomingFreeGames, "upcoming-free-games", "Upcoming Free Games"),
        })
        {
            if (sections.Any(x => x.SectionType == type)) continue;
            context.HomepageSections.Add(new HomepageSection
            {
                Title = title, Slug = slug, SectionType = type, Source = HomepageSectionSource.Automatic,
                IsPublished = true, MaxItems = 12, DisplayOrder = sectionOrder++,
            });
        }

        await context.SaveChangesAsync(ct);
        var achievementSets = await AchievementSeeder.SeedAsync(context, ct);
        await transaction.CommitAsync(ct);
        Console.WriteLine($"Store catalog added {created} games and {achievementSets} achievement sets.");
    }

    private static string FacetName(string slug) => string.Join(" ", slug.Split('-').Select(part => char.ToUpperInvariant(part[0]) + part[1..]));

    private static void AddMedia(Game game, IReadOnlyList<MediaRow>? rows, bool prioritizeVideo = false)
    {
        if (rows is null) return;
        var existing = game.Media.Select(x => x.Url).ToHashSet(StringComparer.Ordinal);
        var order = game.Media.Select(x => x.DisplayOrder).DefaultIfEmpty(-1).Max() + 1;
        var previewOrder = game.Media.Select(x => x.DisplayOrder).DefaultIfEmpty(-1).Min() + 1;
        foreach (var row in rows.Where(row => existing.Add(row.Url)))
        {
            var type = Enum.Parse<MediaType>(row.Type);
            game.Media.Add(new GameMedia
            {
                Type = type, Url = row.Url, ThumbnailUrl = row.Thumbnail,
                DisplayOrder = prioritizeVideo && type == MediaType.Video ? previewOrder : order++,
            });
        }
    }

    private static void AddOffers(Game game, IReadOnlyList<OfferRow>? rows)
    {
        if (rows is null) return;
        var offers = game.Offers.ToDictionary(x => x.Slug);
        var order = game.Offers.Select(x => x.DisplayOrder).DefaultIfEmpty(-1).Max() + 1;
        var newEditions = new List<OfferRow>();
        foreach (var row in rows)
        {
            if (offers.ContainsKey(row.Slug)) continue;
            var type = Enum.Parse<GameOfferType>(row.Type);
            var existing = game.Offers.FirstOrDefault(x => x.Type == type && x.Title.Equals(row.Title, StringComparison.OrdinalIgnoreCase));
            if (existing is not null)
            {
                offers.Add(row.Slug, existing);
                continue;
            }

            var offer = new GameOffer
            {
                Title = row.Title, Slug = row.Slug, Type = type, Description = row.Description,
                Price = row.Price, ImageUrl = row.Image, IsPublished = true, DisplayOrder = order++,
            };
            game.Offers.Add(offer);
            offers.Add(row.Slug, offer);
            if (type == GameOfferType.Edition) newEditions.Add(row);
        }

        foreach (var row in newEditions)
        {
            foreach (var slug in row.IncludedDlcs)
            {
                offers[row.Slug].IncludedDlcs.Add(new EditionIncludedDlc { DlcOffer = offers[slug] });
            }
        }
    }

    private sealed record Catalog(List<GameRow> Games, List<UpdateRow> Updates);
    private sealed record GameRow(string Slug, string Title, string Description, string About, decimal Price,
        string Developer, string Publisher, DateOnly? ReleaseDate, string Cover, string Banner, string? Logo, List<MediaRow> Media,
        List<string> Genres, List<string> Features, List<string> Platforms, List<OfferRow> Offers, PromotionRow? Promotion,
        GameReleaseStatus? ReleaseStatus, bool? Publish);
    private sealed record UpdateRow(string Slug, List<MediaRow>? Media, List<OfferRow>? Offers, string? Cover, string? Banner, string? Logo);
    private sealed record MediaRow(string Type, string Url, string? Thumbnail);
    private sealed record OfferRow(string Slug, string Title, string Description, string Type, decimal Price,
        string? Image, List<string> IncludedDlcs);
    private sealed record PromotionRow(string Name, int Discount, int StartOffsetDays, int EndOffsetDays);
}
