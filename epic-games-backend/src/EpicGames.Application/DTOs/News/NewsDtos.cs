using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.News;

public class NewsWriteRequest
{
    [Required]
    [StringLength(250)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(250)]
    [RegularExpression(@"^[a-z0-9]+(?:-[a-z0-9]+)*\z")]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [StringLength(1000)]
    public string Summary { get; set; } = string.Empty;

    [Required]
    [StringLength(50000)]
    public string Content { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? CoverImage { get; set; }

    [Required]
    [StringLength(150)]
    public string Author { get; set; } = string.Empty;
}

public class NewsQuery
{
    [StringLength(200)]
    public string? Search { get; set; }

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 12;
}

public record NewsListDto(
    int Id,
    string Title,
    string Slug,
    string Summary,
    string? CoverImage,
    string Author,
    bool IsPublished,
    DateTimeOffset? PublishedAt
);

public record NewsDetailsDto(
    int Id,
    string Title,
    string Slug,
    string Summary,
    string Content,
    string? CoverImage,
    string Author,
    bool IsPublished,
    DateTimeOffset? PublishedAt,
    DateTimeOffset CreatedAt,
    DateTimeOffset? UpdatedAt
);

public record NewsPageDto(
    IReadOnlyList<NewsListDto> Items,
    int TotalCount,
    int Page,
    int PageSize
)
{
    public int TotalPages =>
        (int)Math.Ceiling(TotalCount / (double)PageSize);

    public bool HasPreviousPage => Page > 1;

    public bool HasNextPage => Page < TotalPages;
}

public record NewsResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? NewsId = null
);