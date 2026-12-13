using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Auth;

public class RegisterRequest
{
    [Required]
    [StringLength(24, MinimumLength = 3)]
    [RegularExpression(@"^[\p{L}\p{N}_ -]+$")]
    public string DisplayName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [Compare(nameof(Password))]
    public string ConfirmPassword { get; set; } = string.Empty;
}