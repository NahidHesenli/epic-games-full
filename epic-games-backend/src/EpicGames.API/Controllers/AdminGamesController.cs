using System.ComponentModel.DataAnnotations;
using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/admin/games")]
[Authorize(Roles = "Admin")]
public class AdminGamesController : ControllerBase
{
    private readonly IAdminGameService _gameService;

    public AdminGamesController(
        IAdminGameService gameService)
    {
        _gameService = gameService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery, StringLength(200)] string? search,
        CancellationToken ct,
        [FromQuery, Range(1, int.MaxValue)] int page = 1,
        [FromQuery, Range(1, 100)] int pageSize = 20)
    {
        var result = await _gameService.GetAllAsync(
            search,
            page,
            pageSize,
            ct
        );

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int id,
        CancellationToken ct)
    {
        var game = await _gameService.GetByIdAsync(
            id, ct
        );

        return game is null
            ? NotFound(new
            {
                message = "Game not found."
            })
            : Ok(game);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        GameWriteRequest request,
        CancellationToken ct)
    {
        var result = await _gameService.CreateAsync(
            request, ct
        );

        if (!result.Succeeded)
        {
            return ToResponse(result);
        }

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.GameId },
            result
        );
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        GameWriteRequest request,
        CancellationToken ct)
    {
        var result = await _gameService.UpdateAsync(
            id, request, ct
        );

        return ToResponse(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Archive(
        int id,
        CancellationToken ct)
    {
        var result = await _gameService.ArchiveAsync(
            id, ct
        );

        return ToResponse(result);
    }

    [HttpPatch("{id:int}/publish")]
    public async Task<IActionResult> Publish(
        int id,
        CancellationToken ct)
    {
        var result =
            await _gameService.SetPublishedAsync(
                id, true, ct
            );

        return ToResponse(result);
    }

    [HttpPatch("{id:int}/unpublish")]
    public async Task<IActionResult> Unpublish(
        int id,
        CancellationToken ct)
    {
        var result =
            await _gameService.SetPublishedAsync(
                id, false, ct
            );

        return ToResponse(result);
    }

    [HttpPatch("{id:int}/restore")]
    public async Task<IActionResult> Restore(
        int id,
        CancellationToken ct)
    {
        var result = await _gameService.RestoreAsync(
            id, ct
        );

        return ToResponse(result);
    }

    private IActionResult ToResponse(
        AdminGameResult result)
    {
        return StatusCode(result.StatusCode, result);
    }
}