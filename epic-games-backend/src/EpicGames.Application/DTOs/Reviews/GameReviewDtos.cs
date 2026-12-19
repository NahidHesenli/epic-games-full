using System.ComponentModel.DataAnnotations;
using EpicGames.Application.Common;

namespace EpicGames.Application.DTOs.Reviews;

public class GameReviewWrite
{
    [Range(1, 5)]
    public int Score { get; set; }

    [StringLength(1200)]
    public string? Comment { get; set; }

    [MaxLength(3)]
    public string[] Tags { get; set; } = [];
}

public record GameRatingTag(string Key, int Votes);
public record GameReviewDto(int Id, string Author, int Score, string Comment, DateTimeOffset UpdatedAt);
public record GameReviewsDto(decimal? Average, int RatingCount, int? RecommendedPercent, IReadOnlyList<GameRatingTag> Tags,
    bool CanReview, GameReviewWrite? Mine, PagedResult<GameReviewDto> Reviews);
public record GameReviewResult(int StatusCode, string Message);
