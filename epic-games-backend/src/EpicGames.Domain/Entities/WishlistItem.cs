namespace EpicGames.Domain.Entities;

public class WishlistItem : BaseEntity
{
    public Guid UserId { get; set; }

    public int GameId { get; set; }

    public Game Game { get; set; } = null!;
}
