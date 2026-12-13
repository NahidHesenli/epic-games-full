using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("Orders", table =>
        {
            table.HasCheckConstraint(
                "CK_Orders_Amounts",
                "\"Subtotal\" >= 0 AND \"DiscountAmount\" >= 0 " +
                "AND \"Total\" >= 0 AND " +
                "\"Subtotal\" - \"DiscountAmount\" = \"Total\""
            );
        });

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.OrderNumber)
            .IsRequired()
            .HasMaxLength(40);
        builder.HasIndex(x => x.OrderNumber).IsUnique();

        builder.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.Property(x => x.Currency)
            .IsRequired()
            .HasMaxLength(3)
            .IsFixedLength();

        builder.Property(x => x.Subtotal).HasPrecision(18, 2);
        builder.Property(x => x.DiscountAmount).HasPrecision(18, 2);
        builder.Property(x => x.Total).HasPrecision(18, 2);

        builder.Property(x => x.IdempotencyKey)
            .IsRequired()
            .HasMaxLength(128);
        builder.Property(x => x.RequestHash)
            .IsRequired()
            .HasMaxLength(64)
            .IsFixedLength();

        builder.HasIndex(x => new { x.UserId, x.IdempotencyKey })
            .IsUnique();
        builder.HasIndex(x => new { x.UserId, x.CreatedAt });

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class OrderItemConfiguration
    : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.ToTable("OrderItems", table =>
        {
            table.HasCheckConstraint(
                "CK_OrderItems_ProductShape",
                "(\"ProductType\" = 'BaseGame' AND \"GameOfferId\" IS NULL) " +
                "OR (\"ProductType\" IN ('Edition', 'DLC') " +
                "AND \"GameOfferId\" IS NOT NULL)"
            );
            table.HasCheckConstraint(
                "CK_OrderItems_Amounts",
                "\"BasePrice\" >= 0 AND \"DiscountPercent\" BETWEEN 0 AND 100 " +
                "AND \"DiscountAmount\" >= 0 AND \"FinalPrice\" >= 0 " +
                "AND \"BasePrice\" - \"DiscountAmount\" = \"FinalPrice\""
            );
        });

        builder.HasKey(x => x.Id);

        builder.Property(x => x.ProductType)
            .HasConversion<string>()
            .HasMaxLength(20);
        builder.Property(x => x.ProductName)
            .IsRequired()
            .HasMaxLength(200);
        builder.Property(x => x.ProductSlug)
            .IsRequired()
            .HasMaxLength(200);
        builder.Property(x => x.BasePrice).HasPrecision(18, 2);
        builder.Property(x => x.DiscountAmount).HasPrecision(18, 2);
        builder.Property(x => x.FinalPrice).HasPrecision(18, 2);
        builder.Property(x => x.Currency)
            .IsRequired()
            .HasMaxLength(3)
            .IsFixedLength();

        builder.HasIndex(x => x.OrderId);

        builder.HasOne(x => x.Order)
            .WithMany(x => x.Items)
            .HasForeignKey(x => x.OrderId)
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
