namespace EpicGames.Domain.Entities;

public class GameReview
{
    public int Id { get; set; }
    public int GameId { get; set; }
    public Guid UserId { get; set; }
    public int Score { get; set; }
    public string Comment { get; set; } = string.Empty;
    public string[] Tags { get; set; } = [];
    public DateTimeOffset UpdatedAt { get; set; }
}
