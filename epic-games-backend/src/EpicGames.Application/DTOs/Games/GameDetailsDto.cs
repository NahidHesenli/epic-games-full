namespace EpicGames.Application.DTOs.Games;

public record GameDetailsDto(
    GameDto Game,
    string About,
    string Developer,
    string Publisher,
    DateOnly? ReleaseDate,
    string? AgeRating,
    string? Logo,
    List<GameMediaDto> Media,
    List<SystemRequirementDto> Requirements,
    string? OfficialPageUrl = null
);

public record GameMediaDto(
    int Id,
    string Type,
    string Src,
    string? Thumbnail,
    int DisplayOrder
);

public record SystemRequirementDto(
    string Type,
    string OS,
    string Processor,
    string Memory,
    string Graphics,
    string Storage,
    string? DirectX,
    string? AdditionalNotes
);
