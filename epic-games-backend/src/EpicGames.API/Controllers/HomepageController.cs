using EpicGames.Application.DTOs.Homepage;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/homepage")]
public class HomepageController : ControllerBase
{
    [HttpGet]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<ActionResult<HomepageDto>> Get(
        [FromServices] IHomepageService service, CancellationToken ct) =>
        Ok(await service.GetAsync(false, ct));
}
