using EpicGames.Application.DTOs.News;

namespace EpicGames.Application.Interfaces;

public interface INewsService
{
    Task<NewsPageDto> GetAllAsync(
        NewsQuery query,
        bool admin = false,
        CancellationToken ct = default
    );

    Task<NewsDetailsDto?> GetBySlugAsync(
        string slug,
        CancellationToken ct = default
    );

    Task<NewsDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default
    );

    Task<NewsResult> CreateAsync(
        NewsWriteRequest request,
        CancellationToken ct = default
    );

    Task<NewsResult> UpdateAsync(
        int id,
        NewsWriteRequest request,
        CancellationToken ct = default
    );

    Task<NewsResult> DeleteAsync(
        int id,
        CancellationToken ct = default
    );

    Task<NewsResult> SetPublishedAsync(
        int id,
        bool published,
        CancellationToken ct = default
    );
}