using EpicGames.Application.Interfaces;
using EpicGames.Infrastructure.Identity;
using EpicGames.Infrastructure.Persistence;
using EpicGames.Infrastructure.Services;
using EpicGames.Infrastructure.Security;
using System.Security.Claims;

using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace EpicGames.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString =
            configuration.GetConnectionString(
                "DefaultConnection"
            );

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Database connection string is missing."
            );
        }

        // PostgreSQL

        services.AddDbContext<AppDbContext>(options =>
        {
            options.UseNpgsql(connectionString);
        });

        // Data Protection

        services.AddDataProtection();

        // ASP.NET Core Identity

        services.AddIdentityCore<ApplicationUser>(options =>
        {
            options.User.RequireUniqueEmail = true;
            options.SignIn.RequireConfirmedEmail =
    configuration.GetValue<bool>(
        "Auth:RequireConfirmedEmail",
        false
    );

            options.Password.RequiredLength = 8;
            options.Password.RequireDigit = true;
            options.Password.RequireUppercase = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireNonAlphanumeric = false;

            options.Lockout.AllowedForNewUsers = true;
            options.Lockout.MaxFailedAccessAttempts = 5;

            options.Lockout.DefaultLockoutTimeSpan =
                TimeSpan.FromMinutes(15);
        })
        .AddRoles<IdentityRole<Guid>>()
        .AddEntityFrameworkStores<AppDbContext>()
        .AddSignInManager()
        .AddDefaultTokenProviders();
        services.Configure<DataProtectionTokenProviderOptions>(
    options =>
    {
        options.TokenLifespan =
            TimeSpan.FromMinutes(30);
    }
);

        // JWT Settings

        var jwtSettings = new JwtSettings(
            configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException(
                    "JWT Issuer is missing."
                ),

            configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException(
                    "JWT Audience is missing."
                ),

            configuration.GetValue<int>(
                "Jwt:AccessTokenMinutes", 15
            ),

            Convert.FromBase64String(
                configuration["Jwt:Key"]
                    ?? throw new InvalidOperationException(
                        "JWT Key is missing."
                    )
            )
        );

        if (jwtSettings.Key.Length < 32)
        {
            throw new InvalidOperationException(
                "JWT Key must contain at least 32 bytes."
            );
        }

        if (jwtSettings.AccessTokenMinutes is < 1 or > 60)
        {
            throw new InvalidOperationException(
                "Invalid access token lifetime."
            );
        }
        services.AddScoped<ISessionService, SessionService>();
        services.AddScoped<IAdminGameService, AdminGameService>();
        services.AddScoped<IAdminCategoryService,AdminCategoryService>();

        services.AddSingleton(jwtSettings);

        // Authentication

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme =
                JwtBearerDefaults.AuthenticationScheme;

            options.DefaultChallengeScheme =
                JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;

            options.TokenValidationParameters =
                new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,

                    ValidIssuer = jwtSettings.Issuer,

                    ValidAudience = jwtSettings.Audience,

                    IssuerSigningKey =
                        new SymmetricSecurityKey(
                            jwtSettings.Key
                        ),

                    ValidAlgorithms = new[]
                    {
                        SecurityAlgorithms.HmacSha256
                    },

                    NameClaimType = "name",

                    RoleClaimType = "role",

                    ClockSkew = TimeSpan.Zero
                };

            options.Events = new JwtBearerEvents
{
    OnTokenValidated = async context =>
    {
        var userIdValue = context.Principal?
            .FindFirst("sub")?.Value;

        var sessionIdValue = context.Principal?
            .FindFirst("sid")?.Value;

        if (!Guid.TryParse(userIdValue, out var userId) ||
            !Guid.TryParse(sessionIdValue, out var sessionId))
        {
            context.Fail("Invalid session.");
            return;
        }

        var services = context.HttpContext.RequestServices;

        var dbContext =
            services.GetRequiredService<AppDbContext>();

        var userManager =
            services.GetRequiredService<
                UserManager<ApplicationUser>>();

        var user = await userManager.FindByIdAsync(
            userId.ToString()
        );

        if (user is null || !user.IsActive)
        {
            context.Fail("Account unavailable.");
            return;
        }

        if (userManager.Options.SignIn.RequireConfirmedEmail &&
    !user.EmailConfirmed)
{
    context.Fail("Email confirmation is required.");
    return;
}
        var session = await dbContext.RefreshSessions
            .AsNoTracking()
            .SingleOrDefaultAsync(x =>
                x.Id == sessionId &&
                x.UserId == userId
            );

        if (session is null ||
            session.RevokedAt.HasValue ||
            session.ExpiresAt <= DateTimeOffset.UtcNow)
        {
            context.Fail("Session expired or revoked.");
            return;
        }

        var securityStamp =
            await userManager.GetSecurityStampAsync(user);

        if (session.SecurityStamp != securityStamp)
        {
            context.Fail("Session is no longer valid.");
            return;
        }

        // Current roles from database

        if (context.Principal?.Identity
            is ClaimsIdentity identity)
        {
            foreach (var claim in
                identity.FindAll("role").ToList())
            {
                identity.RemoveClaim(claim);
            }

            var roles =
                await userManager.GetRolesAsync(user);

            foreach (var role in roles)
            {
                identity.AddClaim(
                    new Claim("role", role)
                );
            }
        }
    }
};
        });

        // Application Services

        services.AddScoped<IGameService, GameService>();

        services.AddScoped<IWishlistService, WishlistService>();

        services.AddScoped<ICartService, CartService>();

        services.AddScoped<ICheckoutService, CheckoutService>();
        services.AddScoped<IGiftService, GiftService>();
        services.AddScoped<IAchievementService, AchievementService>();
        services.AddScoped<IGameReviewService, GameReviewService>();
        services.AddHostedService<GiftExpirationService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<ILibraryService, LibraryService>();
        services.AddScoped<IHomepageService, HomepageService>();
        services.AddScoped<IAdminHomepageService, AdminHomepageService>();
        services.AddScoped<
    IAccountSecurityService,
    AccountSecurityService
>();

        services.AddScoped<ICatalogFacetService,CatalogFacetService>();
        services.AddScoped<INewsService, NewsService>();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IGameOfferService,GameOfferService>();
        services.AddScoped<
    IGamePromotionService,
    GamePromotionService
>();

        services.AddSingleton<JwtTokenService>();

        return services;
    }
}
