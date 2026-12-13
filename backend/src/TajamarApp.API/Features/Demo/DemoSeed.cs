using TajamarApp.API.Infrastructure;

namespace TajamarApp.API.Features.Demo;

public static class DemoSeed
{
    private static readonly string[] Origins = ["Móstoles", "Vallecas", "Getafe", "Alcorcón", "Alcalá de Henares", "Leganés"];

    public static Task<IResult> Run(Database db, TimeProvider clock, CancellationToken ct) =>
        db.Write<IResult>(async (connection, transaction) =>
        {
            using var seedLock = Database.Command(connection, transaction, """
                DECLARE @result int;
                EXEC @result = sys.sp_getapplock @Resource = N'TajamarApp.BE-M07.Seed',
                    @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 10000;
                SELECT @result;
                """);
            if ((int)(await seedLock.ExecuteScalarAsync(ct))! < 0)
                return ApiError.Result(503, "DEMO_OCUPADA", "El seeder está ocupado. Vuelve a intentarlo.");

            using var count = Database.Command(connection, transaction,
                "SELECT COUNT(*) FROM dbo.TRAYECTOS WHERE ClaveDemo LIKE 'BE-M07-%';");
            if ((int)(await count.ExecuteScalarAsync(ct))! == 12)
                return Results.Ok(new { insertados = 0 });

            using var driversQuery = Database.Command(connection, transaction, """
                SELECT p.Id, p.IdUsuarioTajamar FROM dbo.PERFIL_APP p
                JOIN dbo.USUARIOSTAJAMAR u ON u.IDUSUARIO = p.IdUsuarioTajamar
                WHERE p.EsConductor = 1 AND p.PlazasCoche >= 3 AND u.ESTADO = 1 ORDER BY p.Id;
                """);
            var drivers = new List<(int ProfileId, int UserId)>();
            await using (var reader = await driversQuery.ExecuteReaderAsync(ct))
            {
                while (await reader.ReadAsync(ct))
                    drivers.Add((reader.GetInt32(0), reader.GetInt32(1)));
            }

            using var usersQuery = Database.Command(connection, transaction, """
                SELECT TOP (5) IDUSUARIO FROM dbo.USUARIOSTAJAMAR WHERE ESTADO = 1 ORDER BY IDUSUARIO;
                """);
            var users = new List<int>();
            await using (var reader = await usersQuery.ExecuteReaderAsync(ct))
            {
                while (await reader.ReadAsync(ct))
                    users.Add(reader.GetInt32(0));
            }

            if (drivers.Count == 0 || users.Count < 5)
                return ApiError.Result(409, "DEMO_SIN_USUARIOS",
                    "Se necesitan cinco usuarios activos y un perfil conductor con al menos tres plazas.");

            var madrid = TimeZoneInfo.FindSystemTimeZoneById("Europe/Madrid");
            var now = clock.GetUtcNow();
            var day = TimeZoneInfo.ConvertTime(now, madrid).Date;
            var inserted = 0;
            for (var index = 0; index < 12; index++)
            {
                if (index % 2 == 0)
                {
                    do { day = day.AddDays(1); }
                    while (day.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday);
                }

                var morning = index % 2 == 0;
                var departure = TimeZoneInfo.ConvertTimeToUtc(day.AddHours(morning ? 8 : 15), madrid);
                var driver = drivers[index % drivers.Count];
                var passengers = users.Where(user => user != driver.UserId).Take(4).ToArray();
                var available = ((index / 2 + index % 2) % 3) switch { 0 => 0, 1 => 1, _ => 3 };

                using var trip = Database.Command(connection, transaction, """
                    INSERT dbo.TRAYECTOS (ConductorPerfilId, Origen, Destino, FechaHoraSalida,
                        PlazasTotales, PlazasDisponibles, TipoTrayecto, Modalidad, Turno, Estado, FechaCreacion, ClaveDemo)
                    OUTPUT INSERTED.Id
                    SELECT @driver, @origin, N'Tajamar', @departure, 3, @available, N'Puntual', N'SoloIda',
                        @shift, @state, @now, @key
                    WHERE NOT EXISTS (SELECT 1 FROM dbo.TRAYECTOS WHERE ClaveDemo = @key);
                    """, ("@driver", driver.ProfileId), ("@origin", Origins[index / 2]),
                    ("@departure", departure), ("@available", available), ("@shift", morning ? "Manana" : "Tarde"),
                    ("@state", available == 0 ? "Completo" : "Activo"), ("@now", now.UtcDateTime),
                    ("@key", $"BE-M07-{index + 1:D2}"));
                if (await trip.ExecuteScalarAsync(ct) is not int tripId)
                    continue;

                for (var passenger = 0; passenger < 3 - available; passenger++)
                    await Reservations.Reservations.InsertReservation(connection, transaction, tripId, passengers[passenger], ct);

                if (available == 0)
                {
                    using var queue = Database.Command(connection, transaction, """
                        INSERT dbo.COLA_ESPERA (TrayectoId, UsuarioTajamarId, Posicion, FechaRegistro, Estado)
                        VALUES (@trip, @user, 1, @now, N'EnEspera');
                        """, ("@trip", tripId), ("@user", passengers[3]), ("@now", now.UtcDateTime));
                    await queue.ExecuteNonQueryAsync(ct);
                }

                inserted++;
            }
            return Results.Ok(new { insertados = inserted });
        }, ct);
}
