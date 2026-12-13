namespace EpicGames.Application.DTOs.Cart;

public record CartDto(
    IReadOnlyList<CartItemDto> Items,
    int ItemCount,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal Total,
    bool HasUnavailableItems,
    bool CanCheckout
);

public record CartItemDto(
    int Id,
    string Type,
    int GameId,
    int? OfferId,
    string Title,
    string Slug,
    string? Image,
    int Quantity,
    decimal OriginalPrice,
    decimal Price,
    decimal DiscountAmount,
    int DiscountPercent,
    DateTimeOffset? DiscountEndsAt,
    bool IsFreePromotion,
    bool IsAvailable,
    string? UnavailableReason,
    DateTimeOffset AddedAt
);

public record CartOperationResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? CartItemId = null
);
