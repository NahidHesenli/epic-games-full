using EpicGames.Domain.Enums;

namespace EpicGames.Domain.Entities;

public class SystemRequirement : BaseEntity
{
    public int GameId { get; set; }

    public RequirementType Type { get; set; }

    public string OS { get; set; } = string.Empty;

    public string Processor { get; set; } = string.Empty;

    public string Memory { get; set; } = string.Empty;

    public string Graphics { get; set; } = string.Empty;

    public string Storage { get; set; } = string.Empty;

    public string? DirectX { get; set; }

    public string? AdditionalNotes { get; set; }

    public Game Game { get; set; } = null!;
}