using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Orders;

public class OrderQuery
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}

public record OrderDto(
    Guid Id,
    string OrderNumber,
    string Status,
    string Currency,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal Total,
    DateTimeOffset CreatedAt,
    DateTimeOffset? CompletedAt,
    IReadOnlyList<OrderItemDto> Items,
    bool IsGift = false
);

public record OrderSummaryDto(
    Guid Id,
    string OrderNumber,
    string Status,
    string Currency,
    decimal Total,
    int ItemCount,
    DateTimeOffset CreatedAt,
    DateTimeOffset? CompletedAt,
    bool IsGift = false
);

public record OrderItemDto(
    int Id,
    string ProductType,
    int GameId,
    int? OfferId,
    string ProductName,
    string ProductSlug,
    decimal BasePrice,
    int DiscountPercent,
    decimal DiscountAmount,
    decimal FinalPrice,
    string Currency
);

public record AdminOrderSummaryDto(
    Guid Id,
    string OrderNumber,
    Guid UserId,
    string Status,
    string Currency,
    decimal Total,
    int ItemCount,
    DateTimeOffset CreatedAt
);
