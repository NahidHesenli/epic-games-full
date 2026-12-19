using System.ComponentModel.DataAnnotations;
using EpicGames.Application.DTOs.Reviews;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/games/{slug}/reviews")]
[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class GameReviewsController(IGameReviewService service) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get(string slug, [FromQuery, Range(1, int.MaxValue)] int page = 1, CancellationToken ct = default)
    {
        var result = await service.GetAsync(slug, UserId, page, ct);
        return result is null ? NotFound(new { message = "Game not found." }) : Ok(result);
    }

    [HttpPut]
    public Task<IActionResult> Save(string slug, GameReviewWrite review, CancellationToken ct) => Write(slug, review, ct);

    [HttpDelete]
    public Task<IActionResult> Remove(string slug, CancellationToken ct) => Write(slug, null, ct);

    private async Task<IActionResult> Write(string slug, GameReviewWrite? review, CancellationToken ct)
    {
        if (UserId is not Guid userId) return Unauthorized();
        var result = await service.WriteAsync(slug, userId, review, ct);
        return result.StatusCode == 204 ? NoContent() : StatusCode(result.StatusCode, new { result.Message });
    }

    private Guid? UserId => Guid.TryParse(User.FindFirst("sub")?.Value, out var userId) ? userId : null;
}
