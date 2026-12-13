using EpicGames.Application.DTOs.Cart;

namespace EpicGames.Application.Interfaces;

public interface ICartService
{
    Task<CartDto> GetAsync(
        Guid userId,
        CancellationToken cancellationToken = default
    );

    Task<CartOperationResult> AddBaseGameAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default
    );

    Task<CartOperationResult> AddOfferAsync(
        Guid userId,
        int offerId,
        CancellationToken cancellationToken = default
    );

    Task<CartOperationResult> RemoveItemAsync(
        Guid userId,
        int cartItemId,
        CancellationToken cancellationToken = default
    );

    Task ClearAsync(
        Guid userId,
        CancellationToken cancellationToken = default
    );
}
