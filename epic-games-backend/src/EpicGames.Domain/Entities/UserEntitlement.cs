using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class UserEntitlement : BaseEntity
{
    public Guid UserId { get; set; }

    public int GameId { get; set; }

    public int? GameOfferId { get; set; }

    public EntitlementType Type { get; set; }

    public DateTimeOffset AcquiredAt { get; set; }
        = DateTimeOffset.UtcNow;

    public Guid? OrderId { get; set; }

    public int? SourceOrderItemId { get; set; }

    public Game Game { get; set; } = null!;

    public GameOffer? GameOffer { get; set; }

    public Order? Order { get; set; }

    public OrderItem? SourceOrderItem { get; set; }
}
