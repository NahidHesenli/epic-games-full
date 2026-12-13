using EpicGames.Application.DTOs.News;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/news")]
public class AdminNewsController : ControllerBase
{
    private readonly INewsService _service;

    public AdminNewsController(INewsService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] NewsQuery query,
        CancellationToken ct)
    {
        return Ok(
            await _service.GetAllAsync(query, true, ct)
        );
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int id,
        CancellationToken ct)
    {
        var news = await _service.GetByIdAsync(id, ct);

        return news is null
            ? NotFound()
            : Ok(news);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        NewsWriteRequest request,
        CancellationToken ct)
    {
        var result = await _service.CreateAsync(
            request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        NewsWriteRequest request,
        CancellationToken ct)
    {
        var result = await _service.UpdateAsync(
            id, request, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int id,
        CancellationToken ct)
    {
        var result = await _service.DeleteAsync(id, ct);

        return result.StatusCode == 204
            ? NoContent()
            : StatusCode(result.StatusCode, result);
    }

    [HttpPatch("{id:int}/publish")]
    public async Task<IActionResult> Publish(
        int id,
        CancellationToken ct)
    {
        var result = await _service.SetPublishedAsync(
            id, true, ct
        );

        return StatusCode(result.StatusCode, result);
    }

    [HttpPatch("{id:int}/unpublish")]
    public async Task<IActionResult> Unpublish(
        int id,
        CancellationToken ct)
    {
        var result = await _service.SetPublishedAsync(
            id, false, ct
        );

        return StatusCode(result.StatusCode, result);
    }
}