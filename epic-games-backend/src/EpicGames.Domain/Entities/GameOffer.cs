using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class GameOffer : BaseEntity
{
    public int GameId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public GameOfferType Type { get; set; }

    public decimal Price { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsPublished { get; set; }

    public int DisplayOrder { get; set; }

    public Game Game { get; set; } = null!;

    public ICollection<EditionIncludedDlc> IncludedDlcs { get; set; }
        = new List<EditionIncludedDlc>();

    public ICollection<EditionIncludedDlc> IncludedInEditions { get; set; }
        = new List<EditionIncludedDlc>();
}
