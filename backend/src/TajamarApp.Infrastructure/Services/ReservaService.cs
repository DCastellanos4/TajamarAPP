using Microsoft.EntityFrameworkCore;
using TajamarApp.Core.DTOs.Reservas;
using TajamarApp.Core.Entities;
using TajamarApp.Core.Interfaces;
using TajamarApp.Infrastructure.Data;

namespace TajamarApp.Infrastructure.Services;

public class ReservaService : IReservaService
{
    private readonly TajamarAppContext _context;

    public ReservaService(TajamarAppContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<MiReservaDto>> GetMisReservasAsync(int idUsuario)
    {
        // 1. Obtener reservas del usuario (Confirmadas y Canceladas)
        var reservas = await _context.ReservasTrayecto
            .AsNoTracking()
            .Include(r => r.Trayecto)
                .ThenInclude(t => t.Conductor)
                    .ThenInclude(c => c.UsuarioTajamar)
            .Include(r => r.Trayecto)
                .ThenInclude(t => t.Evento)
            .Where(r => r.PasajeroUsuarioId == idUsuario)
            .ToListAsync();

        // 2. Obtener inscripciones activas en lista de espera
        var colas = await _context.ColasEspera
            .AsNoTracking()
            .Include(c => c.Trayecto)
                .ThenInclude(t => t.Conductor)
                    .ThenInclude(cond => cond.UsuarioTajamar)
            .Include(c => c.Trayecto)
                .ThenInclude(t => t.Evento)
            .Where(c => c.UsuarioTajamarId == idUsuario && c.Estado == "EnEspera")
            .ToListAsync();

        var reservaIds = reservas.Select(r => r.Id).ToList();
        var reservasSosIds = reservaIds.Count == 0
            ? new HashSet<int>()
            : (await _context.AlertasSos
                .AsNoTracking()
                .Where(a => a.ReservaId != null && reservaIds.Contains(a.ReservaId.Value))
                .Select(a => a.ReservaId!.Value)
                .ToListAsync())
                .ToHashSet();

        var resultado = new List<MiReservaDto>();

        // Mapear reservas
        foreach (var r in reservas)
        {
            var t = r.Trayecto;
            var cond = t?.Conductor;
            var u = cond?.UsuarioTajamar;

            resultado.Add(new MiReservaDto
            {
                Id = r.Id,
                TipoEntrada = "Reserva",
                IdReserva = r.Id,
                IdCola = null,
                Estado = r.Estado,
                PosicionCola = null,
                FechaRegistro = r.FechaReserva,

                TrayectoId = r.TrayectoId,
                Origen = t?.Origen ?? string.Empty,
                Destino = t?.Destino ?? string.Empty,
                FechaHoraSalida = t?.FechaHoraSalida ?? DateTime.MinValue,
                TipoTrayecto = t?.TipoTrayecto ?? "Puntual",
                Modalidad = t?.Modalidad ?? "SoloIda",
                Turno = t?.Turno,
                DiasSemana = t?.DiasSemana,
                PlazasTotales = t?.PlazasTotales ?? 0,
                PlazasDisponibles = t?.PlazasDisponibles ?? 0,
                EstadoTrayecto = t?.Estado ?? "Activo",
                EventoId = t?.EventoId,
                EventoTitulo = t?.Evento?.Titulo,

                ConductorIdUsuario = u?.IdUsuario ?? 0,
                ConductorNombre = $"{u?.Nombre} {u?.Apellidos}".Trim(),
                ConductorFoto = u?.Imagen,
                ConductorTelefono = cond?.Telefono,
                Coche = $"{cond?.MarcaCoche} {cond?.ModeloCoche}".Trim(),
                ColorCoche = cond?.ColorCoche,
                Matricula = cond?.Matricula,
                EsRescateSOS = reservasSosIds.Contains(r.Id)
            });
        }

        // Mapear entradas en lista de espera
        foreach (var c in colas)
        {
            var t = c.Trayecto;
            var cond = t?.Conductor;
            var u = cond?.UsuarioTajamar;

            resultado.Add(new MiReservaDto
            {
                Id = c.Id,
                TipoEntrada = "ColaEspera",
                IdReserva = null,
                IdCola = c.Id,
                Estado = c.Estado,
                PosicionCola = c.Posicion,
                FechaRegistro = c.FechaRegistro,

                TrayectoId = c.TrayectoId,
                Origen = t?.Origen ?? string.Empty,
                Destino = t?.Destino ?? string.Empty,
                FechaHoraSalida = t?.FechaHoraSalida ?? DateTime.MinValue,
                TipoTrayecto = t?.TipoTrayecto ?? "Puntual",
                Modalidad = t?.Modalidad ?? "SoloIda",
                Turno = t?.Turno,
                DiasSemana = t?.DiasSemana,
                PlazasTotales = t?.PlazasTotales ?? 0,
                PlazasDisponibles = t?.PlazasDisponibles ?? 0,
                EstadoTrayecto = t?.Estado ?? "Completo",
                EventoId = t?.EventoId,
                EventoTitulo = t?.Evento?.Titulo,

                ConductorIdUsuario = u?.IdUsuario ?? 0,
                ConductorNombre = $"{u?.Nombre} {u?.Apellidos}".Trim(),
                ConductorFoto = u?.Imagen,
                ConductorTelefono = cond?.Telefono,
                Coche = $"{cond?.MarcaCoche} {cond?.ModeloCoche}".Trim(),
                ColorCoche = cond?.ColorCoche,
                Matricula = cond?.Matricula,
                EsRescateSOS = false
            });
        }

        // Ordenar cronológicamente por fecha de salida del viaje
        return resultado.OrderBy(x => x.FechaHoraSalida).ToList();
    }

    public async Task<bool> CancelarColaAsync(int idUsuario, int idCola)
    {
        var entradaCola = await _context.ColasEspera
            .FirstOrDefaultAsync(c => c.Id == idCola && c.UsuarioTajamarId == idUsuario && c.Estado == "EnEspera");

        if (entradaCola == null)
        {
            return false;
        }

        entradaCola.Estado = "Cancelado";
        var posicionCancelada = entradaCola.Posicion;
        var trayectoId = entradaCola.TrayectoId;

        // Reajustar posiciones de quienes estaban detrás en la cola FIFO
        var siguientes = await _context.ColasEspera
            .Where(c => c.TrayectoId == trayectoId && c.Estado == "EnEspera" && c.Posicion > posicionCancelada)
            .ToListAsync();

        foreach (var entrada in siguientes)
        {
            entrada.Posicion -= 1;
        }

        await _context.SaveChangesAsync();
        return true;
    }
}
