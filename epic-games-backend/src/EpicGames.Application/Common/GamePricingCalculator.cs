using EpicGames.Domain.Enums;

namespace EpicGames.Application.Common;

public static class GamePricingCalculator
{
    public static decimal CalculatePrice(
        decimal basePrice,
        int discountPercent)
    {
        var priceInCents = basePrice * (100 - discountPercent);
        // Only a full discount can reduce a paid game's price to zero.
        return priceInCents is > 0 and < 1
            ? 0.01m
            : Math.Floor(priceInCents) / 100m;
    }

    public static GamePriceDto Create(
        decimal basePrice,
        GameReleaseStatus releaseStatus,
        int discountPercent,
        DateTimeOffset? discountEndsAt)
    {
        if (basePrice <= 0 || discountPercent <= 0 ||
            discountPercent > 100 ||
            (discountPercent == 100 &&
             releaseStatus != GameReleaseStatus.Released))
        {
            return new GamePriceDto(
                Math.Max(basePrice, 0),
                null,
                0,
                null,
                false
            );
        }

        return new GamePriceDto(
            CalculatePrice(basePrice, discountPercent),
            basePrice,
            discountPercent,
            discountEndsAt,
            discountPercent == 100
        );
    }
}

public record GamePriceDto(
    decimal Price,
    decimal? OriginalPrice,
    int DiscountPercent,
    DateTimeOffset? DiscountEndsAt,
    bool IsFreePromotion
);
