using EpicGames.Application.DTOs.Categories;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly IGameService _gameService;

    public CategoriesController(IGameService gameService)
    {
        _gameService = gameService;
    }

    [HttpGet]
    public async Task<
        ActionResult<IReadOnlyList<CategoryDto>>>
        GetCategories(
            CancellationToken cancellationToken)
    {
        var categories =
            await _gameService.GetCategoriesAsync(
                cancellationToken
            );

        return Ok(categories);
    }
}