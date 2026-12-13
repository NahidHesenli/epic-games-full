using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class GameOfferConfiguration
    : IEntityTypeConfiguration<GameOffer>
{
    public void Configure(
        EntityTypeBuilder<GameOffer> builder)
    {
        builder.ToTable("GameOffers", table =>
        {
            table.HasCheckConstraint(
                "CK_GameOffers_Price",
                "\"Price\" >= 0"
            );

            table.HasCheckConstraint(
                "CK_GameOffers_Type",
                "\"Type\" IN ('Edition', 'DLC')"
            );

            table.HasCheckConstraint(
                "CK_GameOffers_DisplayOrder",
                "\"DisplayOrder\" >= 0"
            );
        });

        builder.HasKey(x => x.Id);

        builder.HasAlternateKey(x => new { x.Id, x.GameId });

        builder.Property(x => x.Title)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(x => x.Slug)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(x => x.Description)
            .IsRequired()
            .HasMaxLength(5000);

        builder.Property(x => x.Type)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.Property(x => x.Price)
            .HasPrecision(18, 2);

        builder.Property(x => x.ImageUrl)
            .HasMaxLength(1000);

        builder.HasIndex(x => new
        {
            x.GameId,
            x.Slug
        }).IsUnique();

        builder.HasIndex(x => new
        {
            x.GameId,
            x.IsPublished,
            x.DisplayOrder
        });

        builder.HasOne(x => x.Game)
            .WithMany(x => x.Offers)
            .HasForeignKey(x => x.GameId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
