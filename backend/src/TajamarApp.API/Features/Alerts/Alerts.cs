using System.Data;
using TajamarApp.API.Auth;
using ReservationOperations = TajamarApp.API.Features.Reservations.Reservations;
using TajamarApp.API.Infrastructure;
using TajamarApp.Core.Interfaces;

namespace TajamarApp.API.Features.Alerts;

public static class Alerts
{
    public sealed record SosInput(string? Zona, DateTimeOffset? HoraLimite);
    public sealed record RescueInput(int TrayectoId);

    public static void MapAlerts(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/alertas").WithTags("Alertas SOS");
        group.MapPost("/sos", Create);
        group.MapGet("/activas", List);
        group.MapPost("/{id:int}/rescatar", Rescue);
    }

    private static async Task<IResult> Create(SosInput input, HttpContext http, Database db, TimeProvider clock,
        INotificacionService notifications, CancellationToken ct)
    {
        var zone = input.Zona?.Trim();
        var now = clock.GetUtcNow();
        if (zone is not { Length: > 0 and <= 200 } || input.HoraLimite is not { } deadline || deadline <= now)
            return ApiError.Result(400, "SOS_INVALIDA", "Indica una zona y una hora límite futura.");

        var userId = TeamJwt.UserId(http.User);
        var (result, notify) = await db.Write<(IResult, Func<Task>?)>(async (connection, transaction) =>
        {
            using var command = Database.Command(connection, transaction, """
                INSERT dbo.ALERTAS_SOS (AlumnoId, Zona, HoraLimiteUtc, CreadaUtc)
                OUTPUT INSERTED.Id
                SELECT IDUSUARIO, @zone, @deadline, @now FROM dbo.USUARIOSTAJAMAR
                WHERE IDUSUARIO = @user AND ESTADO = 1;
                """, ("@zone", zone), ("@deadline", deadline.UtcDateTime), ("@now", now.UtcDateTime),
                ("@user", userId));
            if (await command.ExecuteScalarAsync(ct) is not int id)
                return (Results.Forbid(), null);

            using var nameCmd = Database.Command(connection, transaction, """
                SELECT CONCAT(NOMBRE, N' ', APELLIDOS) FROM dbo.USUARIOSTAJAMAR WHERE IDUSUARIO = @user;
                """, ("@user", userId));
            var studentName = (await nameCmd.ExecuteScalarAsync(ct) as string)?.Trim() ?? "Un alumno";

            using var driversCmd = Database.Command(connection, transaction, """
                SELECT DISTINCT p.IdUsuarioTajamar
                FROM dbo.TRAYECTOS t
                JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                WHERE p.IdUsuarioTajamar <> @user
                  AND t.Estado = N'Activo' AND t.PlazasDisponibles > 0
                  AND t.FechaHoraSalida > @now AND t.FechaHoraSalida < @deadline
                  AND LTRIM(RTRIM(t.Origen)) COLLATE Latin1_General_100_CI_AI = @zone
                  AND LTRIM(RTRIM(t.Destino)) COLLATE Latin1_General_100_CI_AI = N'Tajamar'
                  AND NOT EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO r WHERE r.TrayectoId = t.Id
                      AND r.PasajeroUsuarioId = @user AND r.Estado = N'Confirmada')
                  AND NOT EXISTS (SELECT 1 FROM dbo.COLA_ESPERA c WHERE c.TrayectoId = t.Id
                      AND c.UsuarioTajamarId = @user AND c.Estado = N'EnEspera');
                """, ("@user", userId), ("@now", now.UtcDateTime), ("@deadline", deadline.UtcDateTime), ("@zone", zone));
            var driverIds = new List<int>();
            await using (var reader = await driversCmd.ExecuteReaderAsync(ct))
            {
                while (await reader.ReadAsync(ct))
                    driverIds.Add(reader.GetInt32(0));
            }

            Func<Task>? send = driverIds.Count > 0
                ? () => notifications.NotificarAlertaSosAsync(driverIds, id, zone, deadline, studentName)
                : null;
            return (Results.Json(new { id, zona = zone, horaLimite = deadline.ToUniversalTime() }, statusCode: 201), send);
        }, ct);

        if (notify is not null)
            await notify();
        return result;
    }

    private static Task<IResult> List(HttpContext http, Database db, TimeProvider clock, CancellationToken ct) =>
        db.Read<IResult>(async connection =>
        {
            using var command = Database.Command(connection, null, """
                SELECT (SELECT a.Id AS id, a.AlumnoId AS alumnoId, a.Zona AS zona,
                    TODATETIMEOFFSET(a.HoraLimiteUtc, '+00:00') AS horaLimite,
                    JSON_QUERY(matches.trayectos) AS trayectos
                FROM dbo.ALERTAS_SOS a
                CROSS APPLY (SELECT (SELECT t.Id AS id FROM dbo.TRAYECTOS t
                    JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                    WHERE p.IdUsuarioTajamar = @driver AND t.Estado = N'Activo' AND t.PlazasDisponibles > 0
                      AND t.FechaHoraSalida > @now AND t.FechaHoraSalida < a.HoraLimiteUtc
                      AND LTRIM(RTRIM(t.Origen)) COLLATE Latin1_General_100_CI_AI = a.Zona
                      AND LTRIM(RTRIM(t.Destino)) COLLATE Latin1_General_100_CI_AI = N'Tajamar'
                      AND NOT EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO r WHERE r.TrayectoId = t.Id
                          AND r.PasajeroUsuarioId = a.AlumnoId AND r.Estado = N'Confirmada')
                      AND NOT EXISTS (SELECT 1 FROM dbo.COLA_ESPERA c WHERE c.TrayectoId = t.Id
                          AND c.UsuarioTajamarId = a.AlumnoId AND c.Estado = N'EnEspera')
                    ORDER BY t.FechaHoraSalida, t.Id FOR JSON PATH) AS trayectos) matches
                WHERE a.AlumnoId <> @driver AND a.RescatadaUtc IS NULL AND a.HoraLimiteUtc > @now
                  AND matches.trayectos <> N'[]'
                ORDER BY a.HoraLimiteUtc, a.Id FOR JSON PATH);
                """, ("@driver", TeamJwt.UserId(http.User)), ("@now", clock.GetUtcNow().UtcDateTime));
            return Results.Content(await command.ExecuteScalarAsync(ct) as string ?? "[]", "application/json");
        }, ct);

    private static async Task<IResult> Rescue(int id, RescueInput input, HttpContext http, Database db,
        TimeProvider clock, INotificacionService notifications, CancellationToken ct)
    {
        var driver = TeamJwt.UserId(http.User);
        var (result, notify) = await db.Write<(IResult, Func<Task>?)>(async (connection, transaction) =>
        {
            using var lookup = Database.Command(connection, transaction, """
                SELECT AlumnoId, HoraLimiteUtc, RescatadaUtc, ReservaId, ConductorId,
                    (SELECT r.TrayectoId FROM dbo.RESERVAS_TRAYECTO r WHERE r.Id = a.ReservaId)
                FROM dbo.ALERTAS_SOS a WITH (UPDLOCK, HOLDLOCK) WHERE a.Id = @id;
                """, ("@id", id));
            int student;
            DateTime deadline;
            await using (var reader = await lookup.ExecuteReaderAsync(CommandBehavior.SingleRow, ct))
            {
                if (!await reader.ReadAsync(ct))
                    return (ApiError.Result(404, "SOS_NO_ENCONTRADA", "Alerta no encontrada."), null);
                if (!reader.IsDBNull(2))
                    return !reader.IsDBNull(4) && reader.GetInt32(4) == driver &&
                           !reader.IsDBNull(5) && reader.GetInt32(5) == input.TrayectoId
                        ? (Results.Ok(new { reservaId = reader.GetInt32(3), trayectoId = input.TrayectoId }), null)
                        : (Conflict(), null);
                student = reader.GetInt32(0);
                deadline = reader.GetDateTime(1);
            }

            var trip = await ReservationOperations.LockTrip(connection, transaction, input.TrayectoId, ct);
            if (trip is null)
                return (ApiError.Result(404, "TRAYECTO_NO_ENCONTRADO", "Trayecto no encontrado."), null);
            if (trip.DriverId != driver || student == driver)
                return (Results.Forbid(), null);

            var now = clock.GetUtcNow().UtcDateTime;
            if (deadline <= now || trip.Start <= now || trip.Start >= deadline || trip.Available <= 0 ||
                trip.State != "Activo")
                return (Conflict(), null);

            using var eligible = Database.Command(connection, transaction, """
                SELECT 1 FROM dbo.ALERTAS_SOS a JOIN dbo.TRAYECTOS t ON t.Id = @trip
                WHERE a.Id = @id AND LTRIM(RTRIM(t.Origen)) COLLATE Latin1_General_100_CI_AI = a.Zona
                  AND LTRIM(RTRIM(t.Destino)) COLLATE Latin1_General_100_CI_AI = N'Tajamar'
                  AND NOT EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO WHERE TrayectoId = @trip
                      AND PasajeroUsuarioId = @student AND Estado = N'Confirmada')
                  AND NOT EXISTS (SELECT 1 FROM dbo.COLA_ESPERA WHERE TrayectoId = @trip
                      AND UsuarioTajamarId = @student AND Estado = N'EnEspera');
                """, ("@id", id), ("@trip", input.TrayectoId), ("@student", student));
            if (await eligible.ExecuteScalarAsync(ct) is null)
                return (Conflict(), null);

            await ReservationOperations.ChangeAvailability(connection, transaction, input.TrayectoId, -1, ct);
            var reservaId = await ReservationOperations.InsertReservation(connection, transaction, input.TrayectoId, student, ct);
            using var close = Database.Command(connection, transaction, """
                UPDATE dbo.ALERTAS_SOS SET RescatadaUtc = @now, ReservaId = @reservation, ConductorId = @driver WHERE Id = @id;
                """, ("@now", now), ("@reservation", reservaId), ("@driver", driver), ("@id", id));
            await close.ExecuteNonQueryAsync(ct);
            return (Results.Ok(new { reservaId, trayectoId = input.TrayectoId }),
                () => notifications.NotificarPlazasActualizadasAsync(input.TrayectoId, trip.Available - 1,
                    trip.Available == 1 ? "Completo" : "Activo"));
        }, ct);

        if (notify is not null)
            await notify();
        return result;
    }

    private static IResult Conflict() =>
        ApiError.Result(409, "SOS_NO_RESCATABLE", "La alerta o el trayecto ya no admite este rescate.");
}
