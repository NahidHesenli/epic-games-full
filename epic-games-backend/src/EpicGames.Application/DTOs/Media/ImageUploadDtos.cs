namespace EpicGames.Application.DTOs.Media;

public record UploadedImageDto(
    string FileName,
    string Url,
    string ContentType,
    long Size,
    int Width,
    int Height
);

public record ImageUploadResult(
    bool Succeeded,
    int StatusCode,
    string Message,
    UploadedImageDto? Image = null
);