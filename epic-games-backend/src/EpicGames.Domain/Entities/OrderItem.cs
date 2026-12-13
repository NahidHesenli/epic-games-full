using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class OrderItem : BaseEntity
{
    public Guid OrderId { get; set; }

    public CartItemType ProductType { get; set; }

    public int GameId { get; set; }

    public int? GameOfferId { get; set; }

    public string ProductName { get; set; } = string.Empty;

    public string ProductSlug { get; set; } = string.Empty;

    public decimal BasePrice { get; set; }

    public int DiscountPercent { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal FinalPrice { get; set; }

    public string Currency { get; set; } = "USD";

    public Order Order { get; set; } = null!;

    public Game Game { get; set; } = null!;

    public GameOffer? GameOffer { get; set; }
}
