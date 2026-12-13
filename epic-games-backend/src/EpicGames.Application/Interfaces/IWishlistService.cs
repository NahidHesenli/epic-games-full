using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Wishlist;

namespace EpicGames.Application.Interfaces;

public interface IWishlistService
{
    Task<PagedResult<WishlistItemDto>> GetAsync(
        Guid userId,
        WishlistQuery query,
        CancellationToken cancellationToken = default
    );

    Task<WishlistMutationResult> AddAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default
    );

    Task<WishlistMutationResult> RemoveAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default
    );

    Task<bool> ExistsAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default
    );

    Task<int> CountAsync(
        Guid userId,
        CancellationToken cancellationToken = default
    );
}
