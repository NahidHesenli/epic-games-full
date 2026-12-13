using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/games/{gameId:int}/promotions")]
public class AdminGamePromotionsController : ControllerBase
{
    private readonly IGamePromotionService _service;

    public AdminGamePromotionsController(
        IGamePromotionService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        int gameId,
        CancellationToken ct)
    {
        var result = await _service.GetAllAsync(
            gameId, ct
        );

        return result is null
            ? NotFound()
            : Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        int gameId,
        GamePromotionRequest request,
        CancellationToken ct)
    {
        var result = await _service.CreateAsync(
            gameId, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int gameId,
        int id,
        GamePromotionRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateAsync(
            gameId, id, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPatch("{id:int}/disable")]
    public async Task<IActionResult> Disable(
        int gameId,
        int id,
        CancellationToken ct)
    {
        var result = await _service.DisableAsync(
            gameId, id, ct
        );

        return StatusCode(result.StatusCode, result);
    }
}