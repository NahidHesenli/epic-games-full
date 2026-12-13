using EpicGames.Application.DTOs.Admin;

namespace EpicGames.Application.Interfaces;

public interface IGamePromotionService
{
    Task<IReadOnlyList<GamePromotionDto>?> GetAllAsync(
        int gameId,
        CancellationToken ct = default
    );

    Task<GamePromotionResult> CreateAsync(
        int gameId,
        GamePromotionRequest request,
        CancellationToken ct = default
    );

    Task<GamePromotionResult> UpdateAsync(
        int gameId,
        int promotionId,
        GamePromotionRequest request,
        CancellationToken ct = default
    );

    Task<GamePromotionResult> DisableAsync(
        int gameId,
        int promotionId,
        CancellationToken ct = default
    );
}