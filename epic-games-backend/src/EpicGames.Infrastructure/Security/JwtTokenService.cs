using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

using EpicGames.Application.DTOs.Auth;
using Microsoft.IdentityModel.Tokens;

namespace EpicGames.Infrastructure.Security;

public class JwtTokenService
{
    private readonly JwtSettings _settings;

    public JwtTokenService(JwtSettings settings)
    {
        _settings = settings;
    }

    public AuthResponse GenerateToken(
    UserDto user,
    Guid sessionId)
    {
        var now = DateTimeOffset.UtcNow;

        var expiresAt = now.AddMinutes(
            _settings.AccessTokenMinutes
        );

        var claims = new List<Claim>
        {
            new(
                JwtRegisteredClaimNames.Sub,
                user.Id.ToString()
            ),

            new(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString()
            ),

            new(
                JwtRegisteredClaimNames.Iat,
                now.ToUnixTimeSeconds().ToString(),
                ClaimValueTypes.Integer64
            ),

            new("name", user.DisplayName),
            new("sid", sessionId.ToString()),
        };

        foreach (var role in user.Roles)
        {
            claims.Add(new Claim("role", role));
        }

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(_settings.Key),
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials
        );

        var accessToken =
            new JwtSecurityTokenHandler()
                .WriteToken(token);

        return new AuthResponse(
            accessToken,
            expiresAt,
            user
        );
    }
}