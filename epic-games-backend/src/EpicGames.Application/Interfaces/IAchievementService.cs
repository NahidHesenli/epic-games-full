using EpicGames.Application.DTOs.Achievements;

namespace EpicGames.Application.Interfaces;

public interface IAchievementService
{
    Task<GameAchievementDto?> GetGameAsync(string slug, Guid? userId, CancellationToken ct);
    Task<AchievementProfileDto> GetProfileAsync(Guid userId, CancellationToken ct);
    Task<AchievementResult<AchievementSessionResult>> TrackAsync(Guid userId, int gameId, Guid? finishedSessionId, CancellationToken ct);
    Task<IReadOnlyList<AdminAchievementDto>?> GetAdminAsync(int gameId, CancellationToken ct);
    Task<AchievementResult<AdminAchievementDto>> SaveAsync(int gameId, int? achievementId, AchievementWriteRequest request, CancellationToken ct);
}
