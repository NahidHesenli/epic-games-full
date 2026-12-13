using System.ComponentModel.DataAnnotations;
using EpicGames.Application.DTOs.Cart;

namespace EpicGames.Application.DTOs.Orders;

public class CheckoutRequest
{
    [Required]
    [MinLength(1)]
    [MaxLength(100)]
    public List<int> CartItemIds { get; set; } = new();

    [Required]
    [Range(typeof(decimal), "0", "99999999.99")]
    public decimal? ExpectedTotal { get; set; }

    [Required]
    [RegularExpression("^USD$")]
    public string Currency { get; set; } = "USD";

    public bool SimulatePayment { get; set; }
    public bool AcceptedTerms { get; set; }

    // Retained for idempotent retries of earlier checkout requests.
    [Required]
    [RegularExpression("^(success|failure)$")]
    public string MockPaymentOutcome { get; set; } = "success";
}

public record CheckoutResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    OrderDto? Order = null,
    CartDto? CurrentCart = null
);
