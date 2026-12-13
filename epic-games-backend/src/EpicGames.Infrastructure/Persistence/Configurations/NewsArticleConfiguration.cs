using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class NewsArticleConfiguration
    : IEntityTypeConfiguration<NewsArticle>
{
    public void Configure(
        EntityTypeBuilder<NewsArticle> builder)
    {
        builder.ToTable("NewsArticles", table =>
        {
            table.HasCheckConstraint(
                "CK_NewsArticles_PublishedAt",
                "NOT \"IsPublished\" OR \"PublishedAt\" IS NOT NULL"
            );
        });

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Title)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(x => x.Slug)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(x => x.Summary)
            .IsRequired()
            .HasMaxLength(1000);

        builder.Property(x => x.Content)
            .IsRequired()
            .HasMaxLength(50000);

        builder.Property(x => x.CoverImage)
            .HasMaxLength(1000);

        builder.Property(x => x.Author)
            .IsRequired()
            .HasMaxLength(150);

        builder.HasIndex(x => x.Slug)
            .IsUnique();

        builder.HasIndex(x => new
        {
            x.IsPublished,
            x.PublishedAt
        });
    }
}