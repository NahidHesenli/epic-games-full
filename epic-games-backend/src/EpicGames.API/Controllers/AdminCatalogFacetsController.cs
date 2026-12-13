using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/{kind:regex(^(platforms|features)$)}")]
public class AdminCatalogFacetsController : ControllerBase
{
    private readonly ICatalogFacetService _service;

    public AdminCatalogFacetsController(
        ICatalogFacetService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        string kind,
        CancellationToken ct)
    {
        return Ok(await _service.GetAllAsync(
            ParseKind(kind), ct
        ));
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        string kind,
        CatalogFacetRequest request,
        CancellationToken ct)
    {
        var result = await _service.CreateAsync(
            ParseKind(kind), request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        string kind,
        int id,
        CatalogFacetRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateAsync(
            ParseKind(kind), id, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        string kind,
        int id,
        CancellationToken ct)
    {
        var result = await _service.DeleteAsync(
            ParseKind(kind), id, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    private static CatalogFacetKind ParseKind(string kind)
    {
        return kind.ToLowerInvariant() switch
        {
            "platforms" => CatalogFacetKind.Platform,
            "features" => CatalogFacetKind.Feature,

            _ => throw new ArgumentOutOfRangeException(
                nameof(kind)
            )
        };
    }
}