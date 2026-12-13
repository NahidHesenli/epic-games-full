using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Admin;

namespace EpicGames.Application.Interfaces;

public interface IAdminGameService
{
    Task<PagedResult<AdminGameDto>> GetAllAsync(
        string? search,
        int page,
        int pageSize,
        CancellationToken ct = default
    );

    Task<AdminGameDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default
    );

    Task<AdminGameResult> CreateAsync(
        GameWriteRequest request,
        CancellationToken ct = default
    );

    Task<AdminGameResult> UpdateAsync(
        int id,
        GameWriteRequest request,
        CancellationToken ct = default
    );

    Task<AdminGameResult> ArchiveAsync(
        int id,
        CancellationToken ct = default
    );

    Task<AdminGameResult> SetPublishedAsync(
        int id,
        bool published,
        CancellationToken ct = default
    );

    Task<AdminGameResult> RestoreAsync(
        int id,
        CancellationToken ct = default
    );
}