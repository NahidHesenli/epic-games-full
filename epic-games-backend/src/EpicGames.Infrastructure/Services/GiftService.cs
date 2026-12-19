using System.Security.Cryptography;
using System.Text.Json;
using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Gifts;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Identity;
using EpicGames.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class GiftService(AppDbContext context, ILookupNormalizer normalizer) : IGiftService
{
    private const string Accepted = "accepted";
    private const string Declined = "declined";
    private const string Expired = "expired";
    private const string AlreadyOwned = "already-owned";
    private const string Unavailable = "unavailable";

    public Task<int> CountPendingAsync(Guid userId, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        return context.Gifts.CountAsync(x => x.RecipientId == userId && x.Decision == null &&
            x.DeliverAt <= now && x.ExpiresAt > now, ct);
    }

    public async Task<GiftQuote?> QuoteAsync(GiftProductQuery query, CancellationToken ct)
    {
        var product = await FindProductAsync(query, DateTimeOffset.UtcNow, ct);
        return product is null ? null : new GiftQuote(product.Item.GameId, product.Item.GameOfferId,
            product.Item.ProductName, product.GameSlug, product.Image, product.Item.FinalPrice, true,
            product.Artwork, product.AgeRating, product.Item.BasePrice, product.Item.DiscountPercent, product.DiscountEndsAt);
    }

    public async Task<GiftRecipient?> FindRecipientAsync(Guid userId, string recipient, CancellationToken ct)
    {
        var identifier = recipient.Trim();
        var users = context.Users.AsNoTracking().Where(x => x.IsActive);
        if (identifier.Contains('@'))
        {
            var email = normalizer.NormalizeEmail(identifier);
            users = users.Where(x => x.NormalizedEmail == email);
        }
        else
        {
            var name = identifier.ToUpperInvariant();
            users = users.Where(x => x.DisplayName == identifier || x.DisplayName.ToUpper() == name);
        }

        var matches = await users.Select(x => new GiftRecipient(x.Id, x.DisplayName)).Take(2).ToListAsync(ct);
        return matches.Count == 1 && matches[0].Id != userId ? matches[0] : null;
    }

    public async Task<PagedResult<GiftDto>> ListAsync(Guid userId, GiftListView view, int page, int pageSize, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var giftsQuery = context.Gifts.AsNoTracking();
        var received = giftsQuery.Where(gift => gift.RecipientId == userId && gift.DeliverAt <= now);
        var query = view switch
        {
            GiftListView.Sent => giftsQuery.Where(gift => gift.SenderId == userId),
            GiftListView.Unopened => received.Where(gift => gift.Decision == null && gift.ExpiresAt > now),
            GiftListView.All => giftsQuery.Where(gift => gift.SenderId == userId ||
                (gift.RecipientId == userId && gift.DeliverAt <= now)),
            _ => received
        };
        var count = await query.CountAsync(ct);
        var offset = ((long)page - 1) * pageSize;
        if (offset >= count) return new PagedResult<GiftDto>([], count, page, pageSize);

        var gifts = await query.Include(x => x.Order).ThenInclude(x => x.Items)
            .OrderByDescending(x => x.Order.CreatedAt).ThenByDescending(x => x.OrderId)
            .Skip((int)offset).Take(pageSize).ToListAsync(ct);
        return new PagedResult<GiftDto>(gifts.Select(x => Map(x, now, x.SenderId == userId)).ToArray(), count, page, pageSize);
    }

    public async Task<GiftResult> SendAsync(Guid userId, Guid requestId, SendGiftRequest request, CancellationToken ct)
    {
        if (requestId == Guid.Empty) return new(400, "A valid gift request ID is required.");
        if (!request.AcceptedTerms) return new(400, "Confirm the gift before placing the order.");

        var hasEmail = !string.IsNullOrWhiteSpace(request.RecipientEmail);
        if (request.RecipientId == Guid.Empty || request.RecipientId.HasValue == hasEmail)
            return new(400, "Select a recipient for this gift.");

        var email = hasEmail ? normalizer.NormalizeEmail(request.RecipientEmail!.Trim()) : null;
        var recipientKey = request.RecipientId is Guid selected ? $"id:{selected:N}" : email;
        var message = request.Message?.Trim() ?? string.Empty;
        var scheduled = request.DeliverAt?.ToUniversalTime();
        var key = $"gift:{requestId:N}";
        // Keep fingerprints compatible with orders submitted by older checkout clients.
        var requestHash = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(new
        {
            email = recipientKey, message, scheduled, request.GameId, request.OfferId, request.ExpectedPrice, SimulatePayment = true
        })));
        var existing = await FindRequestAsync(userId, key, ct);
        if (existing is not null) return Replay(existing, requestHash);
        var now = DateTimeOffset.UtcNow;
        if (scheduled is not null && (scheduled < now || scheduled > now.AddDays(90)))
            return new(400, "Choose a delivery time within the next 90 days.");

        var sender = await context.Users.AsNoTracking().SingleOrDefaultAsync(x => x.Id == userId && x.IsActive, ct);
        if (sender is null) return new(403, "Your account is unavailable.");
        var recipientId = request.RecipientId ?? await context.Users.AsNoTracking()
            .Where(x => x.NormalizedEmail == email && x.IsActive && x.Id != userId)
            .Select(x => (Guid?)x.Id).SingleOrDefaultAsync(ct);
        if (recipientId is null || recipientId == userId) return new(400, "This recipient cannot receive gifts.");

        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        var recipient = await LockRecipientAsync(recipientId.Value, ct);
        existing = await FindRequestAsync(userId, key, ct);
        if (existing is not null) return Replay(existing, requestHash);
        if (recipient is null || !recipient.IsActive || (hasEmail && recipient.NormalizedEmail != email))
            return new(400, "This recipient cannot receive gifts.");

        var product = await FindProductAsync(request, now, ct);
        if (product is null) return new(404, "This product is unavailable for gifting.");
        var item = product.Item;
        if (item.FinalPrice != request.ExpectedPrice)
            return new(409, "The gift price changed. Review the new price before continuing.");

        var eligibility = await CheckOwnershipAsync(recipient.Id, item, ct);
        if (eligibility is not null) return new(409, EligibilityMessage(eligibility));
        var duplicate = await context.Gifts.AnyAsync(g => g.RecipientId == recipient.Id &&
            g.Decision == null && g.ExpiresAt > now &&
            g.Order.Items.Any(x => x.GameId == item.GameId && x.GameOfferId == item.GameOfferId), ct);
        if (duplicate) return new(409, "This recipient already has a pending gift for this product.");

        var order = new Order
        {
            Id = Guid.NewGuid(),
            OrderNumber = CheckoutService.CreateOrderNumber(now),
            UserId = userId,
            Status = OrderStatus.GiftPending,
            Subtotal = item.BasePrice,
            Total = item.FinalPrice,
            DiscountAmount = item.DiscountAmount,
            IdempotencyKey = key,
            RequestHash = requestHash,
            CreatedAt = now,
            Items = [item]
        };
        var delivery = scheduled ?? now;
        var gift = new Gift
        {
            Order = order,
            OrderId = order.Id,
            SenderId = userId,
            RecipientId = recipient.Id,
            SenderName = sender.DisplayName,
            RecipientName = recipient.DisplayName,
            Message = message,
            DeliverAt = delivery,
            ExpiresAt = delivery.AddDays(14),
            GameSlug = product.GameSlug,
            Image = product.Image,
            IncludedDlcIds = product.IncludedDlcIds
        };
        context.Gifts.Add(gift);
        try
        {
            await context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return new(201, "Gift order placed.", Map(gift, now, isSent: true));
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            await transaction.RollbackAsync(ct);
            context.ChangeTracker.Clear();
            existing = await FindRequestAsync(userId, key, ct);
            return existing is null ? new(409, "Gift order conflicted. Try again.") : Replay(existing, requestHash);
        }
    }

    public async Task<GiftResult> RespondAsync(Guid userId, Guid giftId, bool accept, CancellationToken ct)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        var recipient = await LockRecipientAsync(userId, ct);
        if (recipient is null || !recipient.IsActive) return new(403, "Your account is unavailable.");
        var now = DateTimeOffset.UtcNow;
        var gift = await context.Gifts.AsNoTracking().Include(x => x.Order).ThenInclude(x => x.Items)
            .SingleOrDefaultAsync(x => x.OrderId == giftId && x.RecipientId == userId && x.DeliverAt <= now, ct);
        if (gift is null) return new(404, "Gift not found.");

        var original = gift.Decision;
        if (original is not null)
            return original == (accept ? Accepted : Declined) || (accept && original is AlreadyOwned or Unavailable)
                ? new(200, "Gift already processed.", Map(gift, now, isSent: false))
                : new(409, "This gift is no longer pending.");

        var order = gift.Order;
        var item = order.Items.Single();
        var decision = gift.ExpiresAt <= now ? Expired : Declined;
        if (accept && decision != Expired)
        {
            decision = await CheckOwnershipAsync(userId, item, ct) ?? Accepted;
            if (decision == Accepted && gift.IncludedDlcIds.Length > 0 &&
                await context.GameOffers.CountAsync(x => gift.IncludedDlcIds.Contains(x.Id), ct) != gift.IncludedDlcIds.Length)
                decision = Unavailable;
        }

        var updated = await context.Gifts.Where(x => x.OrderId == giftId && x.Decision == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Decision, decision)
                .SetProperty(x => x.ResolvedAt, now), ct);
        if (updated == 0) return new(409, "This gift is no longer pending.");

        var status = decision == Accepted ? OrderStatus.Completed : OrderStatus.Refunded;
        await context.Orders.Where(x => x.Id == giftId).ExecuteUpdateAsync(s => s
            .SetProperty(x => x.Status, status)
            .SetProperty(x => x.CompletedAt, decision == Accepted ? now : (DateTimeOffset?)null), ct);
        try
        {
            if (decision == Accepted)
            {
                await CheckoutService.GrantEntitlementsAsync(context, userId, order, now, ct, gift.IncludedDlcIds);
                if (item.ProductType != CartItemType.DLC)
                    await context.WishlistItems.Where(x => x.UserId == userId && x.GameId == item.GameId)
                        .ExecuteDeleteAsync(ct);
                await context.SaveChangesAsync(ct);
            }

            await transaction.CommitAsync(ct);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            return new(409, "Ownership changed. Reopen the gift and try again.");
        }

        gift.Decision = decision;
        gift.ResolvedAt = now;
        return new(200, "Gift processed.", Map(gift, now, isSent: false));
    }

    public async Task ExpireAsync(CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        await context.Database.ExecuteSqlInterpolatedAsync($"""
            WITH expired AS (
                UPDATE "Gifts" SET "Decision" = {Expired}, "ResolvedAt" = {now}
                WHERE "Decision" IS NULL AND "ExpiresAt" <= {now}
                RETURNING "OrderId"
            )
            UPDATE "Orders" AS o SET "Status" = {nameof(OrderStatus.Refunded)}
            FROM expired WHERE o."Id" = expired."OrderId"
            """, ct);
    }

    private async Task<Product?> FindProductAsync(GiftProductQuery query, DateTimeOffset now, CancellationToken ct)
    {
        var game = await context.Games.AsNoTracking()
            .Include(x => x.Promotions.Where(p => p.IsEnabled && p.StartsAt <= now && p.EndsAt > now))
            .SingleOrDefaultAsync(x => x.Id == query.GameId && x.IsPublished && !x.IsArchived &&
                x.ReleaseStatus == GameReleaseStatus.Released, ct);
        if (game is null) return null;

        var item = new OrderItem { GameId = game.Id, ProductName = game.Title, ProductSlug = game.Slug, CreatedAt = now };
        var image = game.CoverImage;
        var artwork = game.BannerImage ?? image;
        DateTimeOffset? discountEndsAt = null;
        int[] includedDlcIds = [];
        if (query.OfferId is int offerId)
        {
            var offer = await context.GameOffers.AsNoTracking().Include(x => x.IncludedDlcs)
                .SingleOrDefaultAsync(x => x.Id == offerId && x.GameId == game.Id && x.IsPublished, ct);
            if (offer is null || offer.Price <= 0) return null;
            item.GameOfferId = offer.Id;
            item.ProductType = offer.Type == GameOfferType.Edition ? CartItemType.Edition : CartItemType.DLC;
            item.ProductName = offer.Title;
            item.ProductSlug = offer.Slug;
            item.BasePrice = item.FinalPrice = offer.Price;
            image = offer.ImageUrl ?? image;
            artwork = offer.ImageUrl ?? artwork;
            includedDlcIds = offer.IncludedDlcs.Select(x => x.DlcOfferId).Distinct().ToArray();
        }
        else
        {
            var promotion = game.Promotions.OrderByDescending(x => x.DiscountPercent)
                .ThenByDescending(x => x.EndsAt).ThenBy(x => x.Id).FirstOrDefault();
            var price = GamePricingCalculator.Create(game.BasePrice, game.ReleaseStatus,
                promotion?.DiscountPercent ?? 0, promotion?.EndsAt);
            if (price.Price <= 0) return null;
            item.ProductType = CartItemType.BaseGame;
            item.BasePrice = price.OriginalPrice ?? price.Price;
            item.FinalPrice = price.Price;
            item.DiscountAmount = item.BasePrice - item.FinalPrice;
            item.DiscountPercent = price.DiscountPercent;
            discountEndsAt = price.DiscountEndsAt;
        }

        return new Product(item, game.Slug, image, artwork, game.AgeRating, discountEndsAt, includedDlcIds);
    }

    private async Task<string?> CheckOwnershipAsync(Guid userId, OrderItem item, CancellationToken ct)
    {
        var ownership = await context.UserEntitlements.AsNoTracking()
            .Where(x => x.UserId == userId && x.GameId == item.GameId)
            .Select(x => new { x.GameOfferId, x.Type }).ToListAsync(ct);
        var ownsGame = ownership.Any(x => x.Type is EntitlementType.BaseGame or EntitlementType.Edition);
        if (item.GameOfferId is null ? ownsGame : ownership.Any(x => x.GameOfferId == item.GameOfferId))
            return AlreadyOwned;
        return item.ProductType == CartItemType.DLC && !ownsGame ? Unavailable : null;
    }

    private Task<ApplicationUser?> LockRecipientAsync(Guid userId, CancellationToken ct) => context.Users
        .FromSqlInterpolated($"SELECT * FROM \"AspNetUsers\" WHERE \"Id\" = {userId} FOR NO KEY UPDATE")
        .AsNoTracking().SingleOrDefaultAsync(ct);

    private Task<Gift?> FindRequestAsync(Guid userId, string key, CancellationToken ct) => context.Gifts.AsNoTracking()
        .Include(x => x.Order).ThenInclude(x => x.Items)
        .SingleOrDefaultAsync(x => x.SenderId == userId && x.Order.IdempotencyKey == key, ct);

    private static GiftResult Replay(Gift gift, string requestHash) =>
        gift.Order.RequestHash == requestHash
            ? new(200, "Existing gift returned.", Map(gift, DateTimeOffset.UtcNow, isSent: true))
            : new(409, "The gift request ID was already used for a different order.");

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    private static string EligibilityMessage(string reason) => reason == AlreadyOwned
        ? "The recipient already owns this product."
        : "The recipient needs the base game to receive this add-on.";

    private static GiftDto Map(Gift gift, DateTimeOffset now, bool isSent) => new(
        gift.OrderId, gift.Order.OrderNumber, gift.Order.Items.Single().ProductName, gift.GameSlug,
        gift.Image, gift.SenderName, gift.RecipientName, gift.Message, gift.Order.Total,
        gift.Order.CreatedAt, gift.DeliverAt, gift.ExpiresAt, gift.ResolvedAt,
        gift.Decision ?? (gift.ExpiresAt <= now ? Expired : gift.DeliverAt > now ? "scheduled" : "pending"), isSent);

    private sealed record Product(OrderItem Item, string GameSlug, string? Image, string? Artwork,
        string? AgeRating, DateTimeOffset? DiscountEndsAt, int[] IncludedDlcIds);
}
