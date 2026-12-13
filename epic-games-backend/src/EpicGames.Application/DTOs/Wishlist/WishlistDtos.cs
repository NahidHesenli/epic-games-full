using System.ComponentModel.DataAnnotations;
using EpicGames.Application.Common;

namespace EpicGames.Application.DTOs.Wishlist;

public class WishlistQuery
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 12;
}

public record WishlistItemDto(
    int GameId,
    string Title,
    string Slug,
    string Description,
    decimal Price,
    decimal? OriginalPrice,
    int DiscountPercent,
    DateTimeOffset? DiscountEndsAt,
    bool IsFreePromotion,
    string? Cover,
    string? Banner,
    string ReleaseStatus,
    DateTimeOffset AddedAt
);

public record WishlistMutationResult(
    bool Succeeded,
    int StatusCode,
    string Message
);
