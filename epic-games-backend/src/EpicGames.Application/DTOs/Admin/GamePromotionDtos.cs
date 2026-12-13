using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Admin;

public class GamePromotionRequest
{
    [Required]
    [StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [Range(1, 100)]
    public int? DiscountPercent { get; set; }

    [Required]
    public DateTimeOffset? StartsAt { get; set; }

    [Required]
    public DateTimeOffset? EndsAt { get; set; }

    public bool IsEnabled { get; set; }
}

public record GamePromotionDto(
    int Id,
    int GameId,
    string Name,
    int DiscountPercent,
    decimal BasePrice,
    decimal DiscountedPrice,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    bool IsEnabled,
    string Status
);

public record GamePromotionResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? PromotionId = null
);