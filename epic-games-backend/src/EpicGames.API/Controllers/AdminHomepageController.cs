using EpicGames.Application.DTOs.Homepage;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/homepage")]
public class AdminHomepageController : ControllerBase
{
    private readonly IAdminHomepageService _admin;
    private readonly IHomepageService _homepage;
    public AdminHomepageController(IAdminHomepageService admin, IHomepageService homepage)
    { _admin = admin; _homepage = homepage; }

    [HttpGet("preview")]
    public async Task<ActionResult<HomepageDto>> Preview(CancellationToken ct) => Ok(await _homepage.GetAsync(true, ct));

    [HttpGet("sections")]
    public async Task<IActionResult> Sections(CancellationToken ct) => Ok(await _admin.GetSectionsAsync(ct));
    [HttpPost("sections")]
    public async Task<IActionResult> CreateSection(HomepageSectionRequest request, CancellationToken ct) => Result(await _admin.CreateSectionAsync(request, ct));
    [HttpPut("sections/{id:int}")]
    public async Task<IActionResult> UpdateSection(int id, HomepageSectionRequest request, CancellationToken ct) => Result(await _admin.UpdateSectionAsync(id, request, ct));
    [HttpDelete("sections/{id:int}")]
    public async Task<IActionResult> DeleteSection(int id, CancellationToken ct) => Result(await _admin.DeleteSectionAsync(id, ct));
    [HttpPatch("sections/{id:int}/publish")]
    public async Task<IActionResult> PublishSection(int id, CancellationToken ct) => Result(await _admin.SetSectionPublishedAsync(id, true, ct));
    [HttpPatch("sections/{id:int}/unpublish")]
    public async Task<IActionResult> UnpublishSection(int id, CancellationToken ct) => Result(await _admin.SetSectionPublishedAsync(id, false, ct));
    [HttpPut("sections/reorder")]
    public async Task<IActionResult> ReorderSections(ReorderRequest request, CancellationToken ct) => Result(await _admin.ReorderSectionsAsync(request, ct));
    [HttpPost("sections/{sectionId:int}/items")]
    public async Task<IActionResult> AddItem(int sectionId, AddHomepageSectionItemRequest request, CancellationToken ct) => Result(await _admin.AddSectionItemAsync(sectionId, request, ct));
    [HttpDelete("sections/{sectionId:int}/items/{itemId:int}")]
    public async Task<IActionResult> RemoveItem(int sectionId, int itemId, CancellationToken ct) => Result(await _admin.RemoveSectionItemAsync(sectionId, itemId, ct));
    [HttpPut("sections/{sectionId:int}/items/reorder")]
    public async Task<IActionResult> ReorderItems(int sectionId, ReorderRequest request, CancellationToken ct) => Result(await _admin.ReorderSectionItemsAsync(sectionId, request, ct));

    [HttpGet("hero-slides")]
    public async Task<IActionResult> HeroSlides(CancellationToken ct) => Ok(await _admin.GetHeroSlidesAsync(ct));
    [HttpPost("hero-slides")]
    public async Task<IActionResult> CreateHero(HeroSlideRequest request, CancellationToken ct) => Result(await _admin.CreateHeroSlideAsync(request, ct));
    [HttpPut("hero-slides/{id:int}")]
    public async Task<IActionResult> UpdateHero(int id, HeroSlideRequest request, CancellationToken ct) => Result(await _admin.UpdateHeroSlideAsync(id, request, ct));
    [HttpDelete("hero-slides/{id:int}")]
    public async Task<IActionResult> DeleteHero(int id, CancellationToken ct) => Result(await _admin.DeleteHeroSlideAsync(id, ct));
    [HttpPatch("hero-slides/{id:int}/publish")]
    public async Task<IActionResult> PublishHero(int id, CancellationToken ct) => Result(await _admin.SetHeroSlidePublishedAsync(id, true, ct));
    [HttpPatch("hero-slides/{id:int}/unpublish")]
    public async Task<IActionResult> UnpublishHero(int id, CancellationToken ct) => Result(await _admin.SetHeroSlidePublishedAsync(id, false, ct));
    [HttpPut("hero-slides/reorder")]
    public async Task<IActionResult> ReorderHero(ReorderRequest request, CancellationToken ct) => Result(await _admin.ReorderHeroSlidesAsync(request, ct));

    private IActionResult Result(HomepageAdminResult result) =>
        result.StatusCode == 204 ? NoContent() : StatusCode(result.StatusCode, result);

    [HttpGet("sections/{sectionId:int}/items")]
public async Task<IActionResult> GetSectionItems(
    int sectionId,
    CancellationToken ct)
{
    var items = await _admin.GetSectionItemsAsync(
        sectionId, ct
    );

    return items is null
        ? NotFound()
        : Ok(items);
}
}
