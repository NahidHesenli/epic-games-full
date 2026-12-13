namespace EpicGames.Application.DTOs.Games;

public record GameDto(
    int Id,
    string Title,
    string Slug,
    string Description,
    decimal Price,
    string? Cover,
    string? Banner,
    string ReleaseStatus,
    List<string> Categories,
    List<string> Platforms,
    List<string> Features,
    decimal? OriginalPrice,
    int DiscountPercent,
    DateTimeOffset? DiscountEndsAt,
    bool IsFreePromotion
);