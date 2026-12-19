using EpicGames.Application.DTOs.Achievements;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize]
[Route("api/achievements")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AchievementsController(IAchievementService service) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("games/{slug}")]
    public async Task<IActionResult> GetGame(string slug, CancellationToken ct)
    {
        var result = await service.GetGameAsync(slug, UserId, ct);
        return result is null ? NotFound(new { message = "Game not found." }) : Ok(result);
    }

    [HttpGet("me")]
    public async Task<IActionResult> Profile(CancellationToken ct) =>
        UserId is Guid userId ? Ok(await service.GetProfileAsync(userId, ct)) : Unauthorized();

    [HttpPost("games/{gameId:int}/session/start")]
    public Task<IActionResult> Start(int gameId, CancellationToken ct) => Track(gameId, null, ct);

    [HttpPost("games/{gameId:int}/session/finish")]
    public Task<IActionResult> Finish(int gameId, FinishAchievementSession request, CancellationToken ct) => Track(gameId, request.SessionId, ct);

    private async Task<IActionResult> Track(int gameId, Guid? finishedSessionId, CancellationToken ct)
    {
        if (UserId is not Guid userId) return Unauthorized();
        var result = await service.TrackAsync(userId, gameId, finishedSessionId, ct);
        return result.Data is null
            ? StatusCode(result.StatusCode, new { result.Message })
            : StatusCode(result.StatusCode, result.Data);
    }

    private Guid? UserId => Guid.TryParse(User.FindFirst("sub")?.Value, out var userId) ? userId : null;
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/games/{gameId:int}/achievements")]
public class AdminAchievementsController(IAchievementService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(int gameId, CancellationToken ct)
    {
        var achievements = await service.GetAdminAsync(gameId, ct);
        return achievements is null ? NotFound(new { message = "Game not found." }) : Ok(achievements);
    }

    [HttpPost]
    public Task<IActionResult> Create(int gameId, AchievementWriteRequest request, CancellationToken ct) => Save(gameId, null, request, ct);

    [HttpPut("{id:int}")]
    public Task<IActionResult> Update(int gameId, int id, AchievementWriteRequest request, CancellationToken ct) => Save(gameId, id, request, ct);

    private async Task<IActionResult> Save(int gameId, int? id, AchievementWriteRequest request, CancellationToken ct)
    {
        var result = await service.SaveAsync(gameId, id, request, ct);
        return StatusCode(result.StatusCode, new { result.Message, result.Data });
    }
}
