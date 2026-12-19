using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using EpicGames.Application.DTOs.Cart;
using EpicGames.Application.DTOs.Orders;
using EpicGames.Application.Interfaces;
using EpicGames.Domain.Entities;
using EpicGames.Domain.Enums;
using EpicGames.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Npgsql;

namespace EpicGames.Infrastructure.Services;

public class CheckoutService : ICheckoutService
{
    private readonly AppDbContext _context;
    private readonly ICartService _cartService;
    private readonly IHostEnvironment _environment;

    public CheckoutService(
        AppDbContext context,
        ICartService cartService,
        IHostEnvironment environment)
    {
        _context = context;
        _cartService = cartService;
        _environment = environment;
    }

    public async Task<CheckoutResult> CheckoutAsync(
        Guid userId,
        string idempotencyKey,
        CheckoutRequest request,
        CancellationToken cancellationToken = default)
    {
        idempotencyKey = idempotencyKey.Trim();

        var validation = ValidateRequest(idempotencyKey, request);
        if (validation is not null)
        {
            return validation;
        }

        var requestHash = CreateRequestHash(request);
        var existing = await FindOrderAsync(
            userId,
            idempotencyKey,
            cancellationToken
        );

        if (existing is not null)
        {
            return ExistingOrderResult(existing, requestHash);
        }

        if (!request.AcceptedTerms)
        {
            return Fail(400, "Confirm the order summary before placing the order.");
        }

        var cartId = await _context.Carts
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.Id)
            .SingleOrDefaultAsync(cancellationToken);

        if (!cartId.HasValue)
        {
            return Fail(400, "Cart is empty.");
        }

        await using var transaction = await CartTransactionLock.BeginAsync(
            _context,
            cartId.Value,
            cancellationToken
        );

        existing = await FindOrderAsync(
            userId,
            idempotencyKey,
            cancellationToken
        );

        if (existing is not null)
        {
            return ExistingOrderResult(existing, requestHash);
        }

        var cart = await _cartService.GetAsync(userId, cancellationToken);

        if (cart.ItemCount == 0)
        {
            return Fail(400, "Cart is empty.");
        }

        if (!cart.CanCheckout)
        {
            return Fail(
                409,
                "Cart contains unavailable or already owned products.",
                cart
            );
        }

        var requestItemIds = request.CartItemIds.OrderBy(x => x).ToArray();
        var currentItemIds = cart.Items.Select(x => x.Id).OrderBy(x => x).ToArray();

        if (!requestItemIds.SequenceEqual(currentItemIds))
        {
            return Fail(
                409,
                "Cart contents changed. Review the cart before checkout.",
                cart
            );
        }

        if (cart.Total > request.ExpectedTotal!.Value)
        {
            return Fail(
                409,
                "The total price increased. Review and confirm the new price.",
                cart
            );
        }

        var duplicateBundleProduct = await HasEditionDlcDuplicateAsync(
            cart,
            cancellationToken
        );

        if (duplicateBundleProduct)
        {
            return Fail(
                409,
                "A DLC is present both directly and inside an edition bundle.",
                cart
            );
        }

        var testPaymentsEnabled = _environment.IsDevelopment() || _environment.IsEnvironment("Demo");
        if (cart.Total > 0 && (!request.SimulatePayment || !testPaymentsEnabled))
        {
            return Fail(503, "Test card orders are unavailable.", cart);
        }

        var now = DateTimeOffset.UtcNow;
        var order = new Order
        {
            Id = Guid.NewGuid(),
            OrderNumber = CreateOrderNumber(now),
            UserId = userId,
            Status = OrderStatus.Completed,
            Currency = request.Currency,
            Subtotal = cart.Subtotal,
            DiscountAmount = cart.DiscountAmount,
            Total = cart.Total,
            IdempotencyKey = idempotencyKey,
            RequestHash = requestHash,
            CreatedAt = now,
            CompletedAt = now
        };

        foreach (var item in cart.Items)
        {
            order.Items.Add(CreateOrderItem(order.Id, item, now));
        }

        _context.Orders.Add(order);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);

            await GrantEntitlementsAsync(
                _context,
                userId,
                order,
                now,
                cancellationToken
            );

            await _context.CartItems
                .Where(x => x.CartId == cartId.Value)
                .ExecuteDeleteAsync(cancellationToken);

            var purchasedGameIds = order.Items
                .Where(x => x.ProductType is CartItemType.BaseGame or CartItemType.Edition)
                .Select(x => x.GameId)
                .Distinct()
                .ToArray();

            if (purchasedGameIds.Length > 0)
            {
                await _context.WishlistItems
                    .Where(x => x.UserId == userId && purchasedGameIds.Contains(x.GameId))
                    .ExecuteDeleteAsync(cancellationToken);
            }

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return new CheckoutResult(
                true,
                201,
                cart.Total > 0 ? "Test card order completed." : "Order completed without payment.",
                MapOrder(order)
            );
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  pg.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Fail(
                409,
                "Checkout conflicts with an existing order or entitlement."
            );
        }
    }

    internal static async Task GrantEntitlementsAsync(
        AppDbContext context,
        Guid userId,
        Order order,
        DateTimeOffset acquiredAt,
        CancellationToken cancellationToken,
        int[]? giftedDlcIds = null)
    {
        var existing = await context.UserEntitlements
            .Where(x => x.UserId == userId)
            .Select(x => new { x.GameId, x.GameOfferId, x.Type })
            .ToListAsync(cancellationToken);

        var ownedBaseGames = existing
            .Where(x => x.Type == EntitlementType.BaseGame ||
                        x.Type == EntitlementType.Edition)
            .Select(x => x.GameId)
            .ToHashSet();
        var ownedOffers = existing
            .Where(x => x.GameOfferId.HasValue)
            .Select(x => x.GameOfferId!.Value)
            .ToHashSet();

        var editionIds = order.Items
            .Where(x => x.ProductType == CartItemType.Edition)
            .Select(x => x.GameOfferId!.Value)
            .ToArray();

        var includedDlcs = giftedDlcIds is not null
            ? editionIds.SelectMany(id => giftedDlcIds.Select(dlcId => new EditionIncludedDlc
            {
                EditionOfferId = id,
                DlcOfferId = dlcId
            })).ToList()
            : await context.EditionIncludedDlcs
            .AsNoTracking()
            .Where(x => editionIds.Contains(x.EditionOfferId))
            .ToListAsync(cancellationToken);

        foreach (var item in order.Items)
        {
            if (item.ProductType == CartItemType.BaseGame)
            {
                AddBaseEntitlement(item);
                continue;
            }

            var offerId = item.GameOfferId!.Value;
            if (ownedOffers.Add(offerId))
            {
                context.UserEntitlements.Add(CreateEntitlement(
                    userId,
                    item.GameId,
                    offerId,
                    item.ProductType == CartItemType.Edition
                        ? EntitlementType.Edition
                        : EntitlementType.DLC,
                    order.Id,
                    item.Id,
                    acquiredAt
                ));
            }

            if (item.ProductType == CartItemType.Edition)
            {
                AddBaseEntitlement(item);

                foreach (var included in includedDlcs.Where(x =>
                    x.EditionOfferId == offerId))
                {
                    if (ownedOffers.Add(included.DlcOfferId))
                    {
                        context.UserEntitlements.Add(CreateEntitlement(
                            userId,
                            item.GameId,
                            included.DlcOfferId,
                            EntitlementType.DLC,
                            order.Id,
                            item.Id,
                            acquiredAt
                        ));
                    }
                }
            }
        }

        void AddBaseEntitlement(OrderItem sourceItem)
        {
            if (!ownedBaseGames.Add(sourceItem.GameId))
            {
                return;
            }

            context.UserEntitlements.Add(CreateEntitlement(
                userId,
                sourceItem.GameId,
                null,
                EntitlementType.BaseGame,
                order.Id,
                sourceItem.Id,
                acquiredAt
            ));
        }
    }

    private async Task<bool> HasEditionDlcDuplicateAsync(
        CartDto cart,
        CancellationToken cancellationToken)
    {
        var editionIds = cart.Items
            .Where(x => x.Type == "edition" && x.OfferId.HasValue)
            .Select(x => x.OfferId!.Value)
            .ToArray();
        var directDlcIds = cart.Items
            .Where(x => x.Type == "dlc" && x.OfferId.HasValue)
            .Select(x => x.OfferId!.Value)
            .ToArray();

        if (editionIds.Length == 0 || directDlcIds.Length == 0)
        {
            return false;
        }

        return await _context.EditionIncludedDlcs
            .AsNoTracking()
            .AnyAsync(x =>
                editionIds.Contains(x.EditionOfferId) &&
                directDlcIds.Contains(x.DlcOfferId),
                cancellationToken
            );
    }

    private Task<Order?> FindOrderAsync(
        Guid userId,
        string idempotencyKey,
        CancellationToken cancellationToken)
    {
        return _context.Orders
            .AsNoTracking()
            .Include(x => x.Items)
            .SingleOrDefaultAsync(x =>
                x.UserId == userId &&
                x.IdempotencyKey == idempotencyKey,
                cancellationToken
            );
    }

    private static CheckoutResult ExistingOrderResult(
        Order order,
        string requestHash)
    {
        if (!CryptographicOperations.FixedTimeEquals(
            Convert.FromHexString(order.RequestHash),
            Convert.FromHexString(requestHash)))
        {
            return Fail(
                409,
                "Idempotency key was already used for a different request."
            );
        }

        return new CheckoutResult(
            order.Status == OrderStatus.Completed,
            200,
            "Existing order returned for this idempotency key.",
            MapOrder(order)
        );
    }

    private static CheckoutResult? ValidateRequest(
        string idempotencyKey,
        CheckoutRequest request)
    {
        if (idempotencyKey.Length is < 16 or > 128)
        {
            return Fail(400, "Idempotency-Key must contain 16 to 128 characters.");
        }

        if (request.ExpectedTotal is null || request.ExpectedTotal < 0 ||
            decimal.Round(request.ExpectedTotal.Value, 2) != request.ExpectedTotal)
        {
            return Fail(400, "Expected total is invalid.");
        }

        if (request.Currency != "USD" ||
            request.MockPaymentOutcome is not ("success" or "failure"))
        {
            return Fail(400, "Checkout request is invalid.");
        }

        if (request.CartItemIds.Count == 0 ||
            request.CartItemIds.Count > 100 ||
            request.CartItemIds.Any(x => x <= 0) ||
            request.CartItemIds.Distinct().Count() != request.CartItemIds.Count)
        {
            return Fail(400, "Cart item identifiers are invalid.");
        }

        return null;
    }

    private static string CreateRequestHash(CheckoutRequest request)
    {
        var ids = string.Join(',', request.CartItemIds.OrderBy(x => x));
        var canonical = string.Join('|',
            ids,
            request.ExpectedTotal!.Value.ToString("F2", CultureInfo.InvariantCulture),
            request.Currency,
            request.MockPaymentOutcome
        );
        if (request.SimulatePayment)
        {
            canonical += "|test-card";
        }

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(canonical)));
    }

    internal static string CreateOrderNumber(DateTimeOffset now)
    {
        var randomPart = Guid.NewGuid().ToString("N")[..24];
        return $"EGS-{now:yyyyMMdd}-{randomPart}".ToUpperInvariant();
    }

    private static OrderItem CreateOrderItem(
        Guid orderId,
        CartItemDto item,
        DateTimeOffset createdAt)
    {
        return new OrderItem
        {
            OrderId = orderId,
            ProductType = item.Type switch
            {
                "base-game" => CartItemType.BaseGame,
                "edition" => CartItemType.Edition,
                "dlc" => CartItemType.DLC,
                _ => throw new InvalidOperationException("Unknown cart product type.")
            },
            GameId = item.GameId,
            GameOfferId = item.OfferId,
            ProductName = item.Title,
            ProductSlug = item.Slug,
            BasePrice = item.OriginalPrice,
            DiscountPercent = item.DiscountPercent,
            DiscountAmount = item.DiscountAmount,
            FinalPrice = item.Price,
            Currency = "USD",
            CreatedAt = createdAt
        };
    }

    private static UserEntitlement CreateEntitlement(
        Guid userId,
        int gameId,
        int? gameOfferId,
        EntitlementType type,
        Guid orderId,
        int orderItemId,
        DateTimeOffset acquiredAt)
    {
        return new UserEntitlement
        {
            UserId = userId,
            GameId = gameId,
            GameOfferId = gameOfferId,
            Type = type,
            OrderId = orderId,
            SourceOrderItemId = orderItemId,
            AcquiredAt = acquiredAt,
            CreatedAt = acquiredAt
        };
    }

    internal static OrderDto MapOrder(Order order)
    {
        return new OrderDto(
            order.Id,
            order.OrderNumber,
            order.Status switch
            {
                OrderStatus.Completed => "completed",
                OrderStatus.GiftPending => "gift-pending",
                OrderStatus.Refunded => "refunded",
                _ => "payment-failed"
            },
            order.Currency,
            order.Subtotal,
            order.DiscountAmount,
            order.Total,
            order.CreatedAt,
            order.CompletedAt,
            order.Items.OrderBy(x => x.Id).Select(x => new OrderItemDto(
                x.Id,
                x.ProductType switch
                {
                    CartItemType.BaseGame => "base-game",
                    CartItemType.Edition => "edition",
                    _ => "dlc"
                },
                x.GameId,
                x.GameOfferId,
                x.ProductName,
                x.ProductSlug,
                x.BasePrice,
                x.DiscountPercent,
                x.DiscountAmount,
                x.FinalPrice,
                x.Currency
            )).ToArray()
        );
    }

    private static CheckoutResult Fail(
        int statusCode,
        string message,
        CartDto? cart = null)
    {
        return new CheckoutResult(false, statusCode, message, null, cart);
    }
}
