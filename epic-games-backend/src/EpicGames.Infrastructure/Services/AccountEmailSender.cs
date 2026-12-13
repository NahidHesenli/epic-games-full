using EpicGames.Application.Interfaces;
using Microsoft.Extensions.Configuration;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using MailKit;

namespace EpicGames.Infrastructure.Services;

public class AccountEmailSender : IAccountEmailSender
{
    private readonly IConfiguration _configuration;

    private readonly string? _pickupRoot;

    public AccountEmailSender(
        IConfiguration configuration,
        string? pickupRoot)
    {
        _configuration = configuration;
        _pickupRoot = pickupRoot;
    }

    public async Task SendAsync(
        string email,
        string subject,
        string message,
        CancellationToken ct = default)
    {
        // DEVELOPMENT EMAIL

        if (_pickupRoot is not null)
        {
            Directory.CreateDirectory(_pickupRoot);

            var fileName =
                $"{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid():N}.txt";

            var path = Path.Combine(
                _pickupRoot,
                fileName
            );

            var content =
                $"To: {email}\n" +
                $"Subject: {subject}\n\n" +
                message;

            await File.WriteAllTextAsync(
                path,
                content,
                ct
            );

            return;
        }

        // SMTP EMAIL

        var host = _configuration["Email:Host"];

        var port = _configuration.GetValue<int>(
            "Email:Port", 587
        );

        var username =
            _configuration["Email:Username"];

        var password =
            _configuration["Email:Password"];

        var from =
            _configuration["Email:From"];

        if (string.IsNullOrWhiteSpace(host) ||
            string.IsNullOrWhiteSpace(username) ||
            string.IsNullOrWhiteSpace(password) ||
            string.IsNullOrWhiteSpace(from))
        {
            throw new InvalidOperationException(
                "Email service is not configured."
            );
        }

        var mail = new MimeMessage();

        mail.From.Add(
            new MailboxAddress(
                "Epic Games Clone",
                from
            )
        );

        mail.To.Add(
            MailboxAddress.Parse(email)
        );

        mail.Subject = subject;

        mail.Body = new TextPart("plain")
        {
            Text = message
        };

        using var client = new SmtpClient();

        client.Timeout = 15000;

        using var timeout =
            CancellationTokenSource
                .CreateLinkedTokenSource(ct);

        timeout.CancelAfter(
            TimeSpan.FromSeconds(20)
        );

        var security = port == 465
            ? SecureSocketOptions.SslOnConnect
            : SecureSocketOptions.StartTls;

        await client.ConnectAsync(
            host,
            port,
            security,
            timeout.Token
        );

        await client.AuthenticateAsync(
            username,
            password,
            timeout.Token
        );

        await client.SendAsync(
            mail,
            timeout.Token
        );

        await client.DisconnectAsync(
            true,
            timeout.Token
        );
    }
}