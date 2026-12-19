using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace EpicGames.Infrastructure.Services;

public sealed class CloudinaryMediaStorage(IConfiguration configuration, ILogger<CloudinaryMediaStorage> logger)
{
    private readonly Cloudinary? _client = CreateClient(configuration["Cloudinary:Url"] ?? configuration["CLOUDINARY_URL"]);

    public async Task<string> UploadAsync(Stream stream, string fileName, bool isVideo, CancellationToken ct)
    {
        if (_client is null)
            throw new MediaStorageException(503, "Media storage is not configured.");

        var file = new FileDescription(fileName, stream);
        var publicId = $"epic-games/{Guid.NewGuid():N}";
        UploadResult result;
        try
        {
            result = isVideo
                ? await _client.UploadAsync(new VideoUploadParams { File = file, PublicId = publicId, Overwrite = false }, ct)
                : await _client.UploadAsync(new ImageUploadParams { File = file, PublicId = publicId, Overwrite = false }, ct);
        }
        catch (HttpRequestException)
        {
            logger.LogWarning("Cloudinary media upload could not reach the provider.");
            throw new MediaStorageException(502, "Media storage could not accept the file.");
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new MediaStorageException(502, "Media storage did not respond in time.");
        }

        if (result.Error is not null || result.SecureUrl is not { Scheme: "https" } resource)
        {
            logger.LogWarning("Cloudinary media upload failed with status {StatusCode}.", (int)result.StatusCode);
            throw new MediaStorageException(502, "Media storage could not accept the file.");
        }

        return resource.AbsoluteUri;
    }

    private static Cloudinary? CreateClient(string? value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var settings) || settings.Scheme != "cloudinary" ||
            string.IsNullOrWhiteSpace(settings.Host) || !settings.UserInfo.Contains(':'))
            return null;

        var client = new Cloudinary(value);
        client.Api.Secure = true;
        return client;
    }
}

public sealed class MediaStorageException(int statusCode, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}
