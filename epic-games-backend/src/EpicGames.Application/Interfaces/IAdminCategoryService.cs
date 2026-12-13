using EpicGames.Application.DTOs.Admin;

namespace EpicGames.Application.Interfaces;

public interface IAdminCategoryService
{
    Task<IReadOnlyList<AdminCategoryDto>> GetAllAsync(
        CancellationToken ct = default
    );

    Task<AdminCategoryDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default
    );

    Task<AdminCategoryResult> CreateAsync(
        CategoryWriteRequest request,
        CancellationToken ct = default
    );

    Task<AdminCategoryResult> UpdateAsync(
        int id,
        CategoryWriteRequest request,
        CancellationToken ct = default
    );

    Task<AdminCategoryResult> DeleteAsync(
        int id,
        CancellationToken ct = default
    );
}