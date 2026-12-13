using System.ComponentModel.DataAnnotations;

namespace EpicGames.Application.DTOs.Admin;

public enum CatalogFacetKind
{
    Platform,
    Feature
}

public record CatalogFacetDto(
    int Id,
    string Name,
    string Slug
);

public class CatalogFacetRequest
{
    [Required]
    [StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    [RegularExpression(@"^[a-z0-9]+(?:-[a-z0-9]+)*\z")]
    public string Slug { get; set; } = string.Empty;
}

public class GameFacetsRequest
{
    [Required]
    [MaxLength(30)]
    public List<int> PlatformIds { get; set; } = new();

    [Required]
    [MaxLength(50)]
    public List<int> FeatureIds { get; set; } = new();
}

public record GameFacetsDto(
    List<int> PlatformIds,
    List<int> FeatureIds
);

public record CatalogFacetResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    int? Id = null
);