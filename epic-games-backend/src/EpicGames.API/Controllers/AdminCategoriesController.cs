using EpicGames.Application.DTOs.Admin;
using EpicGames.Application.Interfaces;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Route("api/admin/categories")]
[Authorize(Roles = "Admin")]
public class AdminCategoriesController : ControllerBase
{
    private readonly IAdminCategoryService _categoryService;

    public AdminCategoriesController(
        IAdminCategoryService categoryService)
    {
        _categoryService = categoryService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        CancellationToken ct)
    {
        return Ok(
            await _categoryService.GetAllAsync(ct)
        );
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(
        int id,
        CancellationToken ct)
    {
        var category =
            await _categoryService.GetByIdAsync(id, ct);

        return category is null
            ? NotFound(new
            {
                message = "Category not found."
            })
            : Ok(category);
    }

    [HttpPost]
    public async Task<IActionResult> Create(
        CategoryWriteRequest request,
        CancellationToken ct)
    {
        var result = await _categoryService.CreateAsync(
            request, ct
        );

        if (!result.Succeeded)
        {
            return StatusCode(
                result.StatusCode,
                result
            );
        }

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.CategoryId },
            result
        );
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        CategoryWriteRequest request,
        CancellationToken ct)
    {
        var result = await _categoryService.UpdateAsync(
            id, request, ct
        );

        return StatusCode(
            result.StatusCode,
            result
        );
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int id,
        CancellationToken ct)
    {
        var result = await _categoryService.DeleteAsync(
            id, ct
        );

        return StatusCode(
            result.StatusCode,
            result
        );
    }
}