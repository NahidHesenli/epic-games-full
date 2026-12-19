using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class GiftConfiguration : IEntityTypeConfiguration<Gift>
{
    public void Configure(EntityTypeBuilder<Gift> builder)
    {
        builder.ToTable("Gifts");
        builder.HasKey(x => x.OrderId);
        builder.HasOne(x => x.Order).WithOne().HasForeignKey<Gift>(x => x.OrderId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.SenderId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.RecipientId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(x => new { x.SenderId, x.DeliverAt });
        builder.HasIndex(x => new { x.RecipientId, x.DeliverAt });
        builder.HasIndex(x => x.ExpiresAt).HasFilter("\"Decision\" IS NULL");
        builder.Property(x => x.SenderName).HasMaxLength(24);
        builder.Property(x => x.RecipientName).HasMaxLength(24);
        builder.Property(x => x.Message).HasMaxLength(240);
        builder.Property(x => x.Decision).HasMaxLength(24);
        builder.Property(x => x.GameSlug).HasMaxLength(200);
        builder.Property(x => x.Image).HasMaxLength(1000);
    }
}
