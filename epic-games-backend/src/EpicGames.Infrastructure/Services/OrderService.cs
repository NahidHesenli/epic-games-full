using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Orders;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class OrderService : IOrderService
{
    private readonly AppDbContext _context;

    public OrderService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResult<OrderSummaryDto>> GetUserOrdersAsync(
        Guid userId,
        OrderQuery query,
        CancellationToken cancellationToken = default)
    {
        var orders = _context.Orders
            .AsNoTracking()
            .Where(x => x.UserId == userId);

        var totalCount = await orders.CountAsync(cancellationToken);
        var offset = ((long)query.Page - 1) * query.PageSize;

        if (offset >= totalCount)
        {
            return new PagedResult<OrderSummaryDto>(
                Array.Empty<OrderSummaryDto>(),
                totalCount,
                query.Page,
                query.PageSize
            );
        }

        var items = await orders
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((int)offset)
            .Take(query.PageSize)
            .Select(x => new OrderSummaryDto(
                x.Id,
                x.OrderNumber,
                x.Status == OrderStatus.Completed
                    ? "completed"
                    : "payment-failed",
                x.Currency,
                x.Total,
                x.Items.Count,
                x.CreatedAt,
                x.CompletedAt
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<OrderSummaryDto>(
            items,
            totalCount,
            query.Page,
            query.PageSize
        );
    }

    public async Task<OrderDto?> GetUserOrderAsync(
        Guid userId,
        Guid orderId,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .SingleOrDefaultAsync(x =>
                x.Id == orderId && x.UserId == userId,
                cancellationToken
            );

        return order is null ? null : CheckoutService.MapOrder(order);
    }

    public async Task<PagedResult<AdminOrderSummaryDto>> GetAdminOrdersAsync(
        OrderQuery query,
        CancellationToken cancellationToken = default)
    {
        var orders = _context.Orders.AsNoTracking();
        var totalCount = await orders.CountAsync(cancellationToken);
        var offset = ((long)query.Page - 1) * query.PageSize;

        if (offset >= totalCount)
        {
            return new PagedResult<AdminOrderSummaryDto>(
                Array.Empty<AdminOrderSummaryDto>(),
                totalCount,
                query.Page,
                query.PageSize
            );
        }

        var items = await orders
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((int)offset)
            .Take(query.PageSize)
            .Select(x => new AdminOrderSummaryDto(
                x.Id,
                x.OrderNumber,
                x.UserId,
                x.Status == OrderStatus.Completed
                    ? "completed"
                    : "payment-failed",
                x.Currency,
                x.Total,
                x.Items.Count,
                x.CreatedAt
            ))
            .ToListAsync(cancellationToken);

        return new PagedResult<AdminOrderSummaryDto>(
            items,
            totalCount,
            query.Page,
            query.PageSize
        );
    }

    public async Task<OrderDto?> GetAdminOrderAsync(
        Guid orderId,
        CancellationToken cancellationToken = default)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .SingleOrDefaultAsync(x => x.Id == orderId, cancellationToken);

        return order is null ? null : CheckoutService.MapOrder(order);
    }
}
