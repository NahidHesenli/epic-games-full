using EpicGames.Application.DTOs.Wishlist;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize]
[Route("api/wishlist")]
public class WishlistController : ControllerBase
{
    private readonly IWishlistService _wishlistService;

    public WishlistController(IWishlistService wishlistService)
    {
        _wishlistService = wishlistService;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] WishlistQuery query,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _wishlistService.GetAsync(
            userId,
            query,
            cancellationToken
        ));
    }

    [HttpPost("{gameId:int}")]
    public async Task<IActionResult> Add(
        int gameId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _wishlistService.AddAsync(
            userId,
            gameId,
            cancellationToken
        );

        return StatusCode(result.StatusCode, new { result.Message });
    }

    [HttpDelete("{gameId:int}")]
    public async Task<IActionResult> Remove(
        int gameId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _wishlistService.RemoveAsync(
            userId,
            gameId,
            cancellationToken
        );

        return result.Succeeded
            ? NoContent()
            : StatusCode(result.StatusCode, new { result.Message });
    }

    [HttpGet("{gameId:int}/exists")]
    public async Task<IActionResult> Exists(
        int gameId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var exists = await _wishlistService.ExistsAsync(
            userId,
            gameId,
            cancellationToken
        );

        return Ok(new { exists });
    }

    [HttpGet("count")]
    public async Task<IActionResult> Count(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var count = await _wishlistService.CountAsync(
            userId,
            cancellationToken
        );

        return Ok(new { count });
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(User.FindFirst("sub")?.Value, out userId);
    }
}
