# Correcciones Core de Backend (`david-arreglos`)

Resumen de los ajustes críticos aplicados sobre `origin/backend` antes del merge a `backend` / `main`.

## Cambios Implementados

1. **Autenticación y Roles (`AuthService.cs`, `TeamJwt.cs`, `Program.cs`, `Events.cs`)**
   - `AuthService.LoginAsync`: exige `usuario.Estado == true` y valida contraseñas mediante `Base64(SHA256(Encoding.Unicode.GetBytes(password)))` con comparación en tiempo constante (`CryptographicOperations.FixedTimeEquals`), eliminando el fallback en texto plano.
   - `TeamJwt`: añadidos `HasRole`, `IsAdmin` y `CanManageEvents` (*case-insensitive*) y aplicados en la política `GestionEventos` de `Program.cs` y en `Events.cs` para soportar roles en mayúsculas (`ADMINISTRADOR`, `GESTOREVENTOS`, etc.).

2. **Migración EF Core para `VALORACIONES_APP`**
   - Añadida la migración `20261204091000_AddValoracionesApp` (`AddValoracionesApp.cs` + `AddValoracionesApp.Designer.cs`) y actualizado `TajamarAppContextModelSnapshot.cs` para sincronizar `VALORACIONES_APP` con el `DbContext`.

3. **Transacciones + SignalR (`Reservations.cs`, `INotificacionClient.cs`, `INotificacionService.cs`, `NotificacionService.cs`)**
   - `Reservations.Join` y `Reservations.Cancel`: las notificaciones SignalR ahora se ejecutan **después** de `CommitAsync()` de la transacción SQL.
   - Añadido `NotificarPlazasActualizadasAsync` / `PlazasActualizadas` al grupo `trayecto_{trayectoId}` al reservar o liberar plaza sin promoción FIFO.

4. **Cascada de Cancelación y Limpieza (`TrayectoService.cs`, `IReservaService.cs`, `ReservaService.cs`)**
   - `TrayectoService.CancelarTrayectoAsync`: cancela en cascada las reservas `Confirmada` (`"Cancelada"`) y entradas en cola `EnEspera` (`"Cancelado"`), notificando por SignalR a todos los afectados.
   - Eliminado el método muerto `CancelarReservaAsync` en `IReservaService` y `ReservaService`.

5. **Buscador y Cola FIFO (`TrayectoService.cs`)**
   - `TrayectoService.BuscarTrayectosAsync`: filtra trayectos futuros (`FechaHoraSalida > DateTime.UtcNow`) e incluye trayectos en estado `"Completo"` cuando `SoloConPlazas != true` para permitir unirse a la cola de espera FIFO.
