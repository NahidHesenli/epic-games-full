namespace EpicGames.Domain.Entities;

public class EditionIncludedDlc
{
    public int EditionOfferId { get; set; }

    public int DlcOfferId { get; set; }

    public int GameId { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
        = DateTimeOffset.UtcNow;

    public GameOffer EditionOffer { get; set; } = null!;

    public GameOffer DlcOffer { get; set; } = null!;
}
