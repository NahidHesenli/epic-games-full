using EpicGames.Application.DTOs.Homepage;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.Infrastructure.Services;

public class AdminHomepageService : IAdminHomepageService
{
    private readonly AppDbContext _context;
    private readonly IHomepageService _homepage;

    public AdminHomepageService(AppDbContext context, IHomepageService homepage)
    {
        _context = context;
        _homepage = homepage;
    }

    public async Task<IReadOnlyList<HomepageSectionDto>> GetSectionsAsync(CancellationToken ct = default) =>
        (await _homepage.GetAsync(true, ct)).Sections;

    public async Task<HomepageAdminResult> CreateSectionAsync(HomepageSectionRequest request, CancellationToken ct = default)
    {
        var error = Validate(request.VisibleFrom, request.VisibleUntil);
        if (error is not null) return Bad(error);
        var entity = new HomepageSection();
        Apply(entity, request);
        _context.HomepageSections.Add(entity);
        return await SaveAsync("Homepage section created.", entity, ct, 201);
    }

    public async Task<HomepageAdminResult> UpdateSectionAsync(int id, HomepageSectionRequest request, CancellationToken ct = default)
    {
        var entity = await _context.HomepageSections.FindAsync([id], ct);
        if (entity is null) return NotFound();
        var error = Validate(request.VisibleFrom, request.VisibleUntil);
        if (error is not null) return Bad(error);
        Apply(entity, request);
        return await SaveAsync("Homepage section updated.", entity, ct);
    }

    public async Task<HomepageAdminResult> DeleteSectionAsync(int id, CancellationToken ct = default)
    {
        var entity = await _context.HomepageSections.FindAsync([id], ct);
        if (entity is null) return NotFound();
        _context.Remove(entity);
        await _context.SaveChangesAsync(ct);
        return new(204, "Homepage section deleted.");
    }

    public async Task<HomepageAdminResult> SetSectionPublishedAsync(int id, bool published, CancellationToken ct = default)
    {
        var entity = await _context.HomepageSections.FindAsync([id], ct);
        if (entity is null) return NotFound();
        entity.IsPublished = published;
        entity.UpdatedAt = DateTimeOffset.UtcNow;
        await _context.SaveChangesAsync(ct);
        return new(200, published ? "Homepage section published." : "Homepage section unpublished.");
    }

    public Task<HomepageAdminResult> ReorderSectionsAsync(ReorderRequest request, CancellationToken ct = default) =>
        ReorderAsync(_context.HomepageSections, request.Ids, "Homepage sections reordered.", ct);

    public async Task<HomepageAdminResult> AddSectionItemAsync(int sectionId, AddHomepageSectionItemRequest request, CancellationToken ct = default)
    {
        var section = await _context.HomepageSections.FindAsync([sectionId], ct);
        if (section is null) return NotFound("Homepage section not found.");
        if (section.Source != HomepageSectionSource.Manual) return Bad("Items can only be managed for manual sections.");
        if (!await _context.Games.AnyAsync(x => x.Id == request.GameId, ct)) return NotFound("Game not found.");
        var item = new HomepageSectionItem { HomepageSectionId = sectionId, GameId = request.GameId, DisplayOrder = request.DisplayOrder };
        _context.HomepageSectionItems.Add(item);
        return await SaveAsync("Section item added.", item, ct, 201);
    }

    public async Task<HomepageAdminResult> RemoveSectionItemAsync(int sectionId, int itemId, CancellationToken ct = default)
    {
        var item = await _context.HomepageSectionItems.SingleOrDefaultAsync(x => x.Id == itemId && x.HomepageSectionId == sectionId, ct);
        if (item is null) return NotFound("Section item not found.");
        _context.Remove(item);
        await _context.SaveChangesAsync(ct);
        return new(204, "Section item removed.");
    }

    public async Task<HomepageAdminResult> ReorderSectionItemsAsync(int sectionId, ReorderRequest request, CancellationToken ct = default)
    {
        if (!await _context.HomepageSections.AnyAsync(x => x.Id == sectionId, ct)) return NotFound("Homepage section not found.");
        return await ReorderAsync(_context.HomepageSectionItems.Where(x => x.HomepageSectionId == sectionId),
            request.Ids, "Section items reordered.", ct);
    }

    public async Task<IReadOnlyList<HeroSlideDto>> GetHeroSlidesAsync(CancellationToken ct = default) =>
        (await _homepage.GetAsync(true, ct)).HeroSlides;

    public async Task<HomepageAdminResult> CreateHeroSlideAsync(HeroSlideRequest request, CancellationToken ct = default)
    {
        var validation = await ValidateHeroAsync(request, ct);
        if (validation is not null) return validation;
        var entity = new HeroSlide();
        Apply(entity, request);
        _context.HeroSlides.Add(entity);
        return await SaveAsync("Hero slide created.", entity, ct, 201);
    }

    public async Task<HomepageAdminResult> UpdateHeroSlideAsync(int id, HeroSlideRequest request, CancellationToken ct = default)
    {
        var entity = await _context.HeroSlides.FindAsync([id], ct);
        if (entity is null) return NotFound("Hero slide not found.");
        var validation = await ValidateHeroAsync(request, ct);
        if (validation is not null) return validation;
        Apply(entity, request);
        return await SaveAsync("Hero slide updated.", entity, ct);
    }

    public async Task<HomepageAdminResult> DeleteHeroSlideAsync(int id, CancellationToken ct = default)
    {
        var entity = await _context.HeroSlides.FindAsync([id], ct);
        if (entity is null) return NotFound("Hero slide not found.");
        _context.Remove(entity);
        await _context.SaveChangesAsync(ct);
        return new(204, "Hero slide deleted.");
    }

    public async Task<HomepageAdminResult> SetHeroSlidePublishedAsync(int id, bool published, CancellationToken ct = default)
    {
        var entity = await _context.HeroSlides.FindAsync([id], ct);
        if (entity is null) return NotFound("Hero slide not found.");
        entity.IsPublished = published;
        entity.UpdatedAt = DateTimeOffset.UtcNow;
        await _context.SaveChangesAsync(ct);
        return new(200, published ? "Hero slide published." : "Hero slide unpublished.");
    }

    public Task<HomepageAdminResult> ReorderHeroSlidesAsync(ReorderRequest request, CancellationToken ct = default) =>
        ReorderAsync(_context.HeroSlides, request.Ids, "Hero slides reordered.", ct);

    private async Task<HomepageAdminResult> ValidateHeroAsync(HeroSlideRequest request, CancellationToken ct)
    {
        var error = Validate(request.VisibleFrom, request.VisibleUntil);
        if (error is not null) return Bad(error);
        if (request.GameId.HasValue && !await _context.Games.AnyAsync(x => x.Id == request.GameId, ct)) return NotFound("Game not found.");
        return null!;
    }

    private async Task<HomepageAdminResult> ReorderAsync<T>(
    IQueryable<T> query,
    IReadOnlyList<int> ids,
    string message,
    CancellationToken ct)
    where T : BaseEntity
{
    if (ids.Count == 0 ||
        ids.Distinct().Count() != ids.Count)
    {
        return Bad(
            "Reorder ids must be non-empty and unique."
        );
    }

    await using var transaction =
        await _context.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.Serializable,
            ct
        );

    try
    {
        var entities = await query.ToListAsync(ct);

        if (entities.Count != ids.Count ||
            entities.Select(x => x.Id).Except(ids).Any())
        {
            return Bad(
                "Reorder request must contain every current item exactly once."
            );
        }

        var byId = entities.ToDictionary(x => x.Id);

        var reserved = entities
            .Select(x => GetDisplayOrder(x))
            .ToHashSet();

        for (int i = 0; i < ids.Count; i++)
        {
            reserved.Add(i);
        }

        int temporaryOrder = ids.Count;

        foreach (var id in ids)
        {
            while (!reserved.Add(temporaryOrder))
            {
                temporaryOrder++;
            }

            SetDisplayOrder(
                byId[id],
                temporaryOrder
            );

            temporaryOrder++;
        }

        await _context.SaveChangesAsync(ct);

        for (int index = 0; index < ids.Count; index++)
        {
            SetDisplayOrder(byId[ids[index]], index);
        }

        await _context.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);

        return new(200, message);
    }
    catch (DbUpdateConcurrencyException)
    {
        await transaction.RollbackAsync(ct);
        _context.ChangeTracker.Clear();

        return new(409, "Homepage data changed. Retry.");
    }
    catch (DbUpdateException ex)
        when (ex.InnerException is Npgsql.PostgresException pg &&
              (pg.SqlState == "23505" ||
               pg.SqlState == "40001" ||
               pg.SqlState == "40P01"))
    {
        await transaction.RollbackAsync(ct);
        _context.ChangeTracker.Clear();

        return new(409, "Homepage order conflict. Retry.");
    }
    catch (Npgsql.PostgresException ex)
        when (ex.SqlState == "40001" ||
              ex.SqlState == "40P01")
    {
        await transaction.RollbackAsync(ct);
        _context.ChangeTracker.Clear();

        return new(409, "Homepage order conflict. Retry.");
    }
}
private static int GetDisplayOrder<T>(T entity)
    where T : BaseEntity
{
    return entity switch
    {
        HomepageSection section => section.DisplayOrder,
        HomepageSectionItem item => item.DisplayOrder,
        HeroSlide slide => slide.DisplayOrder,

        _ => throw new InvalidOperationException(
            "Unsupported homepage entity."
        )
    };
}

    private static void SetDisplayOrder<T>(T entity, int order) where T : BaseEntity
    {
        switch (entity)
        {
            case HomepageSection section: section.DisplayOrder = order; break;
            case HomepageSectionItem item: item.DisplayOrder = order; break;
            case HeroSlide slide: slide.DisplayOrder = order; break;
        }
        entity.UpdatedAt = DateTimeOffset.UtcNow;
    }

    private async Task<HomepageAdminResult> SaveAsync(
    string message,
    BaseEntity entity,
    CancellationToken ct,
    int status = 200)
{
    try
    {
        await _context.SaveChangesAsync(ct);

        return new(status, message, new
        {
            entity.Id
        });
    }
    catch (DbUpdateException ex)
        when (ex.InnerException is Npgsql.PostgresException pg &&
              (pg.SqlState == "23505" ||
               pg.SqlState == "23503"))
    {
        _context.ChangeTracker.Clear();

        return new(
            409,
            "Slug, game or display order conflicts with an existing homepage record."
        );
    }
}

    private static void Apply(HomepageSection entity, HomepageSectionRequest request)
    {
        entity.Title = request.Title.Trim();
        entity.Slug = request.Slug.Trim().ToLowerInvariant();
        entity.SectionType = request.SectionType;
        entity.Source = request.Source;
        entity.DisplayOrder = request.DisplayOrder;
        entity.MaxItems = request.MaxItems;
        entity.IsPublished = request.IsPublished;
        entity.VisibleFrom = request.VisibleFrom?.ToUniversalTime();
        entity.VisibleUntil = request.VisibleUntil?.ToUniversalTime();
        entity.UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static void Apply(HeroSlide entity, HeroSlideRequest request)
    {
        entity.Title = request.Title.Trim(); entity.Description = request.Description.Trim();
        entity.ImageUrl = request.ImageUrl.Trim(); entity.ButtonText = request.ButtonText.Trim();
        entity.GameId = request.GameId; entity.DisplayOrder = request.DisplayOrder;
        entity.IsPublished = request.IsPublished;
        entity.VisibleFrom = request.VisibleFrom?.ToUniversalTime();
        entity.VisibleUntil = request.VisibleUntil?.ToUniversalTime();
        entity.UpdatedAt = DateTimeOffset.UtcNow;
    }

    private static string? Validate(DateTimeOffset? from, DateTimeOffset? until) =>
        from.HasValue && until.HasValue && until <= from ? "VisibleUntil must be later than VisibleFrom." : null;
    private static HomepageAdminResult Bad(string message) => new(400, message);
    private static HomepageAdminResult NotFound(string message = "Homepage section not found.") => new(404, message);

    public async Task<IReadOnlyList<HomepageSectionItemDto>?>
    GetSectionItemsAsync(
        int sectionId,
        CancellationToken ct = default)
{
    var exists = await _context.HomepageSections
        .AnyAsync(x => x.Id == sectionId, ct);

    if (!exists)
    {
        return null;
    }

    return await _context.HomepageSectionItems
        .AsNoTracking()
        .Where(x => x.HomepageSectionId == sectionId)
        .OrderBy(x => x.DisplayOrder)
        .Select(x => new HomepageSectionItemDto(
            x.Id,
            x.HomepageSectionId,
            x.GameId,
            x.Game.Title,
            x.Game.Slug,
            x.Game.CoverImage,
            x.DisplayOrder,
            x.Game.IsPublished,
            x.Game.IsArchived
        ))
        .ToListAsync(ct);
}
}
