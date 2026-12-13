using EpicGames.Application.DTOs.Auth;
using EpicGames.Application.Interfaces;
using EpicGames.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;

namespace EpicGames.Infrastructure.Services;

public class AccountSecurityService
    : IAccountSecurityService
{
    private readonly UserManager<ApplicationUser> _userManager;

    private readonly IAccountEmailSender _emailSender;

    private readonly ILogger<AccountSecurityService> _logger;

    public AccountSecurityService(
        UserManager<ApplicationUser> userManager,
        IAccountEmailSender emailSender,
        ILogger<AccountSecurityService> logger)
    {
        _userManager = userManager;
        _emailSender = emailSender;
        _logger = logger;
    }

    // SEND CONFIRMATION EMAIL

    public async Task SendConfirmationAsync(
        string email,
        CancellationToken ct = default)
    {
        var user = await _userManager.FindByEmailAsync(
            email.Trim()
        );

        if (user is null ||
            !user.IsActive ||
            user.EmailConfirmed)
        {
            return;
        }

        var token =
            await _userManager
                .GenerateEmailConfirmationTokenAsync(user);

        var message =
            $"Hello {user.DisplayName},\n\n" +
            "Confirm your email using the token below:\n\n" +
            $"{token}\n\n" +
            "This token expires in 30 minutes.\n" +
            "Do not share this token with anyone.";

        await SendSafelyAsync(
            user.Email!,
            "Confirm your email",
            message,
            ct
        );
    }

    // CONFIRM EMAIL

    public async Task<AccountResult> ConfirmEmailAsync(
        ConfirmEmailRequest request,
        CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();

        var user = await _userManager.FindByEmailAsync(
            request.Email.Trim()
        );

        if (user is null || !user.IsActive)
        {
            return Fail(
                "Invalid or expired confirmation token."
            );
        }

        var result = await _userManager.ConfirmEmailAsync(
            user,
            request.Token
        );

        if (!result.Succeeded)
        {
            return Fail(
                "Invalid or expired confirmation token."
            );
        }

        return Success();
    }

    // FORGOT PASSWORD

    public async Task ForgotPasswordAsync(
        string email,
        CancellationToken ct = default)
    {
        var user = await _userManager.FindByEmailAsync(
            email.Trim()
        );

        if (user is null ||
            !user.IsActive ||
            !user.EmailConfirmed)
        {
            return;
        }

        var token = await _userManager
            .GeneratePasswordResetTokenAsync(user);

        var message =
            $"Hello {user.DisplayName},\n\n" +
            "A password reset was requested for your account.\n\n" +
            $"Reset token:\n{token}\n\n" +
            "This token expires in 30 minutes.\n" +
            "If you did not request this, ignore this email.";

        await SendSafelyAsync(
            user.Email!,
            "Reset your password",
            message,
            ct
        );
    }

    // RESET PASSWORD

    public async Task<AccountResult> ResetPasswordAsync(
        ResetPasswordRequest request,
        CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();

        if (request.NewPassword != request.ConfirmPassword)
        {
            return Fail("Passwords do not match.");
        }

        var user = await _userManager.FindByEmailAsync(
            request.Email.Trim()
        );

        if (user is null ||
            !user.IsActive ||
            !user.EmailConfirmed)
        {
            return Fail(
                "Invalid or expired reset token."
            );
        }

        var result = await _userManager.ResetPasswordAsync(
            user,
            request.Token,
            request.NewPassword
        );

        if (!result.Succeeded)
        {
            return new AccountResult(
                false,
                result.Errors
                    .Select(x => x.Description)
                    .ToArray()
            );
        }

        return Success();
    }

    // EMAIL DELIVERY

    private async Task SendSafelyAsync(
        string email,
        string subject,
        string message,
        CancellationToken ct)
    {
        try
        {
            await _emailSender.SendAsync(
                email,
                subject,
                message,
                ct
            );
        }
        catch (OperationCanceledException)
            when (ct.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception)
        {
            // Never log passwords, tokens or email content.

            _logger.LogWarning(
                "Account security email delivery failed."
            );
        }
    }

    private static AccountResult Success()
    {
        return new AccountResult(
            true,
            Array.Empty<string>()
        );
    }

    private static AccountResult Fail(string message)
    {
        return new AccountResult(
            false,
            new[] { message }
        );
    }
}