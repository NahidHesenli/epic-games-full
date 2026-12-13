namespace EpicGames.Application.DTOs.Admin;

public record AdminCategoryDto(
    int Id,
    string Name,
    string Slug,
    string? ImageUrl,
    int GameCount,
    int PublishedGameCount,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt
);

public record AdminCategoryResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? CategoryId = null
);