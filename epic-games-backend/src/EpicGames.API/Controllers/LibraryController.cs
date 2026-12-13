using EpicGames.Application.DTOs.Library;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize]
[Route("api/library")]
public class LibraryController : ControllerBase
{
    private readonly ILibraryService _libraryService;

    public LibraryController(ILibraryService libraryService)
    {
        _libraryService = libraryService;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        [FromQuery] LibraryQuery query,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _libraryService.GetAsync(
            userId,
            query,
            cancellationToken
        ));
    }

    [HttpGet("count")]
    public async Task<IActionResult> Count(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(new
        {
            count = await _libraryService.CountAsync(
                userId,
                cancellationToken
            )
        });
    }

    [HttpGet("games/{gameId:int}/owned")]
    public async Task<IActionResult> OwnsGame(
        int gameId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _libraryService.OwnsGameAsync(
            userId,
            gameId,
            cancellationToken
        ));
    }

    [HttpGet("offers/{offerId:int}/owned")]
    public async Task<IActionResult> OwnsOffer(
        int offerId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _libraryService.OwnsOfferAsync(
            userId,
            offerId,
            cancellationToken
        ));
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(User.FindFirst("sub")?.Value, out userId);
    }
}
