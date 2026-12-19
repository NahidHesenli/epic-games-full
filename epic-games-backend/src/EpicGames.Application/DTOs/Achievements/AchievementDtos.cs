using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Achievements;

public class AchievementWriteRequest
{
    [Required, StringLength(100)]
    public string Title { get; set; } = string.Empty;

    [Required, StringLength(500)]
    public string Description { get; set; } = string.Empty;

    [Required, RegularExpression("^(sessions|play-seconds)$")]
    public string Metric { get; set; } = "sessions";

    [Range(1, 3600000)]
    public int Target { get; set; }

    [Range(5, 200)]
    public int Xp { get; set; }

    public bool Hidden { get; set; }
    public bool IsArchived { get; set; }
}

public record AdminAchievementDto(int Id, string Title, string Description, string Metric, int Target,
    int Xp, bool Hidden, bool IsArchived);

public record AchievementDto(int Id, string? Title, string? Description, string? Metric, int? Target,
    int Xp, string Tier, bool Hidden, int? Progress, DateTimeOffset? UnlockedAt, decimal? Rarity);

public record GameAchievementDto(int GameId, string Title, string Slug, string? Cover, string? Banner,
    int EarnedXp, int Unlocked, int Total, bool CanTrack, Guid? SessionId, DateTimeOffset? StartedAt,
    IReadOnlyList<AchievementDto> Achievements);

public record AchievementGameSummary(int GameId, string Title, string Slug, string? Cover,
    int EarnedXp, int Unlocked, int Total, DateTimeOffset? LastPlayedAt, DateTimeOffset? PlatinumAt);

public record RecentAchievementDto(int AchievementId, string Title, string GameTitle, string GameSlug, int Xp, string Tier, DateTimeOffset UnlockedAt);
public record AchievementProfileDto(int TotalXp, int Unlocked, int Platinums,
    IReadOnlyList<AchievementGameSummary> Games, IReadOnlyList<RecentAchievementDto> Recent);

public record FinishAchievementSession(Guid SessionId);
public record AchievementSessionResult(Guid? SessionId, DateTimeOffset? StartedAt, IReadOnlyList<RecentAchievementDto> Unlocked);
public record AchievementResult<T>(int StatusCode, string Message, T? Data = default);
