using System.Data;
using Microsoft.Data.SqlClient;
using TajamarApp.API.Auth;
using TajamarApp.API.Domain;
using TajamarApp.API.Infrastructure;
using TajamarApp.Core.Interfaces;

namespace TajamarApp.API.Features.Reservations;

public static class Reservations
{
    internal sealed record Trip(int DriverId, int Available, string State, DateTime Start, string Origen, string Destino);

    public static void MapReservations(this RouteGroupBuilder api)
    {
        var group = api.WithTags("Reservas");
        group.MapPost("/trayectos/{id:int}/reservar", (int id, HttpContext http, Database db, TimeProvider clock,
            INotificacionService notificaciones, CancellationToken ct) => Join(id, TeamJwt.UserId(http.User), false, db, clock, notificaciones, ct));
        group.MapPost("/trayectos/{id:int}/cola", (int id, HttpContext http, Database db, TimeProvider clock,
            INotificacionService notificaciones, CancellationToken ct) => Join(id, TeamJwt.UserId(http.User), true, db, clock, notificaciones, ct));
        group.MapDelete("/reservas/{id:int}", (int id, HttpContext http, Database db, TimeProvider clock,
            INotificacionService notificaciones, CancellationToken ct) => Cancel(id, TeamJwt.UserId(http.User), db, clock, notificaciones, ct));
    }

    private static async Task<IResult> Join(int id, int userId, bool wait, Database db, TimeProvider clock,
        INotificacionService notificaciones, CancellationToken ct)
    {
        var (result, afterCommit) = await db.Write<(IResult Result, Func<Task>? AfterCommit)>(async (connection, transaction) =>
        {
            var trip = await LockTrip(connection, transaction, id, ct);
            if (trip is null)
                return (ApiError.Result(404, "TRAYECTO_NO_ENCONTRADO", "Trayecto no encontrado."), null);
            if (trip.DriverId == userId)
                return (ApiError.Result(409, "TRAYECTO_PROPIO", "El conductor no puede ocupar una plaza de su trayecto."), null);
            if (trip.State is not ("Activo" or "Completo") || trip.Start <= clock.GetUtcNow().UtcDateTime)
                return (ApiError.Result(409, "TRAYECTO_CERRADO", "El trayecto ya no admite reservas."), null);

            using var existing = Database.Command(connection, transaction, """
                SELECT CASE WHEN EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO
                    WHERE TrayectoId = @trip AND PasajeroUsuarioId = @user AND Estado = N'Confirmada') THEN 1
                    WHEN EXISTS (SELECT 1 FROM dbo.COLA_ESPERA
                    WHERE TrayectoId = @trip AND UsuarioTajamarId = @user AND Estado = N'EnEspera') THEN 2 ELSE 0 END;
                """, ("@trip", id), ("@user", userId));
            var participation = (int)(await existing.ExecuteScalarAsync(ct))!;
            if (participation == 1)
                return (ApiError.Result(409, "RESERVA_DUPLICADA", "Ya tienes una plaza en este trayecto."), null);
            if (participation == 2)
                return (ApiError.Result(409, "YA_EN_COLA", "Ya estás en la cola de este trayecto."), null);

            if (wait)
            {
                if (trip.Available > 0)
                    return (ApiError.Result(409, "PLAZAS_DISPONIBLES", "Hay plazas disponibles. Reserva directamente."), null);

                using var enqueue = Database.Command(connection, transaction, """
                    INSERT dbo.COLA_ESPERA (TrayectoId, UsuarioTajamarId, Posicion, FechaRegistro, Estado)
                    OUTPUT INSERTED.Posicion
                    SELECT @trip, @user, COALESCE(MAX(Posicion), 0) + 1, SYSUTCDATETIME(), N'EnEspera'
                    FROM dbo.COLA_ESPERA WHERE TrayectoId = @trip AND Estado = N'EnEspera';
                    """, ("@trip", id), ("@user", userId));
                var position = (int)(await enqueue.ExecuteScalarAsync(ct))!;
                return (Results.Json(new { trayectoId = id, posicion = position, estado = "EnEspera" }, statusCode: 201), null);
            }

            if (trip.Available == 0)
                return (Results.Problem(statusCode: 409, title: "No quedan plazas. Usa la cola de espera.",
                    extensions: new Dictionary<string, object?>
                    {
                        ["code"] = "PLAZAS_AGOTADAS", ["listaEsperaDisponible"] = true
                    }), null);

            await ChangeAvailability(connection, transaction, id, -1, ct);
            var reservationId = await InsertReservation(connection, transaction, id, userId, ct);

            using var nameCmd = Database.Command(connection, transaction, """
                SELECT CONCAT(NOMBRE, N' ', APELLIDOS) FROM dbo.USUARIOSTAJAMAR WHERE IDUSUARIO = @user;
                """, ("@user", userId));
            var passengerName = (string)(await nameCmd.ExecuteScalarAsync(ct) ?? "Un alumno");

            var newAvailable = trip.Available - 1;
            var newState = newAvailable == 0 ? "Completo" : "Activo";

            Func<Task> notify = () => Task.WhenAll(
                notificaciones.NotificarNuevaReservaAsync(trip.DriverId, id, passengerName, trip.Origen, trip.Destino),
                notificaciones.NotificarPlazasActualizadasAsync(id, newAvailable, newState)
            );

            return (Results.Json(new { id = reservationId, trayectoId = id, estado = "Confirmada" }, statusCode: 201), notify);
        }, ct);

        if (afterCommit is not null)
            await afterCommit();

        return result;
    }

    private static async Task<IResult> Cancel(int id, int userId, Database db, TimeProvider clock,
        INotificacionService notificaciones, CancellationToken ct)
    {
        var (result, afterCommit) = await db.Write<(IResult Result, Func<Task>? AfterCommit)>(async (connection, transaction) =>
        {
            using var lookup = Database.Command(connection, transaction, """
                SELECT TrayectoId FROM dbo.RESERVAS_TRAYECTO WHERE Id = @id AND PasajeroUsuarioId = @user;
                """, ("@id", id), ("@user", userId));
            if (await lookup.ExecuteScalarAsync(ct) is not int tripId)
                return (ApiError.Result(404, "RESERVA_NO_ENCONTRADA", "Reserva no encontrada."), null);

            var trip = await LockTrip(connection, transaction, tripId, ct)
                ?? throw new InvalidOperationException("La reserva no tiene trayecto.");
            using var cancel = Database.Command(connection, transaction, """
                UPDATE dbo.RESERVAS_TRAYECTO SET Estado = N'Cancelada'
                WHERE Id = @id AND Estado = N'Confirmada';
                """, ("@id", id));

            if (await cancel.ExecuteNonQueryAsync(ct) == 0)
                return (Results.NoContent(), null);

            var candidate = (trip.State is "Activo" or "Completo") && trip.Start > clock.GetUtcNow().UtcDateTime
                ? await FirstWaiting(connection, transaction, tripId, ct)
                : null;
            if (candidate is null)
            {
                await ChangeAvailability(connection, transaction, tripId, 1, ct);
                var newAvailable = trip.Available + 1;
                var newState = trip.State is "Activo" or "Completo" ? "Activo" : trip.State;
                Func<Task> notifySeats = () => notificaciones.NotificarPlazasActualizadasAsync(tripId, newAvailable, newState);
                return (Results.NoContent(), notifySeats);
            }

            await InsertReservation(connection, transaction, tripId, candidate.Value.UsuarioId, ct);
            using var promote = Database.Command(connection, transaction, """
                UPDATE dbo.COLA_ESPERA SET Estado = N'Promocionado' WHERE Id = @id;
                UPDATE dbo.COLA_ESPERA SET Posicion = Posicion - 1
                    WHERE TrayectoId = @trip AND Estado = N'EnEspera' AND Posicion > @position;
                """, ("@id", candidate.Value.Id), ("@trip", tripId), ("@position", candidate.Value.Posicion));
            await promote.ExecuteNonQueryAsync(ct);

            var promotedUserId = candidate.Value.UsuarioId;
            Func<Task> notifyPromotion = () => notificaciones.NotificarPromocionColaAsync(promotedUserId, tripId, trip.Origen, trip.Destino);

            return (Results.NoContent(), notifyPromotion);
        }, ct);

        if (afterCommit is not null)
            await afterCommit();

        return result;
    }

    internal static async Task<Trip?> LockTrip(SqlConnection connection, SqlTransaction transaction, int id,
        CancellationToken ct)
    {
        using var command = Database.Command(connection, transaction, """
            SELECT p.IdUsuarioTajamar, t.PlazasDisponibles, t.Estado, t.FechaHoraSalida, t.Origen, t.Destino
            FROM dbo.TRAYECTOS t WITH (UPDLOCK, HOLDLOCK)
            JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId WHERE t.Id = @trip;
            """, ("@trip", id));
        await using var reader = await command.ExecuteReaderAsync(CommandBehavior.SingleRow, ct);
        return await reader.ReadAsync(ct)
            ? new Trip(reader.GetInt32(0), reader.GetInt32(1), reader.GetString(2),
                reader.GetDateTime(3), reader.GetString(4), reader.GetString(5))
            : null;
    }

    internal static async Task ChangeAvailability(SqlConnection connection, SqlTransaction transaction,
        int tripId, int delta, CancellationToken ct)
    {
        using var command = Database.Command(connection, transaction, """
            UPDATE dbo.TRAYECTOS SET PlazasDisponibles = PlazasDisponibles + @delta,
                Estado = CASE WHEN Estado IN (N'Activo', N'Completo') THEN
                    CASE WHEN PlazasDisponibles + @delta = 0 THEN N'Completo' ELSE N'Activo' END
                    ELSE Estado END
            WHERE Id = @trip;
            """, ("@delta", delta), ("@trip", tripId));
        await command.ExecuteNonQueryAsync(ct);
    }

    internal static async Task<int> InsertReservation(SqlConnection connection, SqlTransaction transaction,
        int tripId, int userId, CancellationToken ct)
    {
        using var command = Database.Command(connection, transaction, """
            INSERT dbo.RESERVAS_TRAYECTO (TrayectoId, PasajeroUsuarioId, FechaReserva, Estado)
            OUTPUT INSERTED.Id VALUES (@trip, @user, SYSUTCDATETIME(), N'Confirmada');
            """, ("@trip", tripId), ("@user", userId));
        return (int)(await command.ExecuteScalarAsync(ct))!;
    }

    private static async Task<EntradaCola?> FirstWaiting(SqlConnection connection, SqlTransaction transaction,
        int tripId, CancellationToken ct)
    {
        using var command = Database.Command(connection, transaction, """
            SELECT Id, UsuarioTajamarId, Posicion FROM dbo.COLA_ESPERA
            WHERE TrayectoId = @trip AND Estado = N'EnEspera';
            """, ("@trip", tripId));
        await using var reader = await command.ExecuteReaderAsync(ct);
        var entries = new List<EntradaCola>();
        while (await reader.ReadAsync(ct))
            entries.Add(new EntradaCola(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2)));
        return ColaFifo.Primera(entries);
    }
}
