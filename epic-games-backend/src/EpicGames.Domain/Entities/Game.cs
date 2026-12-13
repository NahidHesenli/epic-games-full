using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class Game : BaseEntity
{
    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string About { get; set; } = string.Empty;

    public decimal BasePrice { get; set; }

    public string Developer { get; set; } = string.Empty;

    public string Publisher { get; set; } = string.Empty;
    public bool IsArchived { get; set; }

public DateTimeOffset? ArchivedAt { get; set; }

    public DateOnly? ReleaseDate { get; set; }

    public string? AgeRating { get; set; }

    public string? CoverImage { get; set; }

    public string? BannerImage { get; set; }

    public string? LogoImage { get; set; }

    public GameReleaseStatus ReleaseStatus { get; set; }
        = GameReleaseStatus.Released;

    public bool IsPublished { get; set; }

    public ICollection<GameCategory> GameCategories
        { get; set; } = new List<GameCategory>();

    public ICollection<Platform> Platforms { get; set; }
    = new List<Platform>();

    public ICollection<GameOffer> Offers { get; set; }
    = new List<GameOffer>();
    public ICollection<GamePromotion> Promotions { get; set; }
    = new List<GamePromotion>();
public ICollection<Feature> Features { get; set; }
    = new List<Feature>();

    public ICollection<GameMedia> Media
        { get; set; } = new List<GameMedia>();

    public ICollection<SystemRequirement> SystemRequirements
        { get; set; } = new List<SystemRequirement>();
}