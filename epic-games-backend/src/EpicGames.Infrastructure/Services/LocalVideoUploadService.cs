using System.Buffers.Binary;

namespace EpicGames.Infrastructure.Services;

public class LocalVideoUploadService(string uploadRoot)
{
    public const int MaxFileSizeMb = 100;
    public const int MaxFileSize = MaxFileSizeMb * 1024 * 1024;

    public async Task<string?> UploadAsync(Stream stream, string originalFileName, CancellationToken ct)
    {
        var extension = Path.GetExtension(originalFileName).ToLowerInvariant();
        if (extension is not (".mp4" or ".webm"))
        {
            return null;
        }

        var header = new byte[4096];
        var headerLength = await stream.ReadAtLeastAsync(header, header.Length, false, ct);
        if (!HasVideoSignature(header.AsSpan(0, headerLength), extension))
        {
            return null;
        }

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var path = Path.Combine(uploadRoot, fileName);
        var temporaryPath = path + ".tmp";

        try
        {
            await using (var output = new FileStream(temporaryPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            {
                await output.WriteAsync(header.AsMemory(0, headerLength), ct);
                await stream.CopyToAsync(output, ct);
            }

            ct.ThrowIfCancellationRequested();
            File.Move(temporaryPath, path);
        }
        finally
        {
            File.Delete(temporaryPath);
        }

        return $"/uploads/{fileName}";
    }

    private static bool HasVideoSignature(ReadOnlySpan<byte> header, string extension)
    {
        if (extension == ".mp4")
        {
            return header.Length >= 16 &&
                   BinaryPrimitives.ReadUInt32BigEndian(header) >= 16 &&
                   header.Slice(4, 4).SequenceEqual("ftyp"u8);
        }

        // EBML header followed by a WebM document type.
        ReadOnlySpan<byte> ebml = [0x1A, 0x45, 0xDF, 0xA3];
        ReadOnlySpan<byte> webmDocumentType = [0x42, 0x82, 0x84, (byte)'w', (byte)'e', (byte)'b', (byte)'m'];
        return header.StartsWith(ebml) && header.IndexOf(webmDocumentType) >= 0;
    }
}
