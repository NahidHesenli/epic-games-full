using System.Diagnostics;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EpicGames.API.ExceptionHandlers;

public sealed class GlobalExceptionHandler
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (httpContext.Response.HasStarted)
        {
            return false;
        }

        var statusCode = exception switch
        {
            DbUpdateConcurrencyException =>
                StatusCodes.Status409Conflict,

            BadHttpRequestException badRequest =>
                badRequest.StatusCode,

            _ =>
                StatusCodes.Status500InternalServerError
        };

        var title = statusCode switch
        {
            400 => "Bad Request",
            409 => "Conflict",
            413 => "Payload Too Large",
            415 => "Unsupported Media Type",
            500 => "Internal Server Error",
            _ => "Request Failed"
        };

        var detail = statusCode switch
        {
            400 =>
                "The request could not be processed.",

            409 =>
                "The resource was modified by another request. Please try again.",

            413 =>
                "The request exceeds the allowed size.",

            415 =>
                "The request media type is not supported.",

            _ =>
                "An unexpected error occurred. Please try again later."
        };

        var traceId =
            Activity.Current?.Id ??
            httpContext.TraceIdentifier;

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,

            Title = title,

            Detail = detail,

            Instance = httpContext.Request.Path.Value
        };

        problemDetails.Extensions["traceId"] = traceId;

        httpContext.Response.StatusCode = statusCode;

        httpContext.Response.Headers["Cache-Control"] =
            "no-store";

        await httpContext.Response.WriteAsJsonAsync(
            problemDetails,
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken
        );

        return true;
    }
}