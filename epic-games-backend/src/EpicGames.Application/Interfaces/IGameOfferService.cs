using EpicGames.Application.DTOs.Admin;

namespace EpicGames.Application.Interfaces;

public interface IGameOfferService
{
    Task<IReadOnlyList<GameOfferDto>?> GetPublicAsync(
        string slug,
        CancellationToken ct = default
    );

    Task<IReadOnlyList<GameOfferDto>?> GetAdminAsync(
        int gameId,
        CancellationToken ct = default
    );

    Task<GameOfferResult> CreateAsync(
        int gameId,
        GameOfferWriteRequest request,
        CancellationToken ct = default
    );

    Task<GameOfferResult> UpdateAsync(
        int gameId,
        int offerId,
        GameOfferWriteRequest request,
        CancellationToken ct = default
    );

    Task<GameOfferResult> SetPublishedAsync(
        int gameId,
        int offerId,
        bool published,
        CancellationToken ct = default
    );

    Task<GameOfferResult> UpdateIncludedDlcsAsync(
        int gameId,
        int editionOfferId,
        EditionIncludedDlcsRequest request,
        CancellationToken ct = default
    );
}
