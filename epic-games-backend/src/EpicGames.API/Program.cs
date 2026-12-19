using Microsoft.AspNetCore.DataProtection;
using EpicGames.Infrastructure;
using EpicGames.Infrastructure.Persistence;
using EpicGames.Infrastructure.Persistence.Seeders;
using EpicGames.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using EpicGames.Application.Interfaces;
using EpicGames.Infrastructure.Services;
using Microsoft.Extensions.FileProviders;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.OpenApi.Models;
using System.Threading.RateLimiting;
using EpicGames.API.ExceptionHandlers;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration["Auth:RequireConfirmedEmail"]
    ??= builder.Environment.IsDevelopment()
        ? "false"
        : "true";

builder.Services.AddControllers();
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? (builder.Environment.IsDevelopment()
        ? new[] { "http://localhost:5173" }
        : Array.Empty<string>());

if (allowedOrigins.Length > 0)
{
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("Frontend", policy =>
        {
            policy
                .WithOrigins(allowedOrigins)
                .AllowCredentials()
                .AllowAnyHeader()
                .AllowAnyMethod();
        });
    });
}
builder.Services.AddExceptionHandler<
    GlobalExceptionHandler
>();

builder.Services.AddProblemDetails();

builder.Services.AddEndpointsApiExplorer();

// Swagger

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Epic Games API",
        Version = "v1"
    });

    options.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",

            Description = "Enter your JWT access token."
        }
    );

    options.AddSecurityRequirement(
        new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        }
    );
});

// Authorization

builder.Services.AddAuthorization();

// Rate Limiting

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;

    options.AddPolicy("gift-send", context => RateLimitPartition.GetFixedWindowLimiter(
        context.User.FindFirst("sub")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        }));

    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString()
                ?? "unknown",

            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }
        )
    );
    options.AddPolicy("session", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }
        )
    );
    options.AddPolicy("email-security", context =>
    RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString()
            ?? "unknown",

        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,

            Window = TimeSpan.FromMinutes(1),

            QueueLimit = 0,

            AutoReplenishment = true
        }
    )
);
});

// Infrastructure

builder.Services.AddInfrastructure(
    builder.Configuration
);

var storagePath = builder.Configuration["Storage:DataPath"];
if (!string.IsNullOrWhiteSpace(storagePath))
{
    var keyDirectory = Directory.CreateDirectory(Path.Combine(storagePath, "keys"));
    builder.Services.AddDataProtection()
        .PersistKeysToFileSystem(keyDirectory)
        .SetApplicationName("EpicGames");
}
var legacyMediaPath = builder.Configuration["Storage:LegacyMediaPath"];
if (string.IsNullOrWhiteSpace(legacyMediaPath) && Path.IsPathFullyQualified(storagePath ?? ""))
    legacyMediaPath = Path.Combine(storagePath!, "uploads");

builder.Services.AddSingleton<CloudinaryMediaStorage>();
builder.Services.AddSingleton<IImageUploadService, CloudinaryImageUploadService>();
builder.Services.AddSingleton<CloudinaryVideoUploadService>();

string? emailPickupRoot =
    builder.Environment.IsDevelopment()
        ? Path.Combine(
            builder.Environment.ContentRootPath,
            "App_Data",
            "mail"
        )
        : null;

builder.Services.AddSingleton<IAccountEmailSender>(
    new AccountEmailSender(
        builder.Configuration,
        emailPickupRoot
    )
);

var app = builder.Build();
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api"))
    {
        context.Response.OnStarting(() =>
        {
            context.Response.Headers.CacheControl = "no-store";
            return Task.CompletedTask;
        });
    }
    await next();
});

// Middleware

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

var uploadContentTypes =
    new FileExtensionContentTypeProvider(
        new Dictionary<string, string>(
            StringComparer.OrdinalIgnoreCase
        )
        {
            [".webp"] = "image/webp",
            [".mp4"] = "video/mp4",
            [".webm"] = "video/webm"
        }
    );

// Serve older media from an explicitly configured directory during migration.
if (Path.IsPathFullyQualified(legacyMediaPath ?? "") && Directory.Exists(legacyMediaPath))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(legacyMediaPath!),
        RequestPath = "/uploads",
        ContentTypeProvider = uploadContentTypes,
        ServeUnknownFileTypes = false,
        OnPrepareResponse = context =>
        {
            context.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            context.Context.Response.Headers["Cache-Control"] = "public, max-age=86400";
        }
    });
}

app.UseRouting();
if (allowedOrigins.Length > 0)
{
    app.UseCors("Frontend");
}

app.UseAuthentication();
app.UseRateLimiter();

app.UseAuthorization();

app.MapControllers();
app.MapGet("/api/health", async (AppDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct)
        ? Results.Ok(new { status = "ready" })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable));

if (app.Environment.IsDevelopment())
{
    app.MapGet(
        "/api/debug/exception",
        () =>
        {
            throw new InvalidOperationException(
                "This is a test exception."
            );
        }
    );
}

var runningMaintenance = app.Environment.IsDevelopment() ||
    builder.Configuration.GetValue<bool>("Maintenance:EnableCli");

// Role Seeder

if (builder.Configuration.GetValue<bool>("seed-roles"))
{
    if (!runningMaintenance)
    {
        throw new InvalidOperationException(
            "Role seeding requires Development or Maintenance:EnableCli."
        );
    }

    await using var scope =
        app.Services.CreateAsyncScope();

    await RoleSeeder.SeedAsync(
        scope.ServiceProvider
    );

    Console.WriteLine("Roles created successfully.");

    return;
}

// Catalog Seeders

var seedEpicGames = builder.Configuration.GetValue<bool>("seed-epic-games");
if (seedEpicGames || builder.Configuration.GetValue<bool>("seed-store-catalog"))
{
    if (!runningMaintenance)
        throw new InvalidOperationException("Store catalog seeding requires Development or Maintenance:EnableCli.");

    await using var scope = app.Services.CreateAsyncScope();
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var catalogFile = seedEpicGames ? "epic-games-collection.json" : builder.Configuration["catalog-file"] ?? "store-catalog.json";
    if (catalogFile != Path.GetFileName(catalogFile) || !catalogFile.EndsWith(".json", StringComparison.OrdinalIgnoreCase))
        throw new InvalidOperationException("Catalog file must name a JSON file in SeedData.");
    await StoreCatalogSeeder.SeedAsync(context, Path.Combine(app.Environment.ContentRootPath, "SeedData", catalogFile));
    return;
}

if (builder.Configuration.GetValue<bool>("seed-achievements"))
{
    if (!app.Environment.IsDevelopment())
        throw new InvalidOperationException("Local achievement seeding requires Development.");

    await using var scope = app.Services.CreateAsyncScope();
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var seeded = await AchievementSeeder.SeedAsync(context);
    Console.WriteLine($"Achievement sets created: {seeded}.");
    return;
}

if (builder.Configuration.GetValue<bool>("seed-catalog"))
{
    if (!runningMaintenance)
    {
        throw new InvalidOperationException(
            "Catalog seeding requires Development or Maintenance:EnableCli."
        );
    }

    await using var scope =
        app.Services.CreateAsyncScope();

    var context = scope.ServiceProvider
        .GetRequiredService<AppDbContext>();

    var directory = Path.Combine(
        app.Environment.ContentRootPath,
        "SeedData"
    );

    await CatalogSeeder.SeedAsync(
        context,
        directory,
        includeDemoContent: builder.Configuration.GetValue<bool>("seed-demo-content")
    );

    return;
}
var adminEmail =
    builder.Configuration["grant-admin"];

if (!string.IsNullOrWhiteSpace(adminEmail))
{
    if (!runningMaintenance)
    {
        throw new InvalidOperationException(
            "Admin provisioning requires Development or Maintenance:EnableCli."
        );
    }

    await using var scope =
        app.Services.CreateAsyncScope();

    var userManager = scope.ServiceProvider
        .GetRequiredService<
            UserManager<ApplicationUser>>();

    var user = await userManager.FindByEmailAsync(
        adminEmail.Trim()
    );

    if (user is null || !user.IsActive)
    {
        throw new InvalidOperationException(
            "Active user not found."
        );
    }

    if (!await userManager.IsInRoleAsync(user, "Admin"))
    {
        var result =
            await userManager.AddToRoleAsync(
                user,
                "Admin"
            );

        if (!result.Succeeded)
        {
            throw new InvalidOperationException(
                string.Join(
                    ", ",
                    result.Errors.Select(x => x.Description)
                )
            );
        }

        var stampResult =
            await userManager.UpdateSecurityStampAsync(user);

        if (!stampResult.Succeeded)
        {
            throw new InvalidOperationException(
                "Admin role assigned, but session invalidation failed."
            );
        }
    }

    Console.WriteLine("Admin role assigned successfully.");

    return;
}

app.Run();

public partial class Program;
