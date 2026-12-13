using EpicGames.Application.DTOs.Auth;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EpicGames.API.Controllers;

[ApiController]
[AllowAnonymous]
[EnableRateLimiting("email-security")]
[Route("api/auth")]
public class AccountSecurityController : ControllerBase
{
    private readonly IAccountSecurityService _service;

    public AccountSecurityController(
        IAccountSecurityService service)
    {
        _service = service;
    }

    [HttpPost("resend-confirmation")]
    public async Task<IActionResult> ResendConfirmation(
        AccountEmailRequest request,
        CancellationToken ct)
    {
        await _service.SendConfirmationAsync(
            request.Email,
            ct
        );

        return Accepted(new
        {
            message =
                "If the account is eligible, an email will be sent."
        });
    }

    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail(
        ConfirmEmailRequest request,
        CancellationToken ct)
    {
        var result = await _service.ConfirmEmailAsync(
            request,
            ct
        );

        if (!result.Succeeded)
        {
            return BadRequest(new
            {
                errors = result.Errors
            });
        }

        return Ok(new
        {
            message = "Email confirmed successfully."
        });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
        AccountEmailRequest request,
        CancellationToken ct)
    {
        await _service.ForgotPasswordAsync(
            request.Email,
            ct
        );

        return Accepted(new
        {
            message =
                "If the account is eligible, an email will be sent."
        });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(
        ResetPasswordRequest request,
        CancellationToken ct)
    {
        var result = await _service.ResetPasswordAsync(
            request,
            ct
        );

        if (!result.Succeeded)
        {
            return BadRequest(new
            {
                errors = result.Errors
            });
        }

        return Ok(new
        {
            message =
                "Password reset successfully. Please sign in again."
        });
    }
}