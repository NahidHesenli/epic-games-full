using System.ComponentModel.DataAnnotations;
using EpicGames.Application.DTOs.Gifts;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize]
[Route("api/gifts")]
public class GiftsController(IGiftService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] bool sent, [FromQuery, Range(1, int.MaxValue)] int page = 1,
        [FromQuery, Range(1, 50)] int pageSize = 12, CancellationToken ct = default)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await service.ListAsync(userId, sent, page, pageSize, ct));
    }

    [HttpGet("quote")]
    public async Task<IActionResult> Quote([FromQuery] GiftProductQuery query, CancellationToken ct)
    {
        var quote = await service.QuoteAsync(query, ct);
        return quote is null ? NotFound(new { message = "This product is unavailable for gifting." }) : Ok(quote);
    }

    [HttpGet("pending-count")]
    public async Task<IActionResult> PendingCount(CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(new { count = await service.CountPendingAsync(userId, ct) });
    }

    [HttpPost]
    [EnableRateLimiting("gift-send")]
    public async Task<IActionResult> Send([FromHeader(Name = "Idempotency-Key")] Guid requestId, SendGiftRequest request, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var result = await service.SendAsync(userId, requestId, request, ct);
        return StatusCode(result.StatusCode, result);
    }

    [HttpPost("{id:guid}/accept")]
    public async Task<IActionResult> Accept(Guid id, CancellationToken ct) => await Respond(id, true, ct);

    [HttpPost("{id:guid}/decline")]
    public async Task<IActionResult> Decline(Guid id, CancellationToken ct) => await Respond(id, false, ct);

    private async Task<IActionResult> Respond(Guid id, bool accept, CancellationToken ct)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var result = await service.RespondAsync(userId, id, accept, ct);
        return StatusCode(result.StatusCode, result);
    }

    private bool TryGetUserId(out Guid userId) => Guid.TryParse(User.FindFirst("sub")?.Value, out userId);
}
