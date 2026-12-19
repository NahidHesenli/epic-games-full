using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class GameReviewConfiguration : IEntityTypeConfiguration<GameReview>
{
    public void Configure(EntityTypeBuilder<GameReview> builder)
    {
        builder.ToTable("GameReviews", table => table.HasCheckConstraint("CK_GameReviews_Score", "\"Score\" BETWEEN 1 AND 5"));
        builder.HasIndex(x => new { x.GameId, x.UserId }).IsUnique();
        builder.HasIndex(x => new { x.GameId, x.UpdatedAt });
        builder.Property(x => x.Comment).HasMaxLength(1200);
        builder.HasOne<Game>().WithMany().HasForeignKey(x => x.GameId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
