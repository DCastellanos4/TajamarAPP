using TajamarApp.API.Infrastructure;

namespace TajamarApp.API.Services;

public sealed class TrayectoLifeCycleBackgroundService(
    Database database, TimeProvider clock, IConfiguration configuration,
    ILogger<TrayectoLifeCycleBackgroundService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var minutes = configuration.GetValue("TrayectoLifeCycle:IntervaloMinutos", 5);
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(minutes > 0 ? minutes : 5), clock);
        try
        {
            do
            {
                try
                {
                    await database.Write(async (connection, transaction) =>
                    {
                        var now = clock.GetUtcNow().UtcDateTime;
                        using var command = Database.Command(connection, transaction, """
                            UPDATE dbo.TRAYECTOS SET Estado = N'Finalizado'
                            WHERE Estado IN (N'Activo', N'Completo') AND FechaHoraSalida < @tripCutoff;
                            UPDATE dbo.EVENTOS_APP SET Activo = 0 WHERE Activo = 1 AND FechaHora < @now;
                            """, ("@tripCutoff", now.AddDays(-1)), ("@now", now));
                        return await command.ExecuteNonQueryAsync(stoppingToken);
                    }, stoppingToken);
                }
                catch (Microsoft.Data.SqlClient.SqlException ex) when (!stoppingToken.IsCancellationRequested)
                {
                    logger.LogWarning(ex, "No se pudo actualizar el ciclo de vida de trayectos y eventos.");
                }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
    }
}
