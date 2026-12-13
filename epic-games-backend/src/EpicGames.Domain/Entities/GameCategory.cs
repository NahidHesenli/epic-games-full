namespace EpicGames.Domain.Entities;

public class GameCategory
{
    public int GameId { get; set; }

    public int CategoryId { get; set; }

    public Game Game { get; set; } = null!;

    public Category Category { get; set; } = null!;
}