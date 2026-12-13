namespace EpicGames.Application.DTOs.Auth;

public record ActiveSessionDto(
    Guid Id,
    DateTimeOffset CreatedAt,
    DateTimeOffset ExpiresAt,
    DateTimeOffset? LastUsedAt,
    bool IsCurrent
);