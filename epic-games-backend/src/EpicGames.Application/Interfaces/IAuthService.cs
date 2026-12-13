using EpicGames.Application.DTOs.Auth;

namespace EpicGames.Application.Interfaces;

public interface IAuthService
{
    Task<RegisterResult> RegisterAsync(
        RegisterRequest request
    );

    Task<UserDto?> LoginAsync(
        LoginRequest request
    );

    Task<UserDto?> GetUserAsync(
        Guid userId
    );

    Task<AccountResult> UpdateProfileAsync(
        Guid userId,
        UpdateProfileRequest request
    );

    Task<AccountResult> ChangePasswordAsync(
        Guid userId,
        ChangePasswordRequest request
    );
}