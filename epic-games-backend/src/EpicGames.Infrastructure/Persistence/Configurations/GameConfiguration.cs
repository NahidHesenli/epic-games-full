using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class GameConfiguration
    : IEntityTypeConfiguration<Game>
{
    public void Configure(EntityTypeBuilder<Game> builder)
    {
        builder.ToTable("Games", table =>
{
    table.HasCheckConstraint(
        "CK_Games_BasePrice",
        "\"BasePrice\" >= 0"
    );

    table.HasCheckConstraint(
        "CK_Games_ArchiveStatus",
        "NOT (\"IsArchived\" AND \"IsPublished\")"
    );
});
        builder.Property(x => x.IsArchived)
    .HasDefaultValue(false);

builder.HasIndex(x => x.IsArchived);

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Title)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(x => x.Slug)
            .IsRequired()
            .HasMaxLength(200);

        builder.HasIndex(x => x.Slug)
            .IsUnique();

        builder.Property(x => x.Description)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(x => x.About)
            .IsRequired();

        builder.Property(x => x.BasePrice)
            .HasPrecision(18, 2);

        builder.Property(x => x.Developer)
            .HasMaxLength(200);

        builder.Property(x => x.Publisher)
            .HasMaxLength(200);

        builder.Property(x => x.AgeRating)
            .HasMaxLength(30);

        builder.Property(x => x.CoverImage)
            .HasMaxLength(1000);

        builder.Property(x => x.BannerImage)
            .HasMaxLength(1000);

        builder.Property(x => x.LogoImage)
            .HasMaxLength(1000);

        builder.Property(x => x.ReleaseStatus)
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.HasIndex(x => x.IsPublished);

        builder.HasIndex(x => x.BasePrice);
        builder.HasMany(x => x.Platforms)
    .WithMany()
    .UsingEntity<Dictionary<string, object>>(
        "GamePlatforms",

        right => right
            .HasOne<Platform>()
            .WithMany()
            .HasForeignKey("PlatformId")
            .OnDelete(DeleteBehavior.Restrict),

        left => left
            .HasOne<Game>()
            .WithMany()
            .HasForeignKey("GameId")
            .OnDelete(DeleteBehavior.Cascade),

        join =>
        {
            join.HasKey("GameId", "PlatformId");
        }
    );

builder.HasMany(x => x.Features)
    .WithMany()
    .UsingEntity<Dictionary<string, object>>(
        "GameFeatures",

        right => right
            .HasOne<Feature>()
            .WithMany()
            .HasForeignKey("FeatureId")
            .OnDelete(DeleteBehavior.Restrict),

        left => left
            .HasOne<Game>()
            .WithMany()
            .HasForeignKey("GameId")
            .OnDelete(DeleteBehavior.Cascade),

        join =>
        {
            join.HasKey("GameId", "FeatureId");
        }
    );
    }
}