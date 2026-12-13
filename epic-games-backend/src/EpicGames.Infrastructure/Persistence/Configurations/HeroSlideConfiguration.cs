using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class HeroSlideConfiguration : IEntityTypeConfiguration<HeroSlide>
{
    public void Configure(EntityTypeBuilder<HeroSlide> builder)
    {
        builder.ToTable("HeroSlides", table =>
        {
            table.HasCheckConstraint("CK_HeroSlides_DisplayOrder", "\"DisplayOrder\" >= 0");
            table.HasCheckConstraint("CK_HeroSlides_Visibility", "\"VisibleUntil\" IS NULL OR \"VisibleFrom\" IS NULL OR \"VisibleUntil\" > \"VisibleFrom\"");
        });
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(200);
        builder.Property(x => x.Description).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.ImageUrl).IsRequired().HasMaxLength(1000);
        builder.Property(x => x.ButtonText).IsRequired().HasMaxLength(80);
        builder.HasIndex(x => x.DisplayOrder).IsUnique();
        builder.HasIndex(x => new { x.IsPublished, x.VisibleFrom, x.VisibleUntil });
        builder.HasOne(x => x.Game).WithMany().HasForeignKey(x => x.GameId).OnDelete(DeleteBehavior.Restrict);
    }
}
