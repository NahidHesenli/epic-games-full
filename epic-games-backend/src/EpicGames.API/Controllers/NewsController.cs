using EpicGames.Application.DTOs.News;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/news")]
public class NewsController : ControllerBase
{
    private readonly INewsService _service;

    public NewsController(INewsService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<NewsPageDto>> GetAll(
        [FromQuery] NewsQuery query,
        CancellationToken ct)
    {
        return Ok(
            await _service.GetAllAsync(query, false, ct)
        );
    }

    [HttpGet("{slug}")]
    public async Task<IActionResult> GetBySlug(
        string slug,
        CancellationToken ct)
    {
        var news = await _service.GetBySlugAsync(
            slug, ct
        );

        return news is null
            ? NotFound()
            : Ok(news);
    }
}