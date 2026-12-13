using EpicGames.Application.DTOs.Homepage;

namespace EpicGames.Application.Interfaces;

public interface IHomepageService
{
    Task<HomepageDto> GetAsync(bool preview = false, CancellationToken ct = default);
}

public interface IAdminHomepageService
{
    Task<IReadOnlyList<HomepageSectionDto>> GetSectionsAsync(CancellationToken ct = default);
    Task<HomepageAdminResult> CreateSectionAsync(HomepageSectionRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> UpdateSectionAsync(int id, HomepageSectionRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> DeleteSectionAsync(int id, CancellationToken ct = default);
    Task<HomepageAdminResult> SetSectionPublishedAsync(int id, bool published, CancellationToken ct = default);
    Task<HomepageAdminResult> ReorderSectionsAsync(ReorderRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> AddSectionItemAsync(int sectionId, AddHomepageSectionItemRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> RemoveSectionItemAsync(int sectionId, int itemId, CancellationToken ct = default);
    Task<HomepageAdminResult> ReorderSectionItemsAsync(int sectionId, ReorderRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<HeroSlideDto>> GetHeroSlidesAsync(CancellationToken ct = default);
    Task<HomepageAdminResult> CreateHeroSlideAsync(HeroSlideRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> UpdateHeroSlideAsync(int id, HeroSlideRequest request, CancellationToken ct = default);
    Task<HomepageAdminResult> DeleteHeroSlideAsync(int id, CancellationToken ct = default);
    Task<HomepageAdminResult> SetHeroSlidePublishedAsync(int id, bool published, CancellationToken ct = default);
    Task<HomepageAdminResult> ReorderHeroSlidesAsync(ReorderRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<HomepageSectionItemDto>?>
    GetSectionItemsAsync(
        int sectionId,
        CancellationToken ct = default
    );
}
