using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class EditionIncludedDlcConfiguration
    : IEntityTypeConfiguration<EditionIncludedDlc>
{
    public void Configure(EntityTypeBuilder<EditionIncludedDlc> builder)
    {
        builder.ToTable("EditionIncludedDlcs", table =>
        {
            table.HasCheckConstraint(
                "CK_EditionIncludedDlcs_DifferentOffers",
                "\"EditionOfferId\" <> \"DlcOfferId\""
            );
        });

        builder.HasKey(x => new
        {
            x.EditionOfferId,
            x.DlcOfferId
        });

        builder.HasIndex(x => new { x.DlcOfferId, x.GameId });

        builder.HasOne(x => x.EditionOffer)
            .WithMany(x => x.IncludedDlcs)
            .HasForeignKey(x => new { x.EditionOfferId, x.GameId })
            .HasPrincipalKey(x => new { x.Id, x.GameId })
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.DlcOffer)
            .WithMany(x => x.IncludedInEditions)
            .HasForeignKey(x => new { x.DlcOfferId, x.GameId })
            .HasPrincipalKey(x => new { x.Id, x.GameId })
            .OnDelete(DeleteBehavior.Restrict);
    }
}
