using System.Globalization;
using System.Text.Json;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Persistence.Seeders;

public static class CatalogSeeder
{
    public static async Task SeedAsync(
        AppDbContext context,
        string directory,
        CancellationToken cancellationToken = default,
        bool includeDemoContent = false)
    {
        var catalogPath = Path.Combine(
            directory, "catalog.json"
        );

        var categoriesPath = Path.Combine(
            directory, "categories.json"
        );

        using var catalog = JsonDocument.Parse(
            await File.ReadAllTextAsync(
                catalogPath, cancellationToken
            )
        );

        using var categoriesDocument = JsonDocument.Parse(
            await File.ReadAllTextAsync(
                categoriesPath, cancellationToken
            )
        );

        await using var transaction =
            await context.Database.BeginTransactionAsync(
                cancellationToken
            );

        var categories = await context.Categories
            .ToDictionaryAsync(
                x => x.Slug,
                cancellationToken
            );

        // Categories

        foreach (var item in
            categoriesDocument.RootElement.EnumerateArray())
        {
            var slug = RequiredText(item, "slug");

            if (!categories.TryGetValue(slug, out var category))
            {
                category = new Category
                {
                    Slug = slug
                };

                context.Categories.Add(category);

                categories.Add(slug, category);
            }

            category.Name = RequiredText(item, "name");
            category.ImageUrl = OptionalText(item, "image");
        }

        // Existing games

        var games = await context.Games
            .Include(x => x.GameCategories)
                .ThenInclude(x => x.Category)
            .Include(x => x.Media)
            .Include(x => x.SystemRequirements)
            .AsSplitQuery()
            .ToDictionaryAsync(
                x => x.Slug,
                cancellationToken
            );

        var importedCount = 0;

        // Import games

        foreach (var item in catalog.RootElement
            .GetProperty("games").EnumerateArray())
        {
            var slug = RequiredText(item, "slug");

            if (!games.TryGetValue(slug, out var game))
            {
                game = new Game
                {
                    Slug = slug
                };

                context.Games.Add(game);

                games.Add(slug, game);
            }

            var details = item.GetProperty("details");

            game.Title = RequiredText(item, "title");

            game.Description =
                RequiredText(item, "description");

            game.About =
                OptionalText(details, "about")
                ?? game.Description;

            game.BasePrice = item.TryGetProperty(
                "originalPrice", out var originalPrice
            )
                ? originalPrice.GetDecimal()
                : item.GetProperty("price").GetDecimal();

            game.CoverImage =
                OptionalText(item, "cover");

            game.BannerImage =
                OptionalText(item, "banner");

            game.LogoImage =
                OptionalText(details, "logo");

            game.Developer =
                OptionalText(details, "developer")
                ?? string.Empty;

            game.Publisher =
                OptionalText(details, "publisher")
                ?? string.Empty;

            game.AgeRating =
                OptionalText(details, "ageRating");

            game.ReleaseDate = ParseDate(
                OptionalText(details, "releaseDate")
            );

            game.ReleaseStatus = ParseReleaseStatus(
                RequiredText(item, "releaseStatus")
            );

            if (!game.IsArchived)
{
    game.IsPublished = true;
}

            game.UpdatedAt = DateTimeOffset.UtcNow;

            // Related data

            ImportGameCategories(
                context, game, item, categories
            );

            ImportMedia(game, details);

            ImportRequirements(game, details);

            importedCount++;
        }

        if (includeDemoContent)
        {
            await SeedDemoContentAsync(context, catalog.RootElement, games, cancellationToken);
        }

        await context.SaveChangesAsync(cancellationToken);
        if (includeDemoContent)
        {
            await AchievementSeeder.SeedAsync(context, cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);

        Console.WriteLine(
            $"Catalog imported: {importedCount} games."
        );
    }

    private static async Task SeedDemoContentAsync(
        AppDbContext context,
        JsonElement catalog,
        IReadOnlyDictionary<string, Game> games,
        CancellationToken ct)
    {
        if (!await context.HeroSlides.AnyAsync(ct))
        {
            var order = 0;
            foreach (var slug in catalog.GetProperty("featuredSlugs").EnumerateArray())
            {
                if (slug.GetString() is not { } key ||
                    !games.TryGetValue(key, out var game) || game.IsArchived ||
                    (game.BannerImage ?? game.CoverImage) is not { } image)
                {
                    continue;
                }

                context.HeroSlides.Add(new HeroSlide
                {
                    Game = game,
                    Title = game.Title,
                    Description = game.Description,
                    ImageUrl = image,
                    ButtonText = "View game",
                    DisplayOrder = ++order,
                    IsPublished = true
                });
            }
        }

        if (!await context.HomepageSections.AnyAsync(ct))
        {
            context.HomepageSections.AddRange(
                AutoSection("Top Sellers", "demo-top-sellers", HomepageSectionType.TopSellers, 1),
                AutoSection("New Releases", "demo-new-releases", HomepageSectionType.NewReleases, 2),
                AutoSection("Free Games", "demo-free-games", HomepageSectionType.FreeGames, 3),
                AutoSection("Upcoming Free Games", "demo-upcoming-free", HomepageSectionType.UpcomingFreeGames, 4),
                AutoSection("Coming Soon", "demo-coming-soon", HomepageSectionType.ComingSoon, 5));
        }

        var now = DateTimeOffset.UtcNow;
        if (!await context.NewsArticles.AnyAsync(ct))
        {
            context.NewsArticles.Add(new NewsArticle
            {
                Title = "Welcome to the Store Demo",
                Slug = "welcome-to-the-store-demo",
                Summary = "Explore the catalog, build a wishlist, and try the demo checkout.",
                Content = "Browse the game catalog and save your favorites.\n\nAfter a demo purchase, your game appears in the library and the order appears in your transactions.",
                CoverImage = "/images/games/cyberpunk-banner.jpg",
                Author = "Store Team",
                PublishedAt = now,
                IsPublished = true
            });
        }

        if (!await context.GamePromotions.AnyAsync(ct))
        {
            var offerIndex = 0;
            foreach (var offer in catalog.GetProperty("freeOffers").EnumerateArray())
            {
                var slug = RequiredText(offer, "slug");
                if (!games.TryGetValue(slug, out var game) || game.IsArchived ||
                    game.ReleaseStatus != GameReleaseStatus.Released || game.BasePrice <= 0)
                {
                    continue;
                }

                var start = now.AddDays(7 * offerIndex++);
                context.GamePromotions.Add(new GamePromotion
                {
                    Game = game,
                    Name = "Demo free offer",
                    DiscountPercent = 100,
                    StartsAt = start,
                    EndsAt = start.AddDays(7),
                    IsEnabled = true
                });
            }
        }
    }

    private static HomepageSection AutoSection(string title, string slug, HomepageSectionType type, int order) => new()
    {
        Title = title,
        Slug = slug,
        SectionType = type,
        Source = HomepageSectionSource.Automatic,
        DisplayOrder = order,
        MaxItems = 8,
        IsPublished = true
    };

    private static void ImportGameCategories(
        AppDbContext context,
        Game game,
        JsonElement item,
        Dictionary<string, Category> categories)
    {
        if (!item.TryGetProperty("genres", out var genres))
        {
            return;
        }

        foreach (var genre in genres.EnumerateArray())
        {
            var slug = genre.GetString();

            if (string.IsNullOrWhiteSpace(slug))
            {
                continue;
            }

            if (!categories.TryGetValue(
                slug, out var category))
            {
                category = new Category
                {
                    Slug = slug,

                    Name = slug == "rpg"
                        ? "RPG"
                        : char.ToUpperInvariant(slug[0])
                          + slug.Substring(1)
                };

                context.Categories.Add(category);

                categories.Add(slug, category);
            }

            var exists = game.GameCategories.Any(x =>
                x.Category.Slug == slug
            );

            if (!exists)
            {
                game.GameCategories.Add(new GameCategory
                {
                    Game = game,
                    Category = category
                });
            }
        }
    }

    private static void ImportMedia(
        Game game,
        JsonElement details)
    {
        if (!details.TryGetProperty("media", out var media))
        {
            return;
        }

        var displayOrder = 0;

        foreach (var item in media.EnumerateArray())
        {
            var existing = game.Media.FirstOrDefault(x =>
                x.DisplayOrder == displayOrder
            );

            if (existing is null)
            {
                existing = new GameMedia
                {
                    Game = game,
                    DisplayOrder = displayOrder
                };

                game.Media.Add(existing);
            }

            existing.Type =
                RequiredText(item, "type") switch
                {
                    "image" => MediaType.Image,
                    "video" => MediaType.Video,

                    _ => throw new InvalidDataException(
                        "Unknown media type."
                    )
                };

            existing.Url =
                RequiredText(item, "src");

            existing.ThumbnailUrl =
                OptionalText(item, "thumbnail");

            displayOrder++;
        }
    }

    private static void ImportRequirements(
        Game game,
        JsonElement details)
    {
        if (!details.TryGetProperty(
            "requirements", out var requirements)
            || requirements.ValueKind != JsonValueKind.Object)
        {
            return;
        }

        ImportRequirement(
            game,
            requirements,
            "minimum",
            RequirementType.Minimum
        );

        ImportRequirement(
            game,
            requirements,
            "recommended",
            RequirementType.Recommended
        );
    }

    private static void ImportRequirement(
        Game game,
        JsonElement requirements,
        string property,
        RequirementType type)
    {
        if (!requirements.TryGetProperty(
            property, out var item))
        {
            return;
        }

        var existing = game.SystemRequirements
            .FirstOrDefault(x => x.Type == type);

        if (existing is null)
        {
            existing = new SystemRequirement
            {
                Game = game,
                Type = type
            };

            game.SystemRequirements.Add(existing);
        }

        existing.OS =
            RequiredText(item, "os");

        existing.Processor =
            RequiredText(item, "processor");

        existing.Memory =
            RequiredText(item, "memory");

        existing.Graphics =
            RequiredText(item, "graphics");

        existing.Storage =
            RequiredText(item, "storage");

        existing.DirectX =
            OptionalText(item, "directX");

        existing.AdditionalNotes =
            OptionalText(item, "additionalNotes");
    }

    private static GameReleaseStatus ParseReleaseStatus(
        string status)
    {
        return status switch
        {
            "released" => GameReleaseStatus.Released,

            "upcoming" => GameReleaseStatus.Upcoming,

            "pre-purchase" => GameReleaseStatus.PrePurchase,

            _ => throw new InvalidDataException(
                $"Unknown release status: {status}"
            )
        };
    }

    private static DateOnly? ParseDate(string? value)
    {
        return DateOnly.TryParseExact(
            value,
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var date
        )
            ? date
            : null;
    }

    private static string RequiredText(
        JsonElement element,
        string property)
    {
        return OptionalText(element, property)
            ?? throw new InvalidDataException(
                $"Missing required property: {property}"
            );
    }

    private static string? OptionalText(
        JsonElement element,
        string property)
    {
        if (element.TryGetProperty(property, out var value)
            && value.ValueKind == JsonValueKind.String)
        {
            return value.GetString();
        }

        return null;
    }
}
