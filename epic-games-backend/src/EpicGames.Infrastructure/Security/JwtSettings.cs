namespace EpicGames.Infrastructure.Security;

public sealed record JwtSettings(
    string Issuer,
    string Audience,
    int AccessTokenMinutes,
    byte[] Key
);