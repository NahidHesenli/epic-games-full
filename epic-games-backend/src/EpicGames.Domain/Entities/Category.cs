namespace EpicGames.Domain.Entities;

public class Category : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? ImageUrl { get; set; }

    public ICollection<GameCategory> GameCategories
        { get; set; } = new List<GameCategory>();
}