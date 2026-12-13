using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Games;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/games")]
public class GamesController : ControllerBase
{
    private readonly IGameService _gameService;

    public GamesController(IGameService gameService)
    {
        _gameService = gameService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<GameDto>>>
        GetGames(
            [FromQuery] GameQuery query,
            CancellationToken cancellationToken)
    {
        if (query.MinPrice is < 0 ||
            query.MaxPrice is < 0)
        {
            return BadRequest(new
            {
                message = "Price cannot be negative."
            });
        }

        if (query.MinPrice.HasValue &&
            query.MaxPrice.HasValue &&
            query.MinPrice.Value > query.MaxPrice.Value)
        {
            return BadRequest(new
            {
                message =
                    "Minimum price cannot exceed maximum price."
            });
        }

        var result = await _gameService.GetGamesAsync(
            query,
            cancellationToken
        );

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GameDetailsDto>>
        GetById(
            int id,
            CancellationToken cancellationToken)
    {
        var game = await _gameService.GetByIdAsync(
            id,
            cancellationToken
        );

        if (game is null)
        {
            return NotFound(new
            {
                message = "Game not found."
            });
        }

        return Ok(game);
    }

    [HttpGet("slug/{slug}")]
    public async Task<ActionResult<GameDetailsDto>>
        GetBySlug(
            string slug,
            CancellationToken cancellationToken)
    {
        var game = await _gameService.GetBySlugAsync(
            slug,
            cancellationToken
        );

        if (game is null)
        {
            return NotFound(new
            {
                message = "Game not found."
            });
        }

        return Ok(game);
    }
    [HttpGet("free-games")]
public Task<ActionResult<PagedResult<GameDto>>> GetFreeGames(
    [FromQuery] GameQuery query,
    CancellationToken cancellationToken)
{
    query.FreePromotionOnly = true;

    return GetGames(query, cancellationToken);
}
}