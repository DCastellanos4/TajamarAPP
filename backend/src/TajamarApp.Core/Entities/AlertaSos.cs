namespace TajamarApp.Core.Entities;

public class AlertaSos
{
    public int Id { get; set; }
    public int AlumnoId { get; set; }
    public string Zona { get; set; } = null!;
    public DateTime HoraLimiteUtc { get; set; }
    public DateTime CreadaUtc { get; set; }
    public int? ReservaId { get; set; }
    public DateTime? RescatadaUtc { get; set; }
    public int? ConductorId { get; set; }
}
