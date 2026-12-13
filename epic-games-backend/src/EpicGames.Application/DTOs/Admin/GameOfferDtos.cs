using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Admin;

public class GameOfferWriteRequest
{
    [Required]
    [StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    [RegularExpression(@"^[a-z0-9]+(?:-[a-z0-9]+)*\z")]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [StringLength(5000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [RegularExpression("^(edition|dlc)$")]
    public string Type { get; set; } = string.Empty;

    [Required]
    [Range(typeof(decimal), "0", "999999.99")]
    public decimal? Price { get; set; }

    [StringLength(1000)]
    public string? ImageUrl { get; set; }

    [Range(0, 1000)]
    public int DisplayOrder { get; set; }
}

public record GameOfferDto(
    int Id,
    int GameId,
    string Title,
    string Slug,
    string Description,
    string Type,
    decimal Price,
    string? ImageUrl,
    bool IncludesBaseGame,
    bool RequiresBaseGame,
    bool IsPublished,
    int DisplayOrder,
    IReadOnlyList<int> IncludedDlcIds
);

public class EditionIncludedDlcsRequest
{
    [Required]
    [MaxLength(100)]
    public List<int> DlcOfferIds { get; set; } = new();
}

public record GameOfferResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? OfferId = null
);
