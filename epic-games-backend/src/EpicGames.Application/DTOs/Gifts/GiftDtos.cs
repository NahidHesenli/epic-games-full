using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Gifts;

public class GiftProductQuery
{
    [Range(1, int.MaxValue)]
    public int GameId { get; set; }

    [Range(1, int.MaxValue)]
    public int? OfferId { get; set; }
}

public class SendGiftRequest : GiftProductQuery
{
    [Required, EmailAddress, StringLength(254)]
    public string RecipientEmail { get; set; } = string.Empty;

    [StringLength(240)]
    public string? Message { get; set; }

    [Range(typeof(decimal), "0.01", "99999999.99")]
    public decimal ExpectedPrice { get; set; }

    public DateTimeOffset? DeliverAt { get; set; }
    public bool AcceptedTerms { get; set; }
    public bool SimulatePayment { get; set; }
}

public record GiftQuote(int GameId, int? OfferId, string Title, string GameSlug,
    string? Image, decimal Price, bool CheckoutEnabled);

public record GiftDto(Guid Id, string OrderNumber, string ProductName, string GameSlug,
    string? Image, string SenderName, string RecipientName, string Message, decimal Price,
    DateTimeOffset SentAt, DateTimeOffset DeliverAt, DateTimeOffset ExpiresAt,
    DateTimeOffset? ResolvedAt, string Status);

public record GiftResult(int StatusCode, string Message, GiftDto? Gift = null);
