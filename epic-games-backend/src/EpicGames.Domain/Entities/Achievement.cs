namespace EpicGames.Domain.Entities;

public class Achievement
{
    public int Id { get; set; }
    public int GameId { get; set; }
    public Game Game { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Metric { get; set; } = "sessions";
    public int Target { get; set; }
    public int Xp { get; set; }
    public bool Hidden { get; set; }
    public bool IsArchived { get; set; }
}

public class AchievementProgress
{
    public Guid UserId { get; set; }
    public int GameId { get; set; }
    public int Sessions { get; set; }
    public long PlaySeconds { get; set; }
    public Guid? SessionId { get; set; }
    public DateTimeOffset? StartedAt { get; set; }
    public DateTimeOffset LastPlayedAt { get; set; }
    public DateTimeOffset? PlatinumAt { get; set; }
}

public class AchievementUnlock
{
    public Guid UserId { get; set; }
    public int AchievementId { get; set; }
    public Achievement Achievement { get; set; } = null!;
    public int Xp { get; set; }
    public DateTimeOffset UnlockedAt { get; set; }
}
