namespace EpicGames.Domain.Entities;

public class HeroSlide : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public string ButtonText { get; set; } = string.Empty;
    public int? GameId { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsPublished { get; set; }
    public DateTimeOffset? VisibleFrom { get; set; }
    public DateTimeOffset? VisibleUntil { get; set; }
    public Game? Game { get; set; }
}
