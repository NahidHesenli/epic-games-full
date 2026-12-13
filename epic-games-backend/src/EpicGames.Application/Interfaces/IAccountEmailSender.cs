namespace EpicGames.Application.Interfaces;

public interface IAccountEmailSender
{
    Task SendAsync(
        string email,
        string subject,
        string message,
        CancellationToken ct = default
    );
}