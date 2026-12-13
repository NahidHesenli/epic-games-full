using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class GamePromotionConfiguration
    : IEntityTypeConfiguration<GamePromotion>
{
    public void Configure(
        EntityTypeBuilder<GamePromotion> builder)
    {
        builder.ToTable("GamePromotions", table =>
        {
            table.HasCheckConstraint(
                "CK_GamePromotions_Discount",
                "\"DiscountPercent\" BETWEEN 1 AND 100"
            );

            table.HasCheckConstraint(
                "CK_GamePromotions_Dates",
                "\"EndsAt\" > \"StartsAt\""
            );
        });

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(x => x.IsEnabled)
            .HasDefaultValue(false);

        builder.HasIndex(x => new
        {
            x.GameId,
            x.IsEnabled,
            x.StartsAt,
            x.EndsAt
        });

        builder.HasOne(x => x.Game)
            .WithMany(x => x.Promotions)
            .HasForeignKey(x => x.GameId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}