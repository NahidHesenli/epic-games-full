using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Gifts;

public enum GiftListView
{
    All,
    Unopened,
    Received,
    Sent
}

public class GiftProductQuery
{
    [Range(1, int.MaxValue)]
    public int GameId { get; set; }

    [Range(1, int.MaxValue)]
    public int? OfferId { get; set; }
}

public class SendGiftRequest : GiftProductQuery
{
    [EmailAddress, StringLength(254)]
    public string? RecipientEmail { get; set; }

    public Guid? RecipientId { get; set; }

    [StringLength(240)]
    public string? Message { get; set; }

    [Range(typeof(decimal), "0.01", "99999999.99")]
    public decimal ExpectedPrice { get; set; }

    public DateTimeOffset? DeliverAt { get; set; }
    public bool AcceptedTerms { get; set; }
}

public class GiftRecipientRequest
{
    [Required, StringLength(254)]
    public string Recipient { get; set; } = string.Empty;
}

public record GiftRecipient(Guid Id, string DisplayName);

public record GiftQuote(int GameId, int? OfferId, string Title, string GameSlug,
    string? Image, decimal Price, bool CheckoutEnabled, string? Artwork, string? AgeRating,
    decimal OriginalPrice, int DiscountPercent, DateTimeOffset? DiscountEndsAt);

public record GiftDto(Guid Id, string OrderNumber, string ProductName, string GameSlug,
    string? Image, string SenderName, string RecipientName, string Message, decimal Price,
    DateTimeOffset SentAt, DateTimeOffset DeliverAt, DateTimeOffset ExpiresAt,
    DateTimeOffset? ResolvedAt, string Status, bool IsSent);

public record GiftResult(int StatusCode, string Message, GiftDto? Gift = null);
