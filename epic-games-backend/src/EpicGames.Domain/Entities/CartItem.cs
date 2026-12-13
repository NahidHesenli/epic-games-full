using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class CartItem : BaseEntity
{
    public int CartId { get; set; }

    public int GameId { get; set; }

    public int? GameOfferId { get; set; }

    public CartItemType Type { get; set; }

    public bool GrantsBaseGame { get; set; }

    public Cart Cart { get; set; } = null!;

    public Game Game { get; set; } = null!;

    public GameOffer? GameOffer { get; set; }
}
