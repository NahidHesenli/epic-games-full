using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Persistence;

using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class AdminCategoryService : IAdminCategoryService
{
    private readonly AppDbContext _context;

    public AdminCategoryService(AppDbContext context)
    {
        _context = context;
    }

    // GET ALL

    public async Task<IReadOnlyList<AdminCategoryDto>>
        GetAllAsync(CancellationToken ct = default)
    {
        return await Project(_context.Categories.AsNoTracking().OrderBy(x => x.Name).ThenBy(x => x.Id))
            .ToListAsync(ct);
    }

    // GET BY ID

    public async Task<AdminCategoryDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default)
    {
        return await Project(_context.Categories.AsNoTracking().Where(x => x.Id == id))
            .FirstOrDefaultAsync(ct);
    }

    // CREATE

    public async Task<AdminCategoryResult> CreateAsync(
        CategoryWriteRequest request,
        CancellationToken ct = default)
    {
        var validation = await ValidateAsync(
            request, null, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        var category = new Category
        {
            Name = request.Name.Trim(),
            Slug = request.Slug,

            ImageUrl = NormalizeImageUrl(
                request.ImageUrl
            ),

            CreatedAt = DateTimeOffset.UtcNow
        };

        _context.Categories.Add(category);

        return await SaveAsync(
            category,
            201,
            "Category created successfully.",
            ct
        );
    }

    // UPDATE

    public async Task<AdminCategoryResult> UpdateAsync(
        int id,
        CategoryWriteRequest request,
        CancellationToken ct = default)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (category is null)
        {
            return Fail(404, "Category not found.");
        }

        var validation = await ValidateAsync(
            request, id, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        category.Name = request.Name.Trim();
        category.Slug = request.Slug;

        category.ImageUrl = NormalizeImageUrl(
            request.ImageUrl
        );

        category.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            category,
            200,
            "Category updated successfully.",
            ct
        );
    }

    // DELETE

    public async Task<AdminCategoryResult> DeleteAsync(
        int id,
        CancellationToken ct = default)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (category is null)
        {
            return Fail(404, "Category not found.");
        }

        var isUsed = await _context.GameCategories
            .AnyAsync(x => x.CategoryId == id, ct);

        if (isUsed)
        {
            return Fail(
                409,
                "Category is assigned to one or more games."
            );
        }

        _context.Categories.Remove(category);

        return await SaveAsync(
            category,
            200,
            "Category deleted successfully.",
            ct
        );
    }

    // VALIDATION

    private async Task<AdminCategoryResult?> ValidateAsync(
        CategoryWriteRequest request,
        int? categoryId,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Fail(400, "Category name is required.");
        }

        var slugExists = await _context.Categories
            .AnyAsync(x =>
                x.Slug == request.Slug &&
                (!categoryId.HasValue ||
                    x.Id != categoryId.Value),
                ct
            );

        if (slugExists)
        {
            return Fail(
                409,
                "Category slug already exists."
            );
        }

        var imageUrl = NormalizeImageUrl(
            request.ImageUrl
        );

        if (!IsValidImageUrl(imageUrl))
        {
            return Fail(400, "Invalid image URL.");
        }

        return null;
    }

    // IMAGE VALIDATION

    private static string? NormalizeImageUrl(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }

    private static bool IsValidImageUrl(string? value)
    {
        if (value is null)
        {
            return true;
        }

        if ((value.StartsWith("/images/") ||
     value.StartsWith("/uploads/")) &&
            !value.Contains('\\') &&
            !value.Contains(".."))
        {
            return true;
        }

        return Uri.TryCreate(
            value,
            UriKind.Absolute,
            out var uri
        )
        && uri.Scheme == Uri.UriSchemeHttps
        && !string.IsNullOrWhiteSpace(uri.Host);
    }

    // DTO PROJECTION

    private static IQueryable<AdminCategoryDto> Project(IQueryable<Category> categories)
    {
        return categories
            .Select(x => new AdminCategoryDto(
                x.Id,
                x.Name,
                x.Slug,
                x.ImageUrl,

                x.GameCategories.Count(),

                x.GameCategories.Count(gc =>
                    gc.Game.IsPublished &&
                    !gc.Game.IsArchived
                ),

                x.CreatedAt,
                x.UpdatedAt
            ));
    }

    // SAVE

    private async Task<AdminCategoryResult> SaveAsync(
        Category category,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new AdminCategoryResult(
                true,
                statusCode,
                message,
                category.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "Category was changed by another operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg
                  && pg.SqlState ==
                     PostgresErrorCodes.UniqueViolation)
        {
            return Fail(
                409,
                "Category slug already exists."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg
                  && pg.SqlState ==
                     PostgresErrorCodes.ForeignKeyViolation)
        {
            return Fail(
                409,
                "Category is assigned to existing games."
            );
        }
    }

    private static AdminCategoryResult Fail(
        int statusCode,
        string message)
    {
        return new AdminCategoryResult(
            false,
            statusCode,
            message
        );
    }
}
