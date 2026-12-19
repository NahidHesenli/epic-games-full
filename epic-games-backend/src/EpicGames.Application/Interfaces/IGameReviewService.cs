using EpicGames.Application.DTOs.Reviews;

namespace EpicGames.Application.Interfaces;

public interface IGameReviewService
{
    Task<GameReviewsDto?> GetAsync(string slug, Guid? userId, int page, CancellationToken ct);
    Task<GameReviewResult> WriteAsync(string slug, Guid userId, GameReviewWrite? review, CancellationToken ct);
}
