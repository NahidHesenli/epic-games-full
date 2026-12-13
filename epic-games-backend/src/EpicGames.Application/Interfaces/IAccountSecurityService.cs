using EpicGames.Application.DTOs.Auth;

namespace EpicGames.Application.Interfaces;

public interface IAccountSecurityService
{
    Task SendConfirmationAsync(
        string email,
        CancellationToken ct = default
    );

    Task<AccountResult> ConfirmEmailAsync(
        ConfirmEmailRequest request,
        CancellationToken ct = default
    );

    Task ForgotPasswordAsync(
        string email,
        CancellationToken ct = default
    );

    Task<AccountResult> ResetPasswordAsync(
        ResetPasswordRequest request,
        CancellationToken ct = default
    );
}