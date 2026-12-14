# 🎟️ FE-H05: Reservas, Cola de Espera FIFO y Mi Actividad

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(integración en tiempo real con SignalR documentada en [FE-H06](FE-H06_SIGNALR_TOASTS.md); valoraciones/reseñas pendientes)*
- **Objetivo:** Permitir a cualquier usuario autenticado reservar plaza en un trayecto (con modal de confirmación previo), entrar en la lista de espera FIFO cuando no quedan plazas (previa explicación mediante modal informativo), cancelar su reserva o salir de la cola, y centralizar en `/mi-actividad` la gestión en vivo de sus reservas/colas y los pasajeros de sus viajes publicados.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/reserva.ts` | Tipos y estilos `ESTADO_RESERVA_ESTILOS` e interfaces DTO (`ReservaCreadaDto`, `ColaCreadaDto`, `MiReservaDto`, `PasajeroResumenDto`, `AlumnoEnColaDto`, `PasajerosTrayectoDto`). |
| `frontend/src/app/services/service.reservas.ts` | Cliente HTTP para `reservarPlaza`, `unirseACola`, `getMisReservas`, `cancelarReserva` y `salirDeCola` (todos autenticados con JWT). |
| `frontend/src/app/services/service.trayectos.ts` | Incluye `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | `extractApiErrorCode`, `getReservaEstadoBadge`, `getTurnoLabel`, `buildWhatsAppUrl` y `extractApiErrorMessage` con `404` parametrizable. |
| `frontend/src/app/components/confirm-modal-component/confirm-modal-component.ts` / `.html` | Modal dark mode reutilizable con variantes `'danger'`, `'warning'` e `'info'` (lista numerada `infoItems`), bloqueo por `isLoading` y cierre con backdrop / `Escape`. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` | Cruza `GET /api/reservas/mis-reservas` con `trayectoId`, gestiona modales `RESERVAR_PLAZA`, `UNIRSE_COLA`, `CANCELAR_RESERVA` y `SALIR_COLA` (con `[infoItems]` enlazado), errores `409` y refrescos por SignalR. |
| `frontend/src/app/components/mi-actividad-component/mi-actividad-component.ts` / `.html` / `.spec.ts` | Panel `/mi-actividad` con pestañas (`?tab=reservas\|viajes`), filtros *Activas/Activos* e *Histórico*, desplegable de pasajeros/cola con contacto rápido y sincronización automática con `ServiceSignalR`. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.spec.ts` | Tests con `ConfirmModalComponent`, mock de `ServiceReservas` y `ToastService` propio. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/reserva.ts`)
- **`TipoEntradaReserva`:** `'Reserva' | 'ColaEspera' | string`.
- **`ESTADO_RESERVA_ESTILOS`:** estilos semánticos para `'Confirmada'` (`emerald`), `'EnEspera'` (`amber`, etiqueta `'En lista de espera'`) y `'Cancelada'` (`rose`). *(Nota: en backend `TrayectoService.CancelarTrayectoAsync` marca las reservas confirmadas como `'Cancelada'` y las entradas de cola como `'Cancelado'`; si se quiere evitar que la cola cancelada caiga en el fallback neutro del badge, conviene añadir también `'Cancelado'` a `ESTADO_RESERVA_ESTILOS`).*
- **DTOs de acción:** `ReservaCreadaDto` (`{ id, trayectoId, estado }`) y `ColaCreadaDto` (`{ trayectoId, posicion, estado }`).
- **DTO de listado personal:** `MiReservaDto` (combina reserva o entrada de cola con datos del trayecto, evento, conductor, vehículo y `conductorTelefono`).
- **DTOs del panel del conductor:** `PasajerosTrayectoDto` (`plazasTotales`, `plazasDisponibles`, `plazasOcupadas`, `estado`, `pasajerosConfirmados: PasajeroResumenDto[]`, `alumnosEnCola: AlumnoEnColaDto[]`).

### 2. Modal reutilizable (`ConfirmModalComponent`)
Declarado en `AppModule` (`selector: 'app-confirm-modal-component'`, `standalone: false`), centraliza todas las confirmaciones destructivas e informativas:
- **Inputs:** `open`, `title`, `description`, `highlightTitle`, `highlightSubtitle`, `confirmText`, `loadingText`, `cancelText`, `variant: 'danger' | 'warning' | 'info'`, `infoItems: string[]`, `isLoading`.
- **Outputs:** `confirmed`, `cancelled`.
- **Variantes visuales:**
  - `'danger'` (`rose`): eliminar/cancelar un trayecto publicado.
  - `'warning'` (`amber`): cancelar una reserva confirmada o salir de la lista de espera.
  - `'info'` (`indigo`): modal informativo previo a reservar plaza (`RESERVAR_PLAZA`, mostrando coste estimado por plaza cuando existe) o a unirse a la cola FIFO (`UNIRSE_COLA`, 3 pasos numerados). En `trayecto-detalle-component.html` está enlazado `[infoItems]="modalConfig().infoItems"`.

### 3. Flujo de reserva y cola en `TrayectoDetalleComponent`
`TrayectoDetalleDto` no indica si el usuario actual ya tiene plaza o está en cola. Por ello, cuando `logged()` es `true`, `cargarEstadoReservaUsuario(trayectoId)` llama a `GET /api/reservas/mis-reservas` y selecciona la entrada activa coincidente por `trayectoId` (priorizando `'Confirmada'` frente a `'EnEspera'`).

```mermaid
flowchart TD
  A["Vista /trayectos/:id"] --> B{"¿esPropietario()?"}
  B -- "Sí" --> C["Oculta Reservar / Cola · Muestra Editar, Eliminar y Ver pasajeros"]
  B -- "No" --> D{"¿logged()?"}
  D -- "No" --> E["Botón Inicia sesión → /login?returnUrl=/trayectos/:id"]
  D -- "Sí" --> F{"¿Estado en miReservaActiva()?"}
  F -- "Confirmada" --> G["Badge Plaza confirmada + Cancelar mi reserva (modal warning)"]
  F -- "EnEspera" --> H["Badge En lista de espera #N + Salir de la cola (modal warning)"]
  F -- "Ninguna" --> I{"¿trayectoDisponibleParaReservas()?"}
  I -- "No (Finalizado/Cancelado)" --> J["Texto: Este trayecto ya no admite reservas"]
  I -- "Sí" --> K{"¿plazasDisponibles > 0 && estado == Activo?"}
  K -- "Sí" --> L["Reservar plaza → abrirModal('RESERVAR_PLAZA') (modal info) → POST /reservar"]
  K -- "No" --> M["Unirme a la lista de espera → abrirModal('UNIRSE_COLA') (modal info) → POST /cola"]
```

### 4. Panel personal (`MiActividadComponent` en `/mi-actividad`)
Protegido con `AuthGuard` y organizado en dos pestañas sincronizadas con el query param `?tab=reservas|viajes`. La cabecera ya no incluye el botón `Publicar`, que queda centralizado en `MenuComponent`:

1. **Mis reservas y cola (`tab = 'reservas'`):**
   - Toggle **Activas** (por defecto, ordenadas ascendente por `fechaHoraSalida`) vs **Histórico** (ordenadas descendente).
   - Criterio `esReservaActiva(item)`: `(estado === 'Confirmada' || estado === 'EnEspera') && estadoTrayecto !== 'Finalizado' && estadoTrayecto !== 'Cancelado'`.
   - Botones de contacto rápido (`Llamar` `tel:` y `WhatsApp` vía `buildWhatsAppUrl`) solo si la reserva está activa, `Confirmada` y `conductorTelefono` no es nulo.
   - Acciones `Cancelar reserva` y `Salir de la cola` mediante `ConfirmModalComponent`.

2. **Mis viajes publicados (`tab = 'viajes'`):**
   - Toggle **Activos** (por defecto, orden ascendente) vs **Histórico** (orden descendente).
   - Criterio `esViajeActivo(viaje)`: `estado !== 'Finalizado' && estado !== 'Cancelado'`.
   - Muestra insignia de ocupación, enlace `Editar`, botón `Cancelar` (modal `danger`) y desplegable `Ver pasajeros y cola` / `Ocultar pasajeros`:
     - **Pasajeros confirmados:** avatar con fallback, nombre completo, email, bio y botones rápidos `Email`, `Llamar` y `WhatsApp` (si `telefono` no es nulo).
     - **Lista de espera (`alumnosEnCola`):** badge `#posicion`, avatar con fallback, nombre completo y fecha de registro *(sin email ni teléfono por contrato backend)*.

### 5. Estrategia de refresco y sincronización en vivo (`MiActividadComponent`)
- **Refresco sin parpadeo:** `cargarReservas(showLoader = true)` y `cargarViajes(showLoader = true)` separan la carga inicial (`isLoading*`) del refresco en segundo plano (`isRefreshing*`).
- **Invalidación de `pasajerosCache`:** `cargarViajes()` limpia `pasajerosCache` y `errorPasajeros`, y si hay un desplegable abierto (`expandedViajeId`), recarga `cargarPasajeros(expandedId)`.
- **Suscripción reactiva a SignalR (`sincronizarSuscripcionesSignalR()`):**
  - Se une a todos los grupos `trayecto_{id}` de `reservas()` y `viajes()` activos, y sale de los que dejan de estarlo o al destruir el componente.
  - `onPlazasActualizadas`: actualiza `plazasDisponibles` y `estado` / `estadoTrayecto` en memoria tanto en `viajes` como en `reservas`.
  - `onNuevaReserva`: ejecuta `cargarViajes(false)`.
  - `onPromocionCola` y `onTrayectoCancelado`: ejecutan `cargarReservas(false)` y `cargarViajes(false)`.
- **Cambio de pestaña y confirmaciones:** `cambiarTab()` recarga en segundo plano; `confirmarModal()` limpia `pasajerosCache` y ejecuta `Promise.all([cargarReservas(false), cargarViajes(false)])`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Eventos SignalR asociados / Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/trayectos/{id}/reservar` | `Bearer JWT` | **In:** `{}`<br>**Out:** `ReservaCreadaDto { id, trayectoId, estado: "Confirmada" }` *(`Reservations.cs` devuelve `201`; Swagger/pruebas previas documentaron `200`)* | Emite `NotificarNuevaReservaAsync` al conductor y `NotificarPlazasActualizadasAsync` al grupo `trayecto_{id}`. Interpreta `409`: `PLAZAS_AGOTADAS`, `RESERVA_DUPLICADA`, `TRAYECTO_PROPIO`. |
| `POST` | `api/trayectos/{id}/cola` | `Bearer JWT` | **In:** `{}`<br>**Out (`201`):** `ColaCreadaDto { trayectoId, posicion, estado: "EnEspera" }` | No cambia plazas ni emite evento SignalR. Toast error, cierre del modal y refresco del detalle si falla. |
| `GET` | `api/reservas/mis-reservas` | `Bearer JWT` | **Out (`200`):** `MiReservaDto[]` *(incluye entradas históricas)* | En `/trayectos/:id` falla en silencio; en `/mi-actividad` muestra estado de error con *Reintentar* y toast. |
| `DELETE` | `api/reservas/{id}` | `Bearer JWT` | **Out (`204 No Content`):** sin cuerpo | Emite `NotificarPlazasActualizadasAsync` si no había cola o `NotificarPromocionColaAsync` al alumno promocionado si sí la había. |
| `DELETE` | `api/reservas/cola/{idCola}` | `Bearer JWT` | **Out:** `{ mensaje?: string }` | Toast éxito con `res.mensaje` o fallback; toast error si falla. |
| `GET` | `api/trayectos/mis-viajes` | `Bearer JWT` | **Out (`200`):** `TrayectoResumenDto[]` | Estado de error con *Reintentar* y toast. |
| `GET` | `api/trayectos/{id}/pasajeros` | `Bearer JWT` | **Out (`200`):** `PasajerosTrayectoDto` | Error inline dentro del desplegable con botón *Reintentar* y toast. |

### Respuestas reales verificadas en Swagger

**`POST /api/trayectos/{id}/reservar` (`200` en captura previa / `201` en `Reservations.cs`):**
```json
{
  "id": 26,
  "trayectoId": 11,
  "estado": "Confirmada"
}
```

**`POST /api/trayectos/{id}/reservar` (`409 Conflict`):**
```json
{
  "type": "[https://tools.ietf.org/html/rfc9110#section-15.5.10](https://tools.ietf.org/html/rfc9110#section-15.5.10)",
  "title": "No quedan plazas. Usa la cola de espera.",
  "status": 409,
  "code": "PLAZAS_AGOTADAS",
  "listaEsperaDisponible": true
}
```
Otros códigos `409` confirmados: `RESERVA_DUPLICADA` y `TRAYECTO_PROPIO`.

**`POST /api/trayectos/{id}/cola` (`201 Created`):**
```json
{
  "trayectoId": 16,
  "posicion": 1,
  "estado": "EnEspera"
}
```

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Perfil no obligatorio para reservar/cola:** solo se exige sesión iniciada (`logged()`).
- **Propietario del trayecto:** no ve botones de *Reservar* ni *Unirme a la lista de espera* (además se maneja `409 TRAYECTO_PROPIO` como salvaguarda).
- **Confirmación previa al reservar (`RESERVAR_PLAZA`) y al entrar en cola (`UNIRSE_COLA`):** ambos abren `ConfirmModalComponent` (`variant: 'info'`) antes de lanzar el `POST`.
- **Colisión de `id` en `mis-reservas`:** el `@for` usa `track getReservaTrackKey(item)` (`${item.tipoEntrada}-${item.id}`) evitando errores `NG0955` de Angular.
- **Inconsistencia de `turno` en respuestas reales:** `getTurnoLabel()` unifica `"Manana"` y `"Mañana"` a `"Mañana"`.
- **Normalización de WhatsApp (`buildWhatsAppUrl`):** limpia caracteres no numéricos y antepone `34` a teléfonos españoles de 9 dígitos para construir `https://wa.me/...`.
- **Tests (`mi-actividad-component.spec.ts`):** declara `ConfirmModalComponent`, importa `CommonModule` y `RouterModule`, y mockea `ServiceReservas`, `ServiceTrayectos` y `ServiceSignalR`.
- **Pendiente explícito (fuera de alcance actual):** valoraciones/reseñas (`BE-D09`), añadir `'Cancelado'` a `ESTADO_RESERVA_ESTILOS` si se desea el estilo `rose` en entradas de cola canceladas por el conductor, y limpieza opcional del botón redundante `Refrescar lista` dentro del desplegable. *(La emisión de `PlazasActualizadas` al cancelar/editar en `TrayectoService.cs` ya fue implementada en backend).*

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Reserva normal con aviso en vivo | Confirmar reserva en `/trayectos/:id` con sesión iniciada y conductor en otra pestaña | Pasajero ve badge *Plaza confirmada*; conductor recibe toast **«Nueva reserva»** con sonido y plazas actualizadas con pulso. |
| Conflicto `409 PLAZAS_AGOTADAS` | Intentar reservar cuando otro usuario acaba de ocupar la última plaza | Toast warning con el `title` del servidor y refresco automático mostrando *Unirme a la lista de espera*. |
| Entrada en cola FIFO | Pulsar *Unirme a la lista de espera* en un trayecto `Completo` y confirmar | Abre modal `info` antes del `POST`; al confirmar registra posición `#N` sin disparar evento SignalR ni sonido a otros usuarios. |
| Promoción FIFO en vivo | Cancelar reserva del pasajero 1 estando el pasajero 2 en cola | El pasajero 2 recibe toast **«Plaza asignada»** con sonido y pasa automáticamente a *Plaza confirmada* en `/trayectos/:id` o `/mi-actividad`. |
| Cancelación de trayecto en vivo | El conductor cancela el trayecto teniendo pasajeros confirmados y/o cola (y con un observador en `/trayectos`) | Los afectados oyen tono descendente, ven toast rojo **«Cancelado»** y estado `Cancelado` en `/trayectos/:id` y `/mi-actividad`; quien mire `/trayectos` ve la tarjeta desaparecer con *fade-out* de 300 ms sin toast ni sonido. |
| Pestañas, Activas vs Histórico y `track` | Cambiar entre `?tab=reservas` / `?tab=viajes`, alternar *Histórico* y recargar (F5) | Restaura la pestaña, separa correctamente históricas/finalizadas y no produce avisos `NG0955`. |
| Desplegable de pasajeros y contacto rápido | Abrir *Ver pasajeros y cola* en un viaje publicado | Lista confirmados con `Email`, `Llamar`/`WhatsApp` (si hay teléfono) y cola con `#posicion` sin datos de contacto. |