using EpicGames.Domain.Entities;
using EpicGames.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Persistence;

public class AppDbContext
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public AppDbContext(
        DbContextOptions<AppDbContext> options
    ) : base(options)
    {
    }

    public DbSet<Game> Games => Set<Game>();

    public DbSet<GamePromotion> GamePromotions
    => Set<GamePromotion>();

    public DbSet<Platform> Platforms => Set<Platform>();

    public DbSet<GameOffer> GameOffers => Set<GameOffer>();

    public DbSet<Feature> Features => Set<Feature>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<GameCategory> GameCategories
        => Set<GameCategory>();

    public DbSet<GameMedia> GameMedia
        => Set<GameMedia>();

    public DbSet<SystemRequirement> SystemRequirements
        => Set<SystemRequirement>();

    public DbSet<WishlistItem> WishlistItems
        => Set<WishlistItem>();

    public DbSet<Cart> Carts => Set<Cart>();

public DbSet<UsedRefreshToken> UsedRefreshTokens
    => Set<UsedRefreshToken>();

public DbSet<NewsArticle> NewsArticles
    => Set<NewsArticle>();
    public DbSet<CartItem> CartItems => Set<CartItem>();

    public DbSet<UserEntitlement> UserEntitlements
        => Set<UserEntitlement>();

    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Gift> Gifts => Set<Gift>();
    public DbSet<Achievement> Achievements => Set<Achievement>();
    public DbSet<AchievementProgress> AchievementProgress => Set<AchievementProgress>();
    public DbSet<AchievementUnlock> AchievementUnlocks => Set<AchievementUnlock>();
    public DbSet<GameReview> GameReviews => Set<GameReview>();

    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    public DbSet<EditionIncludedDlc> EditionIncludedDlcs
        => Set<EditionIncludedDlc>();

    public DbSet<HomepageSection> HomepageSections
        => Set<HomepageSection>();

    public DbSet<HomepageSectionItem> HomepageSectionItems
        => Set<HomepageSectionItem>();

    public DbSet<HeroSlide> HeroSlides => Set<HeroSlide>();

        public DbSet<RefreshSession> RefreshSessions
    => Set<RefreshSession>();

    protected override void OnModelCreating(
        ModelBuilder builder
    )
    {
        base.OnModelCreating(builder);

        builder.ApplyConfigurationsFromAssembly(
            typeof(AppDbContext).Assembly
        );
    }
}
