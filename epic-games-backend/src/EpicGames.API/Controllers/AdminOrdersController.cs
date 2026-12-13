using EpicGames.Application.DTOs.Orders;
using EpicGames.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EpicGames.API.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/orders")]
public class AdminOrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public AdminOrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] OrderQuery query,
        CancellationToken cancellationToken)
    {
        return Ok(await _orderService.GetAdminOrdersAsync(
            query,
            cancellationToken
        ));
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var order = await _orderService.GetAdminOrderAsync(
            id,
            cancellationToken
        );

        return order is null ? NotFound() : Ok(order);
    }
}
