using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Library;

public class LibraryQuery
{
    [StringLength(200)]
    public string? Search { get; set; }

    [RegularExpression("^(recent|oldest|name-asc|name-desc)$")]
    public string Sort { get; set; } = "recent";

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}

public record LibraryGameDto(
    int GameId,
    string Title,
    string Slug,
    string? Cover,
    string Developer,
    string Publisher,
    bool IsPublished,
    bool IsArchived,
    DateTimeOffset AcquiredAt,
    Guid? OrderId,
    string AcquisitionSource,
    IReadOnlyList<LibraryOfferOwnershipDto> Editions,
    IReadOnlyList<LibraryOfferOwnershipDto> Dlcs
);

public record LibraryOfferOwnershipDto(
    int OfferId,
    string Title,
    string Slug,
    DateTimeOffset AcquiredAt,
    Guid? OrderId,
    string AcquisitionSource
);

public record OwnershipDto(
    bool Owned,
    DateTimeOffset? AcquiredAt = null,
    Guid? OrderId = null,
    string? AcquisitionSource = null
);
