namespace EpicGames.Domain.Entities;

public class GamePromotion : BaseEntity
{
    public int GameId { get; set; }

    public string Name { get; set; } = string.Empty;

    public int DiscountPercent { get; set; }

    public DateTimeOffset StartsAt { get; set; }

    public DateTimeOffset EndsAt { get; set; }

    public bool IsEnabled { get; set; }

    public Game Game { get; set; } = null!;
}