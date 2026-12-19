using EpicGames.Application.Common;
using EpicGames.Application.DTOs.Gifts;

namespace EpicGames.Application.Interfaces;

public interface IGiftService
{
    Task<GiftQuote?> QuoteAsync(GiftProductQuery query, CancellationToken ct);
    Task<GiftRecipient?> FindRecipientAsync(Guid userId, string recipient, CancellationToken ct);
    Task<int> CountPendingAsync(Guid userId, CancellationToken ct);
    Task<PagedResult<GiftDto>> ListAsync(Guid userId, GiftListView view, int page, int pageSize, CancellationToken ct);
    Task<GiftResult> SendAsync(Guid userId, Guid requestId, SendGiftRequest request, CancellationToken ct);
    Task<GiftResult> RespondAsync(Guid userId, Guid giftId, bool accept, CancellationToken ct);
    Task ExpireAsync(CancellationToken ct);
}
