namespace EpicGames.Application.DTOs.Auth;

public record UserDto(
    Guid Id,
    string DisplayName,
    string Email,
    string? AvatarUrl,
    DateTimeOffset CreatedAt,
    IReadOnlyList<string> Roles,
    bool EmailConfirmed = false
);

public record AuthResponse(
    string AccessToken,
    DateTimeOffset ExpiresAt,
    UserDto User
);

public record RegisterResult(
    bool Succeeded,
    IReadOnlyList<string> Errors
);