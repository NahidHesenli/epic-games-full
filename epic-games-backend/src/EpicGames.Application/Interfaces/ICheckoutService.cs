using EpicGames.Application.DTOs.Orders;

namespace EpicGames.Application.Interfaces;

public interface ICheckoutService
{
    Task<CheckoutResult> CheckoutAsync(
        Guid userId,
        string idempotencyKey,
        CheckoutRequest request,
        CancellationToken cancellationToken = default
    );
}
