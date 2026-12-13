using EpicGames.Application.DTOs.Admin;

namespace EpicGames.Application.Interfaces;

public interface ICatalogFacetService
{
    Task<IReadOnlyList<CatalogFacetDto>> GetAllAsync(
        CatalogFacetKind kind,
        CancellationToken ct = default
    );

    Task<CatalogFacetResult> CreateAsync(
        CatalogFacetKind kind,
        CatalogFacetRequest request,
        CancellationToken ct = default
    );

    Task<CatalogFacetResult> UpdateAsync(
        CatalogFacetKind kind,
        int id,
        CatalogFacetRequest request,
        CancellationToken ct = default
    );

    Task<CatalogFacetResult> DeleteAsync(
        CatalogFacetKind kind,
        int id,
        CancellationToken ct = default
    );

    Task<GameFacetsDto?> GetGameFacetsAsync(
        int gameId,
        CancellationToken ct = default
    );

    Task<CatalogFacetResult> UpdateGameFacetsAsync(
        int gameId,
        GameFacetsRequest request,
        CancellationToken ct = default
    );
}