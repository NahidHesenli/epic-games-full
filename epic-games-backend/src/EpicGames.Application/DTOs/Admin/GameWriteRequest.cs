using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Admin;

public class GameWriteRequest
{
    [Required]
    [StringLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    [RegularExpression("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    [StringLength(30000)]
    public string About { get; set; } = string.Empty;

    [Range(typeof(decimal), "0", "999999.99")]
    public decimal BasePrice { get; set; }

    [Required]
    [StringLength(200)]
    public string Developer { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Publisher { get; set; } = string.Empty;

    public DateOnly? ReleaseDate { get; set; }

    [StringLength(30)]
    public string? AgeRating { get; set; }

    [StringLength(1000)]
    public string? CoverImage { get; set; }

    [StringLength(1000)]
    public string? BannerImage { get; set; }

    [StringLength(1000)]
    public string? LogoImage { get; set; }

    [Required]
    [RegularExpression("^(released|upcoming|pre-purchase)$")]
    public string ReleaseStatus { get; set; } = "released";

    [Required]
    [MaxLength(30)]
    public List<int> CategoryIds { get; set; } = new();

    [Required]
    [MaxLength(30)]
    public List<GameMediaRequest> Media { get; set; } = new();

    [Required]
    [MaxLength(2)]
    public List<SystemRequirementRequest> Requirements
        { get; set; } = new();
}

public class GameMediaRequest
{
    [Required]
    [RegularExpression("^(image|video)$")]
    public string Type { get; set; } = "image";

    [Required]
    [StringLength(2000)]
    public string Url { get; set; } = string.Empty;

    [StringLength(2000)]
    public string? ThumbnailUrl { get; set; }

    [Range(0, 1000)]
    public int DisplayOrder { get; set; }
}

public class SystemRequirementRequest
{
    [Required]
    [RegularExpression("^(minimum|recommended)$")]
    public string Type { get; set; } = "minimum";

    [Required, StringLength(200)]
    public string OS { get; set; } = string.Empty;

    [Required, StringLength(300)]
    public string Processor { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Memory { get; set; } = string.Empty;

    [Required, StringLength(300)]
    public string Graphics { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Storage { get; set; } = string.Empty;

    [StringLength(50)]
    public string? DirectX { get; set; }

    [StringLength(2000)]
    public string? AdditionalNotes { get; set; }
}