using TajamarApp.API.Auth;
using TajamarApp.API.Infrastructure;

namespace TajamarApp.API.Features.Rankings;

public static class Rankings
{
    private static readonly TimeZoneInfo Madrid = TimeZoneInfo.FindSystemTimeZoneById("Europe/Madrid");

    public static void MapRankings(this RouteGroupBuilder api)
    {
        api.MapGet("/ranking/conductores", (Database db, TimeProvider clock, CancellationToken ct) =>
            Rank(true, db, clock, ct)).WithTags("Ranking");
        api.MapGet("/ranking/pasajeros", (Database db, TimeProvider clock, CancellationToken ct) =>
            Rank(false, db, clock, ct)).WithTags("Ranking");
        api.MapGet("/medallas/me", Medals).RequireAuthorization().WithTags("Medallas");
    }

    private static Task<IResult> Rank(bool drivers, Database db, TimeProvider clock, CancellationToken ct) =>
        db.Read<IResult>(async connection =>
        {
            var now = clock.GetUtcNow();
            var local = TimeZoneInfo.ConvertTime(now, Madrid);
            var month = new DateTime(local.Year, local.Month, 1);
            using var command = Database.Command(connection, null, """
                SELECT (SELECT TOP (10) u.IDUSUARIO AS usuarioId, CONCAT(u.NOMBRE, N' ', u.APELLIDOS) AS nombre,
                    u.IMAGEN AS imagen,
                    CASE WHEN @drivers = 1 THEN COUNT(DISTINCT r.PasajeroUsuarioId)
                         ELSE COUNT(DISTINCT t.Id) END AS total
                FROM dbo.RESERVAS_TRAYECTO r
                JOIN dbo.TRAYECTOS t ON t.Id = r.TrayectoId
                JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                JOIN dbo.USUARIOSTAJAMAR u ON u.IDUSUARIO =
                    CASE WHEN @drivers = 1 THEN p.IdUsuarioTajamar ELSE r.PasajeroUsuarioId END
                WHERE r.Estado = N'Confirmada' AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL AND t.FechaHoraSalida < @now
                  AND LTRIM(RTRIM(t.Destino)) COLLATE Latin1_General_100_CI_AI = N'Tajamar'
                  AND (@drivers = 0 OR t.FechaHoraSalida >= @month)
                GROUP BY u.IDUSUARIO, u.NOMBRE, u.APELLIDOS, u.IMAGEN
                ORDER BY total DESC, MIN(t.FechaHoraSalida), u.IDUSUARIO FOR JSON PATH, INCLUDE_NULL_VALUES);
                """, ("@drivers", drivers), ("@now", now.UtcDateTime),
                ("@month", TimeZoneInfo.ConvertTimeToUtc(month, Madrid)));
            return Results.Content(await command.ExecuteScalarAsync(ct) as string ?? "[]", "application/json");
        }, ct);

    private static Task<IResult> Medals(HttpContext http, Database db, TimeProvider clock, CancellationToken ct) =>
        db.Write<IResult>(async (connection, transaction) =>
        {
            using var command = Database.Command(connection, transaction, """
                DECLARE @medals TABLE (
                    Orden int NOT NULL,
                    Codigo varchar(30) NOT NULL,
                    Nombre nvarchar(60) NOT NULL,
                    Progreso int NOT NULL,
                    Objetivo int NOT NULL
                );

                INSERT @medals (Orden, Codigo, Nombre, Progreso, Objetivo)
                VALUES
                    (1, 'SALVADOR_EXAMENES', N'Salvador de Exámenes', CASE WHEN EXISTS (
                        SELECT 1 FROM dbo.ALERTAS_SOS a
                        JOIN dbo.RESERVAS_TRAYECTO r ON r.Id = a.ReservaId
                        JOIN dbo.TRAYECTOS t ON t.Id = r.TrayectoId
                        WHERE a.ConductorId = @user AND a.RescatadaUtc IS NOT NULL
                          AND r.Estado = N'Confirmada' AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL) THEN 1 ELSE 0 END, 1),
                    (2, 'PUNTUALIDAD_SUIZA', N'Puntualidad Suiza', (
                        SELECT COUNT(DISTINCT t.Id) FROM dbo.VALORACIONES_APP v
                        JOIN dbo.TRAYECTOS t ON t.Id = v.TrayectoId
                        JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                        WHERE p.IdUsuarioTajamar = @user AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL
                          AND EXISTS (SELECT 1 FROM STRING_SPLIT(v.Tags, ',')
                              WHERE TRIM(value) COLLATE Latin1_General_100_CI_AI = N'Puntual')), 3),
                    (3, 'COCHE_ESCOBA', N'El Coche Escoba', CASE WHEN EXISTS (
                        SELECT 1 FROM dbo.TRAYECTOS t JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                        WHERE p.IdUsuarioTajamar = @user AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL
                          AND t.PlazasTotales > 0
                          AND (SELECT COUNT(DISTINCT r.PasajeroUsuarioId) FROM dbo.RESERVAS_TRAYECTO r
                               WHERE r.TrayectoId = t.Id AND r.Estado = N'Confirmada') = t.PlazasTotales
                          AND EXISTS (SELECT 1 FROM dbo.COLA_ESPERA c WHERE c.TrayectoId = t.Id
                            AND c.Estado = N'Promocionado' AND EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO r
                                WHERE r.TrayectoId = t.Id AND r.PasajeroUsuarioId = c.UsuarioTajamarId
                                  AND r.Estado = N'Confirmada'))) THEN 1 ELSE 0 END, 1);

                INSERT dbo.MEDALLAS_APP (UsuarioId, Codigo, OtorgadaUtc)
                SELECT @user, c.Codigo, @now
                FROM @medals c
                WHERE c.Progreso >= c.Objetivo AND NOT EXISTS (
                    SELECT 1 FROM dbo.MEDALLAS_APP m WITH (UPDLOCK, HOLDLOCK)
                    WHERE m.UsuarioId = @user AND m.Codigo = c.Codigo);

                SELECT (SELECT c.Codigo AS codigo, c.Nombre AS nombre,
                    CONVERT(bit, CASE WHEN m.UsuarioId IS NOT NULL THEN 1 ELSE 0 END) AS conseguida,
                    CASE WHEN c.Progreso > c.Objetivo THEN c.Objetivo ELSE c.Progreso END AS progreso,
                    c.Objetivo AS objetivo,
                    TODATETIMEOFFSET(m.OtorgadaUtc, '+00:00') AS otorgadaUtc
                FROM @medals c
                LEFT JOIN dbo.MEDALLAS_APP m ON m.UsuarioId = @user AND m.Codigo = c.Codigo
                ORDER BY c.Orden FOR JSON PATH, INCLUDE_NULL_VALUES);
                """, ("@user", TeamJwt.UserId(http.User)), ("@now", clock.GetUtcNow().UtcDateTime));
            return Results.Content(await command.ExecuteScalarAsync(ct) as string ?? "[]", "application/json");
        }, ct);
}
