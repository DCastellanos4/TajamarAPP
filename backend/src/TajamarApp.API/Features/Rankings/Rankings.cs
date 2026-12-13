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
                GROUP BY u.IDUSUARIO, u.NOMBRE, u.APELLIDOS
                ORDER BY total DESC, u.IDUSUARIO FOR JSON PATH);
                """, ("@drivers", drivers), ("@now", now.UtcDateTime),
                ("@month", TimeZoneInfo.ConvertTimeToUtc(month, Madrid)));
            return Results.Content(await command.ExecuteScalarAsync(ct) as string ?? "[]", "application/json");
        }, ct);

    private static Task<IResult> Medals(HttpContext http, Database db, TimeProvider clock, CancellationToken ct) =>
        db.Write<IResult>(async (connection, transaction) =>
        {
            using var command = Database.Command(connection, transaction, """
                INSERT dbo.MEDALLAS_APP (UsuarioId, Codigo, OtorgadaUtc)
                SELECT @user, hit.Codigo, @now
                FROM (VALUES
                    ('SALVADOR_EXAMENES', CASE WHEN EXISTS (
                        SELECT 1 FROM dbo.ALERTAS_SOS a
                        JOIN dbo.RESERVAS_TRAYECTO r ON r.Id = a.ReservaId
                        JOIN dbo.TRAYECTOS t ON t.Id = r.TrayectoId
                        WHERE a.ConductorId = @user AND a.RescatadaUtc IS NOT NULL
                          AND r.Estado = N'Confirmada' AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL) THEN 1 ELSE 0 END),
                    ('PUNTUALIDAD_SUIZA', CASE WHEN (
                        SELECT COUNT(DISTINCT t.Id) FROM dbo.VALORACIONES_APP v
                        JOIN dbo.TRAYECTOS t ON t.Id = v.TrayectoId
                        JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                        WHERE p.IdUsuarioTajamar = @user AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL
                          AND EXISTS (SELECT 1 FROM STRING_SPLIT(v.Tags, ',')
                              WHERE TRIM(value) COLLATE Latin1_General_100_CI_AI = N'Puntual')) >= 3 THEN 1 ELSE 0 END),
                    ('COCHE_ESCOBA', CASE WHEN EXISTS (
                        SELECT 1 FROM dbo.TRAYECTOS t JOIN dbo.PERFIL_APP p ON p.Id = t.ConductorPerfilId
                        WHERE p.IdUsuarioTajamar = @user AND t.Estado = N'Finalizado' AND t.ClaveDemo IS NULL
                          AND t.PlazasTotales > 0
                          AND (SELECT COUNT(DISTINCT r.PasajeroUsuarioId) FROM dbo.RESERVAS_TRAYECTO r
                               WHERE r.TrayectoId = t.Id AND r.Estado = N'Confirmada') = t.PlazasTotales
                          AND EXISTS (SELECT 1 FROM dbo.COLA_ESPERA c WHERE c.TrayectoId = t.Id
                            AND c.Estado = N'Promocionado' AND EXISTS (SELECT 1 FROM dbo.RESERVAS_TRAYECTO r
                                WHERE r.TrayectoId = t.Id AND r.PasajeroUsuarioId = c.UsuarioTajamarId
                                  AND r.Estado = N'Confirmada'))) THEN 1 ELSE 0 END)
                ) hit(Codigo, Cumplido)
                WHERE hit.Cumplido = 1 AND NOT EXISTS (
                    SELECT 1 FROM dbo.MEDALLAS_APP m WITH (UPDLOCK, HOLDLOCK)
                    WHERE m.UsuarioId = @user AND m.Codigo = hit.Codigo);

                SELECT (SELECT Codigo AS codigo, CASE Codigo
                    WHEN 'SALVADOR_EXAMENES' THEN N'Salvador de Exámenes'
                    WHEN 'PUNTUALIDAD_SUIZA' THEN N'Puntualidad Suiza'
                    WHEN 'COCHE_ESCOBA' THEN N'El Coche Escoba' END AS nombre,
                    TODATETIMEOFFSET(OtorgadaUtc, '+00:00') AS otorgadaUtc
                FROM dbo.MEDALLAS_APP WHERE UsuarioId = @user ORDER BY OtorgadaUtc, Codigo FOR JSON PATH);
                """, ("@user", TeamJwt.UserId(http.User)), ("@now", clock.GetUtcNow().UtcDateTime));
            return Results.Content(await command.ExecuteScalarAsync(ct) as string ?? "[]", "application/json");
        }, ct);
}
