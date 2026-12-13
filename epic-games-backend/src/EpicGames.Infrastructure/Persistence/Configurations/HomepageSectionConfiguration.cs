using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class HomepageSectionConfiguration : IEntityTypeConfiguration<HomepageSection>
{
    public void Configure(EntityTypeBuilder<HomepageSection> builder)
    {
        builder.ToTable("HomepageSections", table =>
        {
            table.HasCheckConstraint("CK_HomepageSections_DisplayOrder", "\"DisplayOrder\" >= 0");
            table.HasCheckConstraint("CK_HomepageSections_MaxItems", "\"MaxItems\" BETWEEN 1 AND 50");
            table.HasCheckConstraint("CK_HomepageSections_Visibility", "\"VisibleUntil\" IS NULL OR \"VisibleFrom\" IS NULL OR \"VisibleUntil\" > \"VisibleFrom\"");
        });
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Title).IsRequired().HasMaxLength(160);
        builder.Property(x => x.Slug).IsRequired().HasMaxLength(160);
        builder.Property(x => x.SectionType).HasConversion<string>().HasMaxLength(40);
        builder.Property(x => x.Source).HasConversion<string>().HasMaxLength(20);
        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => x.DisplayOrder).IsUnique();
        builder.HasIndex(x => new { x.IsPublished, x.VisibleFrom, x.VisibleUntil });
        builder.HasMany(x => x.Items).WithOne(x => x.HomepageSection)
            .HasForeignKey(x => x.HomepageSectionId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class HomepageSectionItemConfiguration : IEntityTypeConfiguration<HomepageSectionItem>
{
    public void Configure(EntityTypeBuilder<HomepageSectionItem> builder)
    {
        builder.ToTable("HomepageSectionItems", table =>
            table.HasCheckConstraint("CK_HomepageSectionItems_DisplayOrder", "\"DisplayOrder\" >= 0"));
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.HomepageSectionId, x.GameId }).IsUnique();
        builder.HasIndex(x => new { x.HomepageSectionId, x.DisplayOrder }).IsUnique();
        builder.HasOne(x => x.Game).WithMany().HasForeignKey(x => x.GameId).OnDelete(DeleteBehavior.Restrict);
    }
}
