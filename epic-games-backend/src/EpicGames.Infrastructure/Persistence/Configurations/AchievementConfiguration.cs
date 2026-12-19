using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class AchievementConfiguration : IEntityTypeConfiguration<Achievement>
{
    public void Configure(EntityTypeBuilder<Achievement> builder)
    {
        builder.ToTable("Achievements", table =>
        {
            table.HasCheckConstraint("CK_Achievements_Target", "\"Target\" > 0 AND \"Metric\" IN ('sessions', 'play-seconds')");
            table.HasCheckConstraint("CK_Achievements_Xp", "\"Xp\" BETWEEN 5 AND 200 AND \"Xp\" % 5 = 0");
        });
        builder.HasIndex(x => new { x.GameId, x.IsArchived });
        builder.Property(x => x.Title).HasMaxLength(100);
        builder.Property(x => x.Description).HasMaxLength(500);
        builder.Property(x => x.Metric).HasMaxLength(20);
        builder.HasOne(x => x.Game).WithMany().HasForeignKey(x => x.GameId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class AchievementProgressConfiguration : IEntityTypeConfiguration<AchievementProgress>
{
    public void Configure(EntityTypeBuilder<AchievementProgress> builder)
    {
        builder.ToTable("AchievementProgress", table =>
        {
            table.HasCheckConstraint("CK_AchievementProgress_Values", "\"Sessions\" >= 0 AND \"PlaySeconds\" >= 0");
            table.HasCheckConstraint("CK_AchievementProgress_Session", "(\"SessionId\" IS NULL) = (\"StartedAt\" IS NULL)");
        });
        builder.HasKey(x => new { x.UserId, x.GameId });
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Game>().WithMany().HasForeignKey(x => x.GameId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class AchievementUnlockConfiguration : IEntityTypeConfiguration<AchievementUnlock>
{
    public void Configure(EntityTypeBuilder<AchievementUnlock> builder)
    {
        builder.ToTable("AchievementUnlocks");
        builder.HasKey(x => new { x.UserId, x.AchievementId });
        builder.HasIndex(x => new { x.UserId, x.UnlockedAt });
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(x => x.Achievement).WithMany().HasForeignKey(x => x.AchievementId).OnDelete(DeleteBehavior.Cascade);
    }
}
