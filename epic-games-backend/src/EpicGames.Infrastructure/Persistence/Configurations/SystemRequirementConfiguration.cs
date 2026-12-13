using EpicGames.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class SystemRequirementConfiguration
    : IEntityTypeConfiguration<SystemRequirement>
{
    public void Configure(
        EntityTypeBuilder<SystemRequirement> builder)
    {
        builder.ToTable("SystemRequirements");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Type)
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.Property(x => x.OS)
            .HasMaxLength(200);

        builder.Property(x => x.Processor)
            .HasMaxLength(300);

        builder.Property(x => x.Memory)
            .HasMaxLength(100);

        builder.Property(x => x.Graphics)
            .HasMaxLength(300);

        builder.Property(x => x.Storage)
            .HasMaxLength(100);

        builder.Property(x => x.DirectX)
            .HasMaxLength(50);

        builder.Property(x => x.AdditionalNotes)
            .HasMaxLength(2000);

        builder.HasOne(x => x.Game)
            .WithMany(x => x.SystemRequirements)
            .HasForeignKey(x => x.GameId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => new
        {
            x.GameId,
            x.Type
        }).IsUnique();
    }
}