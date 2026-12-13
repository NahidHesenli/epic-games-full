using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Library;

namespace EpicGames.Application.Interfaces;

public interface ILibraryService
{
    Task<PagedResult<LibraryGameDto>> GetAsync(
        Guid userId,
        LibraryQuery query,
        CancellationToken cancellationToken = default
    );

    Task<int> CountAsync(
        Guid userId,
        CancellationToken cancellationToken = default
    );

    Task<OwnershipDto> OwnsGameAsync(
        Guid userId,
        int gameId,
        CancellationToken cancellationToken = default
    );

    Task<OwnershipDto> OwnsOfferAsync(
        Guid userId,
        int offerId,
        CancellationToken cancellationToken = default
    );
}
