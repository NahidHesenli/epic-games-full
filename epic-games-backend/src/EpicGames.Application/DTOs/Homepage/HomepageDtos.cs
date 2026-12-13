using EpicGames.Domain.Enums;
using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Homepage;

public record HomepageDto(
    DateTimeOffset GeneratedAt,
    IReadOnlyList<HeroSlideDto> HeroSlides,
    IReadOnlyList<HomepageSectionDto> Sections);

public record HeroSlideDto(
    int Id, string Title, string Description, string ImageUrl,
    string ButtonText, int DisplayOrder, bool IsPublished,
    DateTimeOffset? VisibleFrom, DateTimeOffset? VisibleUntil,
    HomepageGameDto? Game);

public record HomepageSectionDto(
    int Id, string Title, string Slug,
    HomepageSectionType SectionType, HomepageSectionSource Source,
    int DisplayOrder, int MaxItems, bool IsPublished,
    DateTimeOffset? VisibleFrom, DateTimeOffset? VisibleUntil,
    IReadOnlyList<HomepageGameDto> Games);

public record HomepageGameDto(
    int Id, string Slug, string Title, string Description,
    string ReleaseStatus, DateOnly? ReleaseDate,
    string? CoverImage, string? BannerImage, decimal Price,
    decimal? OriginalPrice, int DiscountPercent,
    DateTimeOffset? PromotionStartsAt, DateTimeOffset? PromotionEndsAt,
    long PaidSalesCount, bool IsPermanentlyFree,
    DateTimeOffset? UpcomingFreeStartsAt,
    DateTimeOffset? UpcomingFreeEndsAt);

public class HomepageSectionRequest
{
    [Required, StringLength(160)] public string Title { get; set; } = string.Empty;
    [Required, StringLength(160)] public string Slug { get; set; } = string.Empty;
    [EnumDataType(typeof(HomepageSectionType))] public HomepageSectionType SectionType { get; set; }
    [EnumDataType(typeof(HomepageSectionSource))] public HomepageSectionSource Source { get; set; }
    [Range(0, int.MaxValue)] public int DisplayOrder { get; set; }
    [Range(1, 50)] public int MaxItems { get; set; } = 12;
    public bool IsPublished { get; set; }
    public DateTimeOffset? VisibleFrom { get; set; }
    public DateTimeOffset? VisibleUntil { get; set; }
}

public class HeroSlideRequest
{
    [Required, StringLength(200)] public string Title { get; set; } = string.Empty;
    [Required, StringLength(1000)] public string Description { get; set; } = string.Empty;
    [Required, StringLength(1000)] public string ImageUrl { get; set; } = string.Empty;
    [Required, StringLength(80)] public string ButtonText { get; set; } = string.Empty;
    public int? GameId { get; set; }
    [Range(0, int.MaxValue)] public int DisplayOrder { get; set; }
    public bool IsPublished { get; set; }
    public DateTimeOffset? VisibleFrom { get; set; }
    public DateTimeOffset? VisibleUntil { get; set; }
}

public class AddHomepageSectionItemRequest
{
    [Range(1, int.MaxValue)] public int GameId { get; set; }
    [Range(0, int.MaxValue)] public int DisplayOrder { get; set; }
}

public class ReorderRequest
{
    [Required, MinLength(1)] public IReadOnlyList<int> Ids { get; set; } = Array.Empty<int>();
}

public record HomepageAdminResult(int StatusCode, string Message, object? Data = null);


public record HomepageSectionItemDto(
    int Id,
    int SectionId,
    int GameId,
    string Title,
    string Slug,
    string? CoverImage,
    int DisplayOrder,
    bool IsPublished,
    bool IsArchived
);
