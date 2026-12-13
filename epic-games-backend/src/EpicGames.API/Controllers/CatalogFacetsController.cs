using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api")]
public class CatalogFacetsController : ControllerBase
{
    private readonly ICatalogFacetService _service;

    public CatalogFacetsController(
        ICatalogFacetService service)
    {
        _service = service;
    }

    [HttpGet("platforms")]
    public async Task<IActionResult> GetPlatforms(
        CancellationToken ct)
    {
        return Ok(await _service.GetAllAsync(
            CatalogFacetKind.Platform, ct
        ));
    }

    [HttpGet("features")]
    public async Task<IActionResult> GetFeatures(
        CancellationToken ct)
    {
        return Ok(await _service.GetAllAsync(
            CatalogFacetKind.Feature, ct
        ));
    }
}