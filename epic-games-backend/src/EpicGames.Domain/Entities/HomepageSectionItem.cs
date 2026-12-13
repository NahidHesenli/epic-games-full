namespace EpicGames.Domain.Entities;

public class HomepageSectionItem : BaseEntity
{
    public int HomepageSectionId { get; set; }
    public int GameId { get; set; }
    public int DisplayOrder { get; set; }
    public HomepageSection HomepageSection { get; set; } = null!;
    public Game Game { get; set; } = null!;
}
