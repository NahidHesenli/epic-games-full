namespace EpicGames.Application.DTOs.Auth;

public record SessionAuthResponse(
    string AccessToken,
    DateTimeOffset ExpiresAt,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAt,
    UserDto User
);

public record CookieSessionAuthResponse(
    string AccessToken,
    DateTimeOffset ExpiresAt,
    DateTimeOffset RefreshTokenExpiresAt,
    UserDto User
);

public record AccountResult(
    bool Succeeded,
    IReadOnlyList<string> Errors
);
