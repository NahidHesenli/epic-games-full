using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Admin;

public class CategoryWriteRequest
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    [RegularExpression(@"^[a-z0-9]+(?:-[a-z0-9]+)*\z")]
    public string Slug { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? ImageUrl { get; set; }
}