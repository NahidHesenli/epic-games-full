using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Games;

public class GameQuery
{
    [StringLength(200)]
    public string? Search { get; set; }

    [StringLength(100)]
    public string? Category { get; set; }

    public decimal? MinPrice { get; set; }

    public decimal? MaxPrice { get; set; }

    [RegularExpression(
        "^(newest|price-asc|price-desc|name-asc|name-desc|relevance)$"
    )]
    public string Sort { get; set; } = "newest";

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 12;
    [StringLength(100)]
public string? Platform { get; set; }

[StringLength(100)]
public string? Feature { get; set; }
public bool FreePromotionOnly { get; set; }
    public bool DiscountedOnly { get; set; }
}
