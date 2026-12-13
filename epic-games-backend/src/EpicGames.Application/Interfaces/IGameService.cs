using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Games;
using EpicGames.Application.DTOs.Categories;

namespace EpicGames.Application.Interfaces;

public interface IGameService
{
    Task<PagedResult<GameDto>> GetGamesAsync(
        GameQuery query,
        CancellationToken cancellationToken = default
    );

    Task<GameDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken cancellationToken = default
    );

    Task<GameDetailsDto?> GetBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default
    );

    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(
        CancellationToken cancellationToken = default
    );
}