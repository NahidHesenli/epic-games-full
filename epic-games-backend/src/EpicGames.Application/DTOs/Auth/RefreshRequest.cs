using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Auth;

public class RefreshRequest
{
    [StringLength(128)]
    public string? RefreshToken { get; set; }

    public bool RememberMe { get; set; }
}
