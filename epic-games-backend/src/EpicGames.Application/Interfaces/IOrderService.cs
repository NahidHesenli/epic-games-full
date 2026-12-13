using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Orders;

namespace EpicGames.Application.Interfaces;

public interface IOrderService
{
    Task<PagedResult<OrderSummaryDto>> GetUserOrdersAsync(
        Guid userId,
        OrderQuery query,
        CancellationToken cancellationToken = default
    );

    Task<OrderDto?> GetUserOrderAsync(
        Guid userId,
        Guid orderId,
        CancellationToken cancellationToken = default
    );

    Task<PagedResult<AdminOrderSummaryDto>> GetAdminOrdersAsync(
        OrderQuery query,
        CancellationToken cancellationToken = default
    );

    Task<OrderDto?> GetAdminOrderAsync(
        Guid orderId,
        CancellationToken cancellationToken = default
    );
}
