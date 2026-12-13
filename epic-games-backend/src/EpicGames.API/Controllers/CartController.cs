using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize]
[Route("api/cart")]
public class CartController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<IActionResult> Get(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _cartService.GetAsync(
            userId,
            cancellationToken
        ));
    }

    [HttpPost("base-games/{gameId:int}")]
    public async Task<IActionResult> AddBaseGame(
        int gameId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _cartService.AddBaseGameAsync(
            userId,
            gameId,
            cancellationToken
        );

        return StatusCode(result.StatusCode, new
        {
            result.Message,
            result.CartItemId
        });
    }

    [HttpPost("offers/{offerId:int}")]
    public async Task<IActionResult> AddOffer(
        int offerId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _cartService.AddOfferAsync(
            userId,
            offerId,
            cancellationToken
        );

        return StatusCode(result.StatusCode, new
        {
            result.Message,
            result.CartItemId
        });
    }

    [HttpDelete("items/{cartItemId:int}")]
    public async Task<IActionResult> RemoveItem(
        int cartItemId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _cartService.RemoveItemAsync(
            userId,
            cartItemId,
            cancellationToken
        );

        return result.Succeeded
            ? NoContent()
            : StatusCode(result.StatusCode, new { result.Message });
    }

    [HttpDelete]
    public async Task<IActionResult> Clear(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        await _cartService.ClearAsync(userId, cancellationToken);
        return NoContent();
    }

    private bool TryGetUserId(out Guid userId)
    {
        return Guid.TryParse(User.FindFirst("sub")?.Value, out userId);
    }
}
