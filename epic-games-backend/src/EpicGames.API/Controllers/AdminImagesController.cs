using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

namespace EpicGames.API.Controllers;

public class UploadImageRequest
{
    [Required]
    public IFormFile File { get; set; } = null!;
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/images")]
public class AdminImagesController : ControllerBase
{
    private readonly IImageUploadService _service;

    public AdminImagesController(
        IImageUploadService service)
    {
        _service = service;
    }

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(9 * 1024 * 1024)]
    [RequestFormLimits(
        MultipartBodyLengthLimit = 9 * 1024 * 1024
    )]
    public async Task<IActionResult> Upload(
        [FromForm] UploadImageRequest request,
        CancellationToken ct)
    {
        if (request.File is null ||
            request.File.Length == 0)
        {
            return BadRequest(new
            {
                message = "Select an image."
            });
        }

        if (request.File.Length > 8 * 1024 * 1024)
        {
            return StatusCode(413, new
            {
                message = "Maximum image size is 8 MB."
            });
        }

        await using var stream =
            request.File.OpenReadStream();

        var result = await _service.UploadAsync(
            stream,
            ct
        );

        return StatusCode(
            result.StatusCode,
            result
        );
    }
}