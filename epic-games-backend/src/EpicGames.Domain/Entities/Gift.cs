namespace EpicGames.Domain.Entities;

public class Gift
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public Guid SenderId { get; set; }
    public Guid RecipientId { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string RecipientName { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public DateTimeOffset DeliverAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? ResolvedAt { get; set; }
    public string? Decision { get; set; }
    public string GameSlug { get; set; } = string.Empty;
    public string? Image { get; set; }
    public int[] IncludedDlcIds { get; set; } = [];
}
