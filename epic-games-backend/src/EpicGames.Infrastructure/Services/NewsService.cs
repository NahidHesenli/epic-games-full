using EpicGames.Application.DTOs.News;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class NewsService : INewsService
{
    private readonly AppDbContext _context;

    public NewsService(AppDbContext context)
    {
        _context = context;
    }

    // GET ALL NEWS

    public async Task<NewsPageDto> GetAllAsync(
        NewsQuery query,
        bool admin = false,
        CancellationToken ct = default)
    {
        var news = _context.NewsArticles
            .AsNoTracking()
            .AsQueryable();

        if (!admin)
        {
            news = news.Where(x => x.IsPublished);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search
                .Trim()
                .ToLowerInvariant();

            news = news.Where(x =>
                x.Title.ToLower().Contains(search) ||
                x.Summary.ToLower().Contains(search)
            );
        }

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var totalCount = await news.CountAsync(ct);

        var offset = ((long)page - 1) * pageSize;

        if (offset >= totalCount)
        {
            return new NewsPageDto(
                Array.Empty<NewsListDto>(),
                totalCount,
                page,
                pageSize
            );
        }

        var items = await news
            .OrderByDescending(x =>
                x.PublishedAt ?? x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((int)offset)
            .Take(pageSize)
            .Select(x => new NewsListDto(
                x.Id,
                x.Title,
                x.Slug,
                x.Summary,
                x.CoverImage,
                x.Author,
                x.IsPublished,
                x.PublishedAt
            ))
            .ToListAsync(ct);

        return new NewsPageDto(
            items,
            totalCount,
            page,
            pageSize
        );
    }

    // PUBLIC NEWS DETAILS

    public async Task<NewsDetailsDto?> GetBySlugAsync(
        string slug,
        CancellationToken ct = default)
    {
        var normalizedSlug = slug
            .Trim()
            .ToLowerInvariant();

        var news = await _context.NewsArticles
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.Slug == normalizedSlug &&
                x.IsPublished,
                ct
            );

        return news is null
            ? null
            : MapDetails(news);
    }

    // ADMIN NEWS DETAILS

    public async Task<NewsDetailsDto?> GetByIdAsync(
        int id,
        CancellationToken ct = default)
    {
        var news = await _context.NewsArticles
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        return news is null
            ? null
            : MapDetails(news);
    }

    // CREATE NEWS

    public async Task<NewsResult> CreateAsync(
        NewsWriteRequest request,
        CancellationToken ct = default)
    {
        var validation = await ValidateAsync(
            request, null, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        var news = new NewsArticle
        {
            IsPublished = false,
            PublishedAt = null,
            CreatedAt = DateTimeOffset.UtcNow
        };

        ApplyData(news, request);

        _context.NewsArticles.Add(news);

        return await SaveAsync(
            news,
            201,
            "News article created successfully.",
            ct
        );
    }

    // UPDATE NEWS

    public async Task<NewsResult> UpdateAsync(
        int id,
        NewsWriteRequest request,
        CancellationToken ct = default)
    {
        var news = await _context.NewsArticles
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (news is null)
        {
            return Fail(404, "News article not found.");
        }

        var validation = await ValidateAsync(
            request, id, ct
        );

        if (validation is not null)
        {
            return validation;
        }

        if (news.PublishedAt.HasValue &&
            news.Slug != request.Slug)
        {
            return Fail(
                409,
                "The slug of a previously published article cannot be changed."
            );
        }

        ApplyData(news, request);

        news.UpdatedAt = DateTimeOffset.UtcNow;

        return await SaveAsync(
            news,
            200,
            "News article updated successfully.",
            ct
        );
    }

    // DELETE NEWS

    public async Task<NewsResult> DeleteAsync(
        int id,
        CancellationToken ct = default)
    {
        var deleted = await _context.NewsArticles
            .Where(x =>
                x.Id == id &&
                !x.IsPublished &&
                x.PublishedAt == null
            )
            .ExecuteDeleteAsync(ct);

        if (deleted > 0)
        {
            return new NewsResult(
                true,
                204,
                "News article deleted successfully.",
                id
            );
        }

        var exists = await _context.NewsArticles
            .AnyAsync(x => x.Id == id, ct);

        if (!exists)
        {
            return Fail(404, "News article not found.");
        }

        return Fail(
            409,
            "Previously published articles cannot be deleted. Unpublish them instead."
        );
    }

    // PUBLISH / UNPUBLISH

    public async Task<NewsResult> SetPublishedAsync(
        int id,
        bool published,
        CancellationToken ct = default)
    {
        var news = await _context.NewsArticles
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (news is null)
        {
            return Fail(404, "News article not found.");
        }

        if (news.IsPublished == published)
        {
            return new NewsResult(
                true,
                200,
                "News article is already in the requested state.",
                news.Id
            );
        }

        var now = DateTimeOffset.UtcNow;

        news.IsPublished = published;

        if (published && news.PublishedAt is null)
        {
            news.PublishedAt = now;
        }

        news.UpdatedAt = now;

        return await SaveAsync(
            news,
            200,
            published
                ? "News article published successfully."
                : "News article unpublished successfully.",
            ct
        );
    }

    // VALIDATION

    private async Task<NewsResult?> ValidateAsync(
        NewsWriteRequest request,
        int? newsId,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title) ||
            string.IsNullOrWhiteSpace(request.Summary) ||
            string.IsNullOrWhiteSpace(request.Content) ||
            string.IsNullOrWhiteSpace(request.Author))
        {
            return Fail(400, "Required fields cannot be empty.");
        }

        if (!IsValidImageUrl(request.CoverImage))
        {
            return Fail(400, "Invalid cover image URL.");
        }

        var exists = await _context.NewsArticles
            .AnyAsync(x =>
                x.Slug == request.Slug &&
                (!newsId.HasValue || x.Id != newsId.Value),
                ct
            );

        if (exists)
        {
            return Fail(409, "News slug already exists.");
        }

        return null;
    }

    // APPLY DATA

    private static void ApplyData(
        NewsArticle news,
        NewsWriteRequest request)
    {
        news.Title = request.Title.Trim();

        news.Slug = request.Slug;

        news.Summary = request.Summary.Trim();

        news.Content = request.Content.Trim();

        news.Author = request.Author.Trim();

        news.CoverImage =
            string.IsNullOrWhiteSpace(request.CoverImage)
                ? null
                : request.CoverImage.Trim();
    }

    // IMAGE URL VALIDATION

    private static bool IsValidImageUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        value = value.Trim();

        if ((value.StartsWith("/images/") ||
             value.StartsWith("/uploads/")) &&
            !value.Contains("..") &&
            !value.Contains('\\'))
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

    // MAPPING

    private static NewsDetailsDto MapDetails(
        NewsArticle news)
    {
        return new NewsDetailsDto(
            news.Id,
            news.Title,
            news.Slug,
            news.Summary,
            news.Content,
            news.CoverImage,
            news.Author,
            news.IsPublished,
            news.PublishedAt,
            news.CreatedAt,
            news.UpdatedAt
        );
    }

    // SAVE

    private async Task<NewsResult> SaveAsync(
        NewsArticle news,
        int statusCode,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _context.SaveChangesAsync(ct);

            return new NewsResult(
                true,
                statusCode,
                message,
                news.Id
            );
        }
        catch (DbUpdateConcurrencyException)
        {
            return Fail(
                409,
                "News article changed during the operation."
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Fail(409, "News slug already exists.");
        }
    }

    private static NewsResult Fail(
        int statusCode,
        string message)
    {
        return new NewsResult(
            false,
            statusCode,
            message
        );
    }
}