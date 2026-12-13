namespace EpicGames.Application.DTOs.Categories;

public record CategoryDto(
    int Id,
    string Name,
    string Slug,
    string? Image,
    int GameCount
);