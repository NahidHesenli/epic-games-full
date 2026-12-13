using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class HomepageSection : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public HomepageSectionType SectionType { get; set; }
    public HomepageSectionSource Source { get; set; }
    public int DisplayOrder { get; set; }
    public int MaxItems { get; set; } = 12;
    public bool IsPublished { get; set; }
    public DateTimeOffset? VisibleFrom { get; set; }
    public DateTimeOffset? VisibleUntil { get; set; }
    public ICollection<HomepageSectionItem> Items { get; set; } = new List<HomepageSectionItem>();
}
