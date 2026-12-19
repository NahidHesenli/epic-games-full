using EpicGames.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

public class UploadVideoRequest
{
    public IFormFile? File { get; set; }
}

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/videos")]
public class AdminVideosController(CloudinaryVideoUploadService uploads) : ControllerBase
{
    private const int MaxRequestSize = CloudinaryVideoUploadService.MaxFileSize + 1024 * 1024;

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(MaxRequestSize)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestSize)]
    public async Task<IActionResult> Upload([FromForm] UploadVideoRequest request, CancellationToken ct)
    {
        var file = request.File;
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Select a video." });
        }

        if (file.Length > CloudinaryVideoUploadService.MaxFileSize)
        {
            return StatusCode(413, new { message = $"Maximum video size is {CloudinaryVideoUploadService.MaxFileSizeMb} MB." });
        }

        await using var stream = file.OpenReadStream();
        try
        {
            var url = await uploads.UploadAsync(stream, file.FileName, ct);
            return url is null
                ? StatusCode(415, new { message = "Select a valid MP4 or WebM video." })
                : Created(url, new { video = new { url } });
        }
        catch (MediaStorageException error)
        {
            return StatusCode(error.StatusCode, new { message = error.Message });
        }
    }
}
