using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace EpicGames.Infrastructure.Persistence;

public static class CartTransactionLock
{
    public static async Task<IDbContextTransaction> BeginAsync(
        AppDbContext context,
        int cartId,
        CancellationToken cancellationToken = default)
    {
        var transaction = await context.Database
            .BeginTransactionAsync(cancellationToken);

        await context.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock({cartId})",
            cancellationToken
        );

        return transaction;
    }
}
