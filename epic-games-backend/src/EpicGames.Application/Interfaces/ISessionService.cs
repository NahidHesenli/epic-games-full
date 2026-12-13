using EpicGames.Application.DTOs.Auth;

namespace EpicGames.Application.Interfaces;

public interface ISessionService
{
    Task<SessionAuthResponse?> CreateAsync(
        UserDto user
    );

    Task<SessionAuthResponse?> RefreshAsync(
        string refreshToken
    );

    Task RevokeAsync(
        string refreshToken
    );

    Task<IReadOnlyList<ActiveSessionDto>> GetActiveSessionsAsync(
        Guid userId,
        Guid currentSessionId
    );

    Task<bool> RevokeSessionAsync(
        Guid userId,
        Guid sessionId
    );

    Task RevokeAllAsync(
        Guid userId
    );
}