using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class CartConfiguration : IEntityTypeConfiguration<Cart>
{
    public void Configure(EntityTypeBuilder<Cart> builder)
    {
        builder.ToTable("Carts");
        builder.HasKey(x => x.Id);

        builder.HasIndex(x => x.UserId).IsUnique();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class CartItemConfiguration
    : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> builder)
    {
        builder.ToTable("CartItems", table =>
        {
            table.HasCheckConstraint(
                "CK_CartItems_ProductShape",
                "(\"Type\" = 'BaseGame' AND \"GameOfferId\" IS NULL " +
                "AND \"GrantsBaseGame\") OR " +
                "(\"Type\" = 'Edition' AND \"GameOfferId\" IS NOT NULL " +
                "AND \"GrantsBaseGame\") OR " +
                "(\"Type\" = 'DLC' AND \"GameOfferId\" IS NOT NULL " +
                "AND NOT \"GrantsBaseGame\")"
            );
        });

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Type)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.HasIndex(x => x.CartId);

        builder.HasIndex(x => new { x.CartId, x.GameOfferId })
            .IsUnique()
            .HasFilter("\"GameOfferId\" IS NOT NULL");

        builder.HasIndex(x => new { x.CartId, x.GameId })
            .IsUnique()
            .HasFilter("\"GrantsBaseGame\" = TRUE");

        builder.HasOne(x => x.Cart)
            .WithMany(x => x.Items)
            .HasForeignKey(x => x.CartId)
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
    }
}
