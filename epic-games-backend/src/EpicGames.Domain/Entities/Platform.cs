namespace EpicGames.Domain.Entities;

public class Platform : BaseEntity, ICatalogFacet
{
    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;
}