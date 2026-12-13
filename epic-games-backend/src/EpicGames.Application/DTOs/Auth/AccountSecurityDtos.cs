using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Auth;

public class AccountEmailRequest
{
    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;
}

public class ConfirmEmailRequest : AccountEmailRequest
{
    [Required]
    [StringLength(4096)]
    public string Token { get; set; } = string.Empty;
}

public class ResetPasswordRequest : AccountEmailRequest
{
    [Required]
    [StringLength(4096)]
    public string Token { get; set; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(NewPassword))]
    public string ConfirmPassword { get; set; } = string.Empty;
}