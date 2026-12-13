using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class UserEntitlementConfiguration
    : IEntityTypeConfiguration<UserEntitlement>
{
    public void Configure(EntityTypeBuilder<UserEntitlement> builder)
    {
        builder.ToTable("UserEntitlements", table =>
        {
            table.HasCheckConstraint(
                "CK_UserEntitlements_ProductShape",
                "(\"Type\" = 'BaseGame' AND \"GameOfferId\" IS NULL) OR " +
                "(\"Type\" IN ('Edition', 'DLC') AND " +
                "\"GameOfferId\" IS NOT NULL)"
            );
        });

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Type)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.HasIndex(x => new { x.UserId, x.GameId })
            .IsUnique()
            .HasFilter("\"Type\" = 'BaseGame'");

        builder.HasIndex(x => new { x.UserId, x.GameOfferId })
            .IsUnique()
            .HasFilter("\"GameOfferId\" IS NOT NULL");

        builder.HasIndex(x => x.AcquiredAt);

        builder.HasIndex(x => x.OrderId);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Game)
            .WithMany()
            .HasForeignKey(x => x.GameId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.GameOffer)
            .WithMany()
            .HasForeignKey(x => new { x.GameOfferId, x.GameId })
            .HasPrincipalKey(x => new { x.Id, x.GameId })
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Order)
            .WithMany()
            .HasForeignKey(x => x.OrderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.SourceOrderItem)
            .WithMany()
            .HasForeignKey(x => x.SourceOrderItemId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
