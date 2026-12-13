using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class GameMedia : BaseEntity
{
    public int GameId { get; set; }

    public MediaType Type { get; set; }

    public string Url { get; set; } = string.Empty;

    public string? ThumbnailUrl { get; set; }

    public int DisplayOrder { get; set; }

    public Game Game { get; set; } = null!;
}