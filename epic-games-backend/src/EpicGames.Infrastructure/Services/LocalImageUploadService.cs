using EpicGames.Application.DTOs.Media;
using EpicGames.Application.Interfaces;
using SkiaSharp;

namespace EpicGames.Infrastructure.Services;

public class LocalImageUploadService : IImageUploadService
{
    private readonly string _uploadRoot;

    private const int MaxFileSize = 8 * 1024 * 1024;

    private const int MaxDimension = 4096;

    private const long MaxPixels = 12_000_000;

    private static readonly SemaphoreSlim UploadLock = new(2, 2);

    public LocalImageUploadService(string uploadRoot)
    {
        _uploadRoot = Path.GetFullPath(uploadRoot);

        Directory.CreateDirectory(_uploadRoot);
    }

    public async Task<ImageUploadResult> UploadAsync(
        Stream stream,
        CancellationToken ct = default)
    {
        await UploadLock.WaitAsync(ct);

        try
        {
            using var memory = new MemoryStream();

            var buffer = new byte[81920];

            int read;

            while ((read = await stream.ReadAsync(
                buffer.AsMemory(), ct)) > 0)
            {
                if (memory.Length + read > MaxFileSize)
                {
                    return Fail(
                        413,
                        "Maximum image size is 8 MB."
                    );
                }

                await memory.WriteAsync(
                    buffer.AsMemory(0, read), ct
                );
            }

            if (memory.Length == 0)
            {
                return Fail(400, "Image is empty.");
            }

            var bytes = memory.ToArray();

            if (!HasAllowedSignature(bytes))
            {
                return Fail(
                    415,
                    "Only JPEG, PNG and WebP images are allowed."
                );
            }

            using var data = SKData.CreateCopy(bytes);

            using var codec = SKCodec.Create(data);

            if (codec is null)
            {
                return Fail(400, "Invalid image content.");
            }

            if (codec.EncodedFormat is not
                (SKEncodedImageFormat.Jpeg or
                 SKEncodedImageFormat.Png or
                 SKEncodedImageFormat.Webp))
            {
                return Fail(415, "Unsupported image format.");
            }

            var width = codec.Info.Width;
            var height = codec.Info.Height;

            if (width <= 0 ||
                height <= 0 ||
                width > MaxDimension ||
                height > MaxDimension ||
                (long)width * height > MaxPixels)
            {
                return Fail(
                    400,
                    "Image dimensions exceed the allowed limits."
                );
            }

            if (codec.FrameCount > 1)
            {
                return Fail(
                    400,
                    "Animated images are not supported."
                );
            }

            var info = new SKImageInfo(
                width,
                height,
                SKColorType.Rgba8888,
                SKAlphaType.Premul
            );

            using var bitmap = new SKBitmap(info);

            var decodeResult = codec.GetPixels(
                info,
                bitmap.GetPixels()
            );

            if (decodeResult != SKCodecResult.Success)
            {
                return Fail(
                    400,
                    "Image could not be decoded."
                );
            }

            ct.ThrowIfCancellationRequested();

            using var image = SKImage.FromBitmap(bitmap);

            using var encoded = image.Encode(
                SKEncodedImageFormat.Webp,
                90
            );

            if (encoded is null || encoded.Size == 0)
            {
                return Fail(
                    400,
                    "Image could not be processed."
                );
            }

            if (encoded.Size > MaxFileSize)
            {
                return Fail(
                    413,
                    "Processed image exceeds 8 MB."
                );
            }

            var fileName = $"{Guid.NewGuid():N}.webp";

            var filePath = Path.Combine(
                _uploadRoot,
                fileName
            );

            var temporaryPath = filePath + ".tmp";

            try
            {
                await File.WriteAllBytesAsync(
                    temporaryPath,
                    encoded.ToArray(),
                    ct
                );

                ct.ThrowIfCancellationRequested();

                File.Move(
                    temporaryPath,
                    filePath,
                    overwrite: false
                );
            }
            finally
            {
                if (File.Exists(temporaryPath))
                {
                    File.Delete(temporaryPath);
                }
            }

            var result = new UploadedImageDto(
                fileName,
                $"/uploads/{fileName}",
                "image/webp",
                (long)encoded.Size,
                width,
                height
            );

            return new ImageUploadResult(
                true,
                201,
                "Image uploaded successfully.",
                result
            );
        }
        finally
        {
            UploadLock.Release();
        }
    }

    private static bool HasAllowedSignature(byte[] bytes)
    {
        if (bytes.Length < 12)
        {
            return false;
        }

        // JPEG
        var isJpeg =
            bytes[0] == 0xFF &&
            bytes[1] == 0xD8 &&
            bytes[2] == 0xFF;

        // PNG
        var isPng =
            bytes[0] == 0x89 &&
            bytes[1] == 0x50 &&
            bytes[2] == 0x4E &&
            bytes[3] == 0x47 &&
            bytes[4] == 0x0D &&
            bytes[5] == 0x0A &&
            bytes[6] == 0x1A &&
            bytes[7] == 0x0A;

        // WebP
        var isWebp =
            bytes.AsSpan(0, 4)
                .SequenceEqual("RIFF"u8) &&
            bytes.AsSpan(8, 4)
                .SequenceEqual("WEBP"u8);

        return isJpeg || isPng || isWebp;
    }

    private static ImageUploadResult Fail(
        int statusCode,
        string message)
    {
        return new ImageUploadResult(
            false,
            statusCode,
            message
        );
    }
}