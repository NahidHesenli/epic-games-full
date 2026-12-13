using System.Security.Cryptography;
using System.Text;

using EpicGames.Application.DTOs.Auth;
using EpicGames.Application.Interfaces;
using EpicGames.Infrastructure.Identity;
using EpicGames.Infrastructure.Persistence;
using EpicGames.Infrastructure.Security;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class SessionService : ISessionService
{
    private readonly AppDbContext _context;

    private readonly UserManager<ApplicationUser> _userManager;

    private readonly IAuthService _authService;

    private readonly JwtTokenService _jwtTokenService;

    private const int RefreshTokenDays = 7;

    public SessionService(
        AppDbContext context,
        UserManager<ApplicationUser> userManager,
        IAuthService authService,
        JwtTokenService jwtTokenService)
    {
        _context = context;
        _userManager = userManager;
        _authService = authService;
        _jwtTokenService = jwtTokenService;
    }

    public async Task<SessionAuthResponse?> CreateAsync(
        UserDto userDto)
    {
        var user = await _userManager.FindByIdAsync(
            userDto.Id.ToString()
        );

        if (user is null || !user.IsActive)
        {
            return null;
        }
        if (_userManager.Options.SignIn.RequireConfirmedEmail &&
    !user.EmailConfirmed)
{
    return null;
}

        var refreshToken = GenerateRefreshToken();

        var session = new RefreshSession
        {
            UserId = user.Id,

            TokenHash = HashToken(refreshToken),

            SecurityStamp =
                await _userManager.GetSecurityStampAsync(user),

            CreatedAt = DateTimeOffset.UtcNow,

            ExpiresAt = DateTimeOffset.UtcNow
                .AddDays(RefreshTokenDays)
        };

        _context.RefreshSessions.Add(session);

        await _context.SaveChangesAsync();

        return CreateResponse(
            userDto,
            session,
            refreshToken
        );
    }

    public async Task<SessionAuthResponse?> RefreshAsync(
    string refreshToken)
{
    var tokenHash = HashToken(refreshToken);

    var session = await _context.RefreshSessions
        .AsNoTracking()
        .SingleOrDefaultAsync(x =>
            x.TokenHash == tokenHash
        );

    var now = DateTimeOffset.UtcNow;

    // REPLAY DETECTION

    if (session is null)
    {
        await RevokeReplayedTokenAsync(tokenHash);

        return null;
    }

    if (session.RevokedAt.HasValue ||
        session.ExpiresAt <= now)
    {
        return null;
    }

    var user = await _userManager.FindByIdAsync(
        session.UserId.ToString()
    );

    if (user is null || !user.IsActive)
    {
        return null;
    }

    if (_userManager.Options.SignIn.RequireConfirmedEmail &&
        !user.EmailConfirmed)
    {
        return null;
    }

    var securityStamp =
        await _userManager.GetSecurityStampAsync(user);

    if (session.SecurityStamp != securityStamp)
    {
        return null;
    }

    var userDto =
        await _authService.GetUserAsync(user.Id);

    if (userDto is null)
    {
        return null;
    }

    // GENERATE NEW REFRESH TOKEN

    var newRefreshToken = GenerateRefreshToken();

    var newHash = HashToken(newRefreshToken);

    await using (var transaction =
        await _context.Database.BeginTransactionAsync())
    {
        var affectedRows = await _context.RefreshSessions
            .Where(x =>
                x.Id == session.Id &&
                x.UserId == user.Id &&
                x.TokenHash == tokenHash &&
                x.SecurityStamp == securityStamp &&
                x.RevokedAt == null &&
                x.ExpiresAt > DateTimeOffset.UtcNow
            )
            .ExecuteUpdateAsync(setters => setters

                .SetProperty(
                    x => x.TokenHash,
                    newHash
                )

                .SetProperty(
                    x => x.LastUsedAt,
                    (DateTimeOffset?)now
                )
            );

        if (affectedRows == 1)
        {
            // SAVE PREVIOUS TOKEN HASH

            _context.UsedRefreshTokens.Add(
                new UsedRefreshToken
                {
                    TokenHash = tokenHash,
                    SessionId = session.Id,
                    UsedAt = now
                }
            );

            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            session.TokenHash = newHash;
            session.LastUsedAt = now;

            return CreateResponse(
                userDto,
                session,
                newRefreshToken
            );
        }

        await transaction.RollbackAsync();
    }

    // CONCURRENT REFRESH OR REVOCATION

    await RevokeReplayedTokenAsync(tokenHash);

    return null;
}
private async Task RevokeReplayedTokenAsync(
    string tokenHash)
{
    var usedToken = await _context.UsedRefreshTokens
        .AsNoTracking()
        .SingleOrDefaultAsync(x =>
            x.TokenHash == tokenHash
        );

    if (usedToken is null)
    {
        return;
    }

    var now = DateTimeOffset.UtcNow;

    await _context.RefreshSessions
        .Where(x =>
            x.Id == usedToken.SessionId &&
            x.RevokedAt == null &&
            x.ExpiresAt > now
        )
        .ExecuteUpdateAsync(setters =>
            setters.SetProperty(
                x => x.RevokedAt,
                (DateTimeOffset?)now
            )
        );
}
public async Task<IReadOnlyList<ActiveSessionDto>>
    GetActiveSessionsAsync(
        Guid userId,
        Guid currentSessionId)
{
    var user = await _userManager.FindByIdAsync(
        userId.ToString()
    );

    if (user is null || !user.IsActive)
    {
        return Array.Empty<ActiveSessionDto>();
    }

    var stamp = await _userManager
        .GetSecurityStampAsync(user);

    var now = DateTimeOffset.UtcNow;

    return await _context.RefreshSessions
        .AsNoTracking()
        .Where(x =>
            x.UserId == userId &&
            x.SecurityStamp == stamp &&
            x.RevokedAt == null &&
            x.ExpiresAt > now
        )
        .OrderByDescending(x =>
            x.Id == currentSessionId
        )
        .ThenByDescending(x => x.CreatedAt)
        .Select(x => new ActiveSessionDto(
            x.Id,
            x.CreatedAt,
            x.ExpiresAt,
            x.LastUsedAt,
            x.Id == currentSessionId
        ))
        .ToListAsync();
}
public async Task<bool> RevokeSessionAsync(
    Guid userId,
    Guid sessionId)
{
    var now = DateTimeOffset.UtcNow;

    var affectedRows = await _context.RefreshSessions
        .Where(x =>
            x.Id == sessionId &&
            x.UserId == userId &&
            x.RevokedAt == null &&
            x.ExpiresAt > now
        )
        .ExecuteUpdateAsync(setters =>
            setters.SetProperty(
                x => x.RevokedAt,
                (DateTimeOffset?)now
            )
        );

    return affectedRows > 0;
}
public async Task RevokeAllAsync(Guid userId)
{
    var now = DateTimeOffset.UtcNow;

    await _context.RefreshSessions
        .Where(x =>
            x.UserId == userId &&
            x.RevokedAt == null
        )
        .ExecuteUpdateAsync(setters =>
            setters.SetProperty(
                x => x.RevokedAt,
                (DateTimeOffset?)now
            )
        );
}

    public async Task RevokeAsync(string refreshToken)
    {
        var hash = HashToken(refreshToken);

        var now = DateTimeOffset.UtcNow;

        await _context.RefreshSessions
            .Where(x =>
                x.TokenHash == hash &&
                x.RevokedAt == null
            )
            .ExecuteUpdateAsync(setters =>
                setters.SetProperty(
                    x => x.RevokedAt,
                    (DateTimeOffset?)now
                )
            );
    }

    private SessionAuthResponse CreateResponse(
        UserDto user,
        RefreshSession session,
        string refreshToken)
    {
        var accessToken =
            _jwtTokenService.GenerateToken(
                user,
                session.Id
            );

        return new SessionAuthResponse(
            accessToken.AccessToken,
            accessToken.ExpiresAt,
            refreshToken,
            session.ExpiresAt,
            user
        );
    }

    private static string GenerateRefreshToken()
    {
        var bytes =
            RandomNumberGenerator.GetBytes(64);

        return Convert.ToBase64String(bytes);
    }

    private static string HashToken(string token)
    {
        var bytes = Encoding.UTF8.GetBytes(token);

        var hash = SHA256.HashData(bytes);

        return Convert.ToHexString(hash);
    }
}