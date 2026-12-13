namespace EpicGames.Infrastructure.Identity;

public class UsedRefreshToken
{
    public string TokenHash { get; set; } = string.Empty;

    public Guid SessionId { get; set; }

    public DateTimeOffset UsedAt { get; set; }
        = DateTimeOffset.UtcNow;

    public RefreshSession Session { get; set; } = null!;
}