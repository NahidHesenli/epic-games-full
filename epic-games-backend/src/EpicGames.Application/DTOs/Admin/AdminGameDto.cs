namespace EpicGames.Application.DTOs.Admin;

public record AdminGameDto(
    int Id,
    string Title,
    string Slug,
    decimal BasePrice,
    string? CoverImage,
    bool IsPublished,
    bool IsArchived,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt
);

public record AdminGameDetailsDto(
    int Id,
    bool IsPublished,
    bool IsArchived,
    DateTimeOffset? ArchivedAt,
    GameWriteRequest Data
);

public record AdminGameResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? GameId = null
);