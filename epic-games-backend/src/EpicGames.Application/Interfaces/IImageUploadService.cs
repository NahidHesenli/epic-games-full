using EpicGames.Application.DTOs.Media;

namespace EpicGames.Application.Interfaces;

public interface IImageUploadService
{
    Task<ImageUploadResult> UploadAsync(
        Stream stream,
        CancellationToken ct = default
    );
}