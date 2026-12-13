using EpicGames.Application.DTOs.Auth;
using EpicGames.Application.Interfaces;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private const string RefreshCookieName = "egs_refresh";
    private readonly IAuthService _authService;

    private readonly ISessionService _sessionService;
    private readonly IWebHostEnvironment _environment;

    public AuthController(
        IAuthService authService,
        ISessionService sessionService,
        IWebHostEnvironment environment)
    {
        _authService = authService;
        _sessionService = sessionService;
        _environment = environment;
    }

    [HttpPost("register")]
[AllowAnonymous]
[EnableRateLimiting("auth")]
public async Task<IActionResult> Register(
    RegisterRequest request,
    [FromServices] IAccountSecurityService securityService,
    CancellationToken ct)
{
    var result =
        await _authService.RegisterAsync(request);

    if (!result.Succeeded)
    {
        return BadRequest(new
        {
            errors = result.Errors
        });
    }

    await securityService.SendConfirmationAsync(
        request.Email,
        ct
    );

    return StatusCode(201, new
    {
        message = "Account created successfully."
    });
}

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(
        LoginRequest request)
    {
        var user =
            await _authService.LoginAsync(request);

        if (user is null)
        {
            return Unauthorized(new
            {
                message = "Invalid credentials or account unavailable."
            });
        }

        if (request.UseCookie &&
            Request.Cookies.TryGetValue(
                RefreshCookieName,
                out var existingRefreshToken
            ) &&
            !string.IsNullOrWhiteSpace(existingRefreshToken))
        {
            await _sessionService.RevokeAsync(existingRefreshToken);
        }

        var session =
            await _sessionService.CreateAsync(user);

        if (session is null)
        {
            return Unauthorized();
        }

        Response.Headers["Cache-Control"] = "no-store";

        if (!request.UseCookie)
        {
            return Ok(session);
        }

        SetRefreshCookie(
            session.RefreshToken,
            session.RefreshTokenExpiresAt,
            request.RememberMe
        );

        return Ok(ToCookieResponse(session));
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting("session")]
    public async Task<IActionResult> Refresh(
        RefreshRequest request)
    {
        var cookieToken = Request.Cookies[RefreshCookieName];
        if (string.IsNullOrWhiteSpace(request.RefreshToken) &&
            !Request.Headers.ContainsKey("X-CSRF-Protection"))
        {
            return BadRequest(new { message = "CSRF protection header is required." });
        }
        var refreshToken = string.IsNullOrWhiteSpace(request.RefreshToken)
            ? cookieToken
            : request.RefreshToken;

        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            DeleteRefreshCookie();
            return Unauthorized(new
            {
                message = "Invalid or expired refresh token."
            });
        }

        var session = await _sessionService.RefreshAsync(refreshToken);

        if (session is null)
        {
            if (!string.IsNullOrWhiteSpace(cookieToken))
            {
                DeleteRefreshCookie();
            }

            return Unauthorized(new
            {
                message = "Invalid or expired refresh token."
            });
        }

        Response.Headers["Cache-Control"] = "no-store";

        if (string.IsNullOrWhiteSpace(request.RefreshToken))
        {
            SetRefreshCookie(
                session.RefreshToken,
                session.RefreshTokenExpiresAt,
                request.RememberMe
            );

            return Ok(ToCookieResponse(session));
        }

        return Ok(session);
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    [EnableRateLimiting("session")]
    public async Task<IActionResult> Logout(
        RefreshRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.RefreshToken) &&
            !Request.Headers.ContainsKey("X-CSRF-Protection"))
        {
            return BadRequest(new { message = "CSRF protection header is required." });
        }

        var refreshToken = string.IsNullOrWhiteSpace(request.RefreshToken)
            ? Request.Cookies[RefreshCookieName]
            : request.RefreshToken;

        if (!string.IsNullOrWhiteSpace(refreshToken))
        {
            await _sessionService.RevokeAsync(refreshToken);
        }

        DeleteRefreshCookie();

        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var user =
            await _authService.GetUserAsync(userId);

        return user is null
            ? Unauthorized()
            : Ok(user);
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile(
        UpdateProfileRequest request)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result =
            await _authService.UpdateProfileAsync(
                userId,
                request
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
            message = "Profile updated successfully."
        });
    }

    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ChangePassword(
        ChangePasswordRequest request)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result =
            await _authService.ChangePasswordAsync(
                userId,
                request
            );

        if (!result.Succeeded)
        {
            return BadRequest(new
            {
                errors = result.Errors
            });
        }

        DeleteRefreshCookie();
        return Ok(new
        {
            message = "Password changed. Please sign in again."
        });
    }

    [HttpGet("admin-check")]
    [Authorize(Roles = "Admin")]
    public IActionResult AdminCheck()
    {
        return Ok(new
        {
            message = "Admin access granted."
        });
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(
            User.FindFirst("sub")?.Value,
            out userId
        );
    }

    private CookieSessionAuthResponse ToCookieResponse(
        SessionAuthResponse session)
    {
        return new CookieSessionAuthResponse(
            session.AccessToken,
            session.ExpiresAt,
            session.RefreshTokenExpiresAt,
            session.User
        );
    }

    private void SetRefreshCookie(
        string refreshToken,
        DateTimeOffset expiresAt,
        bool rememberMe)
    {
        Response.Cookies.Append(
            RefreshCookieName,
            refreshToken,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = !_environment.IsDevelopment() || Request.IsHttps,
                SameSite = SameSiteMode.Strict,
                Path = "/api/auth",
                IsEssential = true,
                Expires = rememberMe ? expiresAt : null
            }
        );
    }

    private void DeleteRefreshCookie()
    {
        Response.Cookies.Delete(
            RefreshCookieName,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = !_environment.IsDevelopment() || Request.IsHttps,
                SameSite = SameSiteMode.Strict,
                Path = "/api/auth",
                IsEssential = true
            }
        );
    }
    private bool TryGetSessionId(out Guid sessionId)
{
    return Guid.TryParse(
        User.FindFirst("sid")?.Value,
        out sessionId
    );
}
    [HttpGet("sessions")]
[Authorize]
public async Task<IActionResult> GetSessions()
{
    if (!TryGetUserId(out var userId) ||
        !TryGetSessionId(out var sessionId))
    {
        return Unauthorized();
    }

    var sessions =
        await _sessionService.GetActiveSessionsAsync(
            userId,
            sessionId
        );

    Response.Headers["Cache-Control"] = "no-store";

    return Ok(sessions);
}
[HttpDelete("sessions/{sessionId:guid}")]
[Authorize]
public async Task<IActionResult> RevokeSession(
    Guid sessionId)
{
    if (!TryGetUserId(out var userId))
    {
        return Unauthorized();
    }

    var result =
        await _sessionService.RevokeSessionAsync(
            userId,
            sessionId
        );

    if (!result)
    {
        return NotFound(new
        {
            message = "Active session not found."
        });
    }

    if (TryGetSessionId(out var currentSessionId) && currentSessionId == sessionId)
    {
        DeleteRefreshCookie();
    }
    return NoContent();
}
[HttpPost("logout-all")]
[Authorize]
public async Task<IActionResult> LogoutAll()
{
    if (!TryGetUserId(out var userId))
    {
        return Unauthorized();
    }

    await _sessionService.RevokeAllAsync(userId);
    DeleteRefreshCookie();

    return NoContent();
}
}
