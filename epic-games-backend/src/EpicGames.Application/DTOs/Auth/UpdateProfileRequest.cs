using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Auth;

public class UpdateProfileRequest
{
    [Required]
    [StringLength(24, MinimumLength = 3)]
    [RegularExpression(@"^[\p{L}\p{N}_ -]+$")]
    public string DisplayName { get; set; } = string.Empty;
}