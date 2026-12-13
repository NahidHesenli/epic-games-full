using EpicGames.Application.DTOs.Auth;
using EpicGames.Application.Interfaces;
using EpicGames.Infrastructure.Identity;
using EpicGames.Infrastructure.Persistence;
using EpicGames.Infrastructure.Security;

using Microsoft.AspNetCore.Identity;

namespace EpicGames.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;

    private readonly SignInManager<ApplicationUser> _signInManager;


    private readonly AppDbContext _context;

    public AuthService(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    AppDbContext context)
{
    _userManager = userManager;
    _signInManager = signInManager;
    _context = context;
}

    public async Task<RegisterResult> RegisterAsync(
        RegisterRequest request)
    {
        var email = request.Email.Trim();

        var displayName = request.DisplayName.Trim();

        if (displayName.Length < 3)
        {
            return new RegisterResult(
                false,
                new[] { "Invalid display name." }
            );
        }

        if (request.Password != request.ConfirmPassword)
        {
            return new RegisterResult(
                false,
                new[] { "Passwords do not match." }
            );
        }

        var existingUser =
            await _userManager.FindByEmailAsync(email);

        if (existingUser is not null)
        {
            return new RegisterResult(
                false,
                new[] { "Unable to register this account." }
            );
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = email,
            Email = email,
            DisplayName = displayName,
            CreatedAt = DateTimeOffset.UtcNow,
            IsActive = true
        };

        var result = await _userManager.CreateAsync(
            user,
            request.Password
        );

        if (!result.Succeeded)
        {
            return new RegisterResult(
                false,
                result.Errors
                    .Select(x => x.Description)
                    .ToArray()
            );
        }

        var roleResult =
            await _userManager.AddToRoleAsync(
                user, "User"
            );

        if (!roleResult.Succeeded)
        {
            return new RegisterResult(
                false,
                new[] { "Unable to assign user role." }
            );
        }

        await transaction.CommitAsync();

        return new RegisterResult(
            true,
            Array.Empty<string>()
        );
    }

    public async Task<UserDto?> LoginAsync(
    LoginRequest request)
{
    var user =
        await _userManager.FindByEmailAsync(
            request.Email.Trim()
        );

    if (user is null || !user.IsActive)
    {
        return null;
    }

    var result =
        await _signInManager.CheckPasswordSignInAsync(
            user,
            request.Password,
            lockoutOnFailure: true
        );

    if (!result.Succeeded || user.TwoFactorEnabled)
    {
        return null;
    }

    return await MapUserAsync(user);
}

    public async Task<UserDto?> GetUserAsync(
        Guid userId)
    {
        var user = await _userManager.FindByIdAsync(
            userId.ToString()
        );

        if (user is null || !user.IsActive)
        {
            return null;
        }

        return await MapUserAsync(user);
    }

   private async Task<UserDto> MapUserAsync(
    ApplicationUser user)
{
    var roles = await _userManager.GetRolesAsync(user);

    return new UserDto(
        user.Id,
        user.DisplayName,
        user.Email!,
        user.AvatarUrl,
        user.CreatedAt,
        roles.ToArray(),
        user.EmailConfirmed
    );
}
    public async Task<AccountResult> UpdateProfileAsync(
    Guid userId,
    UpdateProfileRequest request)
{
    var user = await _userManager.FindByIdAsync(
        userId.ToString()
    );

    if (user is null || !user.IsActive)
    {
        return new AccountResult(
            false,
            new[] { "Account unavailable." }
        );
    }

    var displayName = request.DisplayName.Trim();

    if (displayName.Length < 3 ||
        displayName.Length > 24)
    {
        return new AccountResult(
            false,
            new[] { "Invalid display name." }
        );
    }

    user.DisplayName = displayName;

    var result = await _userManager.UpdateAsync(user);

    return new AccountResult(
        result.Succeeded,
        result.Errors
            .Select(x => x.Description)
            .ToArray()
    );
}
public async Task<AccountResult> ChangePasswordAsync(
    Guid userId,
    ChangePasswordRequest request)
{
    var user = await _userManager.FindByIdAsync(
        userId.ToString()
    );

    if (user is null || !user.IsActive)
    {
        return new AccountResult(
            false,
            new[] { "Account unavailable." }
        );
    }

    if (request.NewPassword != request.ConfirmPassword)
    {
        return new AccountResult(
            false,
            new[] { "Passwords do not match." }
        );
    }

    if (request.CurrentPassword == request.NewPassword)
    {
        return new AccountResult(
            false,
            new[] { "Choose a different password." }
        );
    }

    var result = await _userManager.ChangePasswordAsync(
        user,
        request.CurrentPassword,
        request.NewPassword
    );

    return new AccountResult(
        result.Succeeded,
        result.Errors
            .Select(x => x.Description)
            .ToArray()
    );
}
}