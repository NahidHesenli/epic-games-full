using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/games/{gameId:int}/facets")]
public class AdminGameFacetsController : ControllerBase
{
    private readonly ICatalogFacetService _service;

    public AdminGameFacetsController(
        ICatalogFacetService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        int gameId,
        CancellationToken ct)
    {
        var result = await _service.GetGameFacetsAsync(
            gameId, ct
        );

        return result is null
            ? NotFound()
            : Ok(result);
    }

    [HttpPut]
    public async Task<IActionResult> Update(
        int gameId,
        GameFacetsRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateGameFacetsAsync(
            gameId, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }
}