using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/games/{gameId:int}/offers")]
public class AdminGameOffersController : ControllerBase
{
    private readonly IGameOfferService _service;

    public AdminGameOffersController(
        IGameOfferService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        int gameId,
        CancellationToken ct)
    {
        var offers = await _service.GetAdminAsync(
            gameId, ct
        );

        return offers is null
            ? NotFound()
            : Ok(offers);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        int gameId,
        GameOfferWriteRequest request,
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
        GameOfferWriteRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateAsync(
            gameId, id, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPatch("{id:int}/publish")]
    public async Task<IActionResult> Publish(
        int gameId,
        int id,
        CancellationToken ct)
    {
        var result = await _service.SetPublishedAsync(
            gameId, id, true, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPatch("{id:int}/unpublish")]
    public async Task<IActionResult> Unpublish(
        int gameId,
        int id,
        CancellationToken ct)
    {
        var result = await _service.SetPublishedAsync(
            gameId, id, false, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPut("{id:int}/included-dlcs")]
    public async Task<IActionResult> UpdateIncludedDlcs(
        int gameId,
        int id,
        EditionIncludedDlcsRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateIncludedDlcsAsync(
            gameId,
            id,
            request,
            ct
        );

        return StatusCode(result.StatusCode, result);
    }
}
