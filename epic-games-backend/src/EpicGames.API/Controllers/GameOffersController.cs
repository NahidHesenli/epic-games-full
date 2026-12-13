using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/games/{slug}/offers")]
public class GameOffersController : ControllerBase
{
    private readonly IGameOfferService _service;

    public GameOffersController(
        IGameOfferService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        string slug,
        CancellationToken ct)
    {
        var offers = await _service.GetPublicAsync(
            slug, ct
        );

        if (offers is null)
        {
            return NotFound(new
            {
                message = "Game not found."
            });
        }

        return Ok(offers);
    }
}