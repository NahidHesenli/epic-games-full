using EpicGames.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EpicGames.Infrastructure.Persistence.Configurations;

public class UsedRefreshTokenConfiguration
    : IEntityTypeConfiguration<UsedRefreshToken>
{
    public void Configure(
        EntityTypeBuilder<UsedRefreshToken> builder)
    {
        builder.ToTable("UsedRefreshTokens");

        builder.HasKey(x => x.TokenHash);

        builder.Property(x => x.TokenHash)
            .IsRequired()
            .HasMaxLength(64);

        builder.HasIndex(x => x.SessionId);

        builder.HasOne(x => x.Session)
            .WithMany()
            .HasForeignKey(x => x.SessionId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}