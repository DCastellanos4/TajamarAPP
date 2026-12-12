using System.Globalization;
using System.Security.Claims;

namespace TajamarApp.API.Auth;

public static class TeamJwt
{
    public static int UserId(ClaimsPrincipal user) =>
        TryUserId(user) ?? throw new InvalidOperationException("Identificador de usuario no encontrado en el token.");

    public static int? TryUserId(ClaimsPrincipal user)
    {
        var idStr = user.FindFirstValue("idUsuarioTajamar")
            ?? user.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? user.FindFirstValue("sub");

        return int.TryParse(idStr, NumberStyles.None, CultureInfo.InvariantCulture, out var id) ? id : null;
    }

    public static bool HasRole(ClaimsPrincipal user, params string[] allowedRoles) =>
        user.FindAll(ClaimTypes.Role)
            .Select(c => c.Value)
            .Any(role => allowedRoles.Any(allowed => string.Equals(role, allowed, StringComparison.OrdinalIgnoreCase)));

    public static bool IsAdmin(ClaimsPrincipal user) =>
        HasRole(user, "Administrador");

    public static bool CanManageEvents(ClaimsPrincipal user) =>
        HasRole(user, "GestorEventos", "Administrador");
}
