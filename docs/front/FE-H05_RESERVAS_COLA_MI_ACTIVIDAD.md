# 🎟️ FE-H05: Reservas, Cola de Espera FIFO y Mi Actividad

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(sin integración en tiempo real con SignalR ni valoraciones/reseñas)*
- **Objetivo:** Permitir a cualquier usuario autenticado reservar plaza en un trayecto, entrar en la lista de espera FIFO cuando no quedan plazas (previa explicación mediante modal informativo), cancelar su reserva o salir de la cola, y centralizar en `/mi-actividad` la gestión de sus reservas/colas y los pasajeros de sus viajes publicados.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/reserva.ts` | Tipos y estilos `ESTADO_RESERVA_ESTILOS` e interfaces DTO (`ReservaCreadaDto`, `ColaCreadaDto`, `MiReservaDto`, `PasajeroResumenDto`, `AlumnoEnColaDto`, `PasajerosTrayectoDto`). |
| `frontend/src/app/services/service.reservas.ts` | Cliente HTTP para `reservarPlaza`, `unirseACola`, `getMisReservas`, `cancelarReserva` y `salirDeCola` (todos autenticados con JWT). |
| `frontend/src/app/services/service.trayectos.ts` | Añade `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Añade `extractApiErrorCode`, `getReservaEstadoBadge`, `getTurnoLabel` y `buildWhatsAppUrl`; parametriza el error `404` en `extractApiErrorMessage`. |
| `frontend/src/app/components/confirm-modal-component/confirm-modal-component.ts` / `.html` | Modal dark mode reutilizable con variantes `'danger'`, `'warning'` e `'info'` (lista numerada `infoItems`), bloqueo por `isLoading` y cierre con backdrop / `Escape`. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` | Cruza `GET /api/reservas/mis-reservas` con `trayectoId`, gestiona botones de reserva/cola/cancelación/salida, errores `409` y modal informativo previo a entrar en cola. |
| `frontend/src/app/components/mi-actividad-component/mi-actividad-component.ts` / `.html` | Panel `/mi-actividad` con pestañas (`?tab=reservas\|viajes`), filtros *Activas/Activos* e *Histórico*, desplegable de pasajeros y cola con contacto rápido y refresco sincronizado. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.spec.ts` | Actualización de mocks (`ServiceReservas`), `ConfirmModalComponent` y nuevos métodos del modal. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/reserva.ts`)
- **`TipoEntradaReserva`:** `'Reserva' | 'ColaEspera' | string`.
- **`ESTADO_RESERVA_ESTILOS`:** estilos semánticos para `'Confirmada'` (`emerald`), `'EnEspera'` (`amber`, etiqueta `'En lista de espera'`) y `'Cancelada'` (`rose`).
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
  - `'info'` (`indigo`): modal informativo previo a unirse a la cola FIFO, renderizando el icono informativo y la lista numerada `infoItems`.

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
  K -- "Sí" --> L["Reservar plaza → POST /api/trayectos/:id/reservar"]
  K -- "No" --> M["Unirme a la lista de espera → abrirModal('UNIRSE_COLA') (modal info)"]
  M -- "Entendido, unirme" --> N["POST /api/trayectos/:id/cola + Toast posición #N"]
```

### 4. Panel personal (`MiActividadComponent` en `/mi-actividad`)
Protegido con `AuthGuard` y organizado en dos pestañas sincronizadas con el query param `?tab=reservas|viajes`:

1. **Mis reservas y cola (`tab = 'reservas'`):**
   - Toggle **Activas** (por defecto, ordenadas ascendente por `fechaHoraSalida`) vs **Histórico** (ordenadas descendente).
   - Criterio `esReservaActiva(item)`: `(estado === 'Confirmada' || estado === 'EnEspera') && estadoTrayecto !== 'Finalizado' && estadoTrayecto !== 'Cancelado'`.
   - Muestra estado de la reserva (con `#posicionCola` en espera), estado del trayecto, modalidad, turno (`getTurnoLabel`), días recurrentes, evento vinculado y vehículo del conductor.
   - Botones de contacto rápido (`Llamar` `tel:` y `WhatsApp` vía `buildWhatsAppUrl`) solo si la reserva está activa, `Confirmada` y `conductorTelefono` no es nulo.
   - Acciones `Cancelar reserva` y `Salir de la cola` mediante `ConfirmModalComponent` (solo habilitadas cuando `esReservaActiva(item)`).

2. **Mis viajes publicados (`tab = 'viajes'`):**
   - Toggle **Activos** (por defecto, orden ascendente) vs **Histórico** (orden descendente).
   - Criterio `esViajeActivo(viaje)`: `estado !== 'Finalizado' && estado !== 'Cancelado'`.
   - Muestra insignia de ocupación (`plazasTotales - plazasDisponibles / plazasTotales ocupadas`), enlace `Editar`, botón `Cancelar` (modal `danger`) y desplegable `Ver pasajeros y cola` / `Ocultar pasajeros`:
     - **Pasajeros confirmados:** avatar con fallback, nombre completo, email, bio y botones rápidos `Email` (`mailto:` si existe email), `Llamar` (`tel:`) y `WhatsApp` (solo si `telefono` no es nulo).
     - **Lista de espera (`alumnosEnCola`):** badge `#posicion`, avatar con fallback, nombre completo y fecha de registro *(sin botones de email/teléfono porque el contrato de backend no devuelve esos campos para la cola)*.

### 5. Estrategia de refresco y sincronización de caché en `MiActividadComponent`
Se corrigieron tres desincronizaciones detectadas en pruebas cuando un usuario entra o sale de la cola:
- **Refresco sin parpadeo:** `cargarReservas(showLoader = true)` y `cargarViajes(showLoader = true)` separan la carga inicial (`isLoading*`) de la actualización manual o en segundo plano (`isRefreshing*`), evitando ocultar las tarjetas o cerrar el desplegable abierto.
- **Invalidación de `pasajerosCache`:** `cargarViajes()` limpia `pasajerosCache` y `errorPasajeros`, y si hay un desplegable abierto (`expandedViajeId`), vuelve a invocar `cargarPasajeros(expandedId)` automáticamente.
- **Sin caché bloqueante en el acordeón:** `togglePasajeros()` siempre consulta `GET /api/trayectos/{id}/pasajeros` al abrir el desplegable.
- **Sincronización bidireccional:** `cargarPasajeros(trayectoId)` ignora llamadas concurrentes duplicadas y actualiza `plazasTotales`, `plazasDisponibles` y `estado` dentro de `viajes()`.
- **Cambio de pestaña y confirmaciones:** `cambiarTab()` recarga en segundo plano (`showLoader = false`) la pestaña destino; `confirmarModal()` limpia `pasajerosCache` y ejecuta en paralelo `cargarReservas(false)` y `cargarViajes(false)` con `Promise.all` (cubriendo también pruebas con el mismo usuario como conductor y pasajero).

*(Nota: el botón interno `Refrescar lista` dentro del desplegable quedó redundante respecto al botón superior `Actualizar` que refresca también el viaje desplegado; se recomendó eliminarlo del HTML sin tocar `cargarPasajeros()` en el `.ts`).*

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/trayectos/{id}/reservar` | `Bearer JWT` | **In:** `{}`<br>**Out (`200`):** `ReservaCreadaDto { id, trayectoId, estado: "Confirmada" }` | Interpreta `409` con `extractApiErrorCode`: `PLAZAS_AGOTADAS` (toast warning + refresco), `RESERVA_DUPLICADA` (toast warning + refresco), `TRAYECTO_PROPIO` (toast warning); otros errores con toast error. |
| `POST` | `api/trayectos/{id}/cola` | `Bearer JWT` | **In:** `{}`<br>**Out (`201`):** `ColaCreadaDto { trayectoId, posicion, estado: "EnEspera" }` | Toast error, cierre del modal y refresco del detalle para sincronizar estado real. |
| `GET` | `api/reservas/mis-reservas` | `Bearer JWT` | **Out (`200`):** `MiReservaDto[]` *(incluye todas las entradas históricas, también `"Cancelada"` y de trayectos finalizados/cancelados)* | En `/trayectos/:id` falla en silencio (`miReservaActiva = null`); en `/mi-actividad` muestra estado de error con *Reintentar* y toast. |
| `DELETE` | `api/reservas/{id}` | `Bearer JWT` | **Out (`204 No Content`):** sin cuerpo *(en backend aplica promoción FIFO del primero en cola — `BE-D06`)* | Toast error con fallback genérico. *(Pendiente en backend: respuesta explícita si el usuario intenta cancelar una reserva ajena).* |
| `DELETE` | `api/reservas/cola/{idCola}` | `Bearer JWT` | **Out:** `{ mensaje?: string }` | Toast éxito con `res.mensaje` o fallback; toast error si falla. |
| `GET` | `api/trayectos/mis-viajes` | `Bearer JWT` | **Out (`200`):** `TrayectoResumenDto[]` | Estado de error con *Reintentar* y toast. |
| `GET` | `api/trayectos/{id}/pasajeros` | `Bearer JWT` | **Out (`200`):** `PasajerosTrayectoDto` *(`BE-D07`: confirmados con `email` y `telefono`/`bio` opcionales; cola sin `email` ni `telefono`)* | Error inline dentro del desplegable con botón *Reintentar* y toast. |

### Respuestas reales verificadas en Swagger

**`POST /api/trayectos/{id}/reservar` (`200 OK`):**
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
- **Perfil no obligatorio para reservar/cola:** solo se exige sesión iniciada (`logged()`), ya que los datos reales del backend admiten pasajeros confirmados con `telefono: null` y `bio: null`.
- **Propietario del trayecto:** no ve los botones de *Reservar* ni *Unirme a la lista de espera* (además se maneja `409 TRAYECTO_PROPIO` como salvaguarda).
- **Modal informativo previo a la cola FIFO:** al pulsar *Unirme a la lista de espera*, la petición `POST /api/trayectos/{id}/cola` **no** se dispara de inmediato; primero se abre `ConfirmModalComponent` (`variant: 'info'`) explicando en 3 pasos numerados el orden FIFO, la promoción automática al producirse una baja y la gestión/salida desde *Mi actividad*. No promete avisos push ni correo hasta integrar SignalR o notificaciones.
- **Colisión de `id` en `mis-reservas`:** el backend puede devolver simultáneamente una entrada `Reserva` y una `ColaEspera` con el mismo `id` numérico (p. ej. `"id": 9`). Por ello el `@for` usa `track getReservaTrackKey(item)` (`${item.tipoEntrada}-${item.id}`) evitando errores `NG0955` de Angular.
- **Inconsistencia de `turno` en respuestas reales:** `GET /api/reservas/mis-reservas` puede devolver `"Manana"` o `"Mañana"`; `getTurnoLabel()` unifica ambos a `"Mañana"`.
- **Normalización de WhatsApp (`buildWhatsAppUrl`):** limpia caracteres no numéricos y antepone `34` a teléfonos españoles de 9 dígitos para construir `https://wa.me/...`.
- **Fallback de avatares:** `failedImages` (`signal<Set<string>>`) registra las URLs de foto que disparan `(error)` para mostrar la inicial del usuario.
- **Diagnóstico de caché HTTP:** si en pruebas `DevTools → Network` mostrara `(disk cache)` o `304` en los `GET` de refresco, la recomendación documentada es añadir `{ params: { _t: Date.now() } }` en los servicios (evitando cabeceras `Cache-Control` para no provocar errores de CORS *preflight*).
- **Pendiente explícito (fuera de alcance actual):** notificaciones en tiempo real vía SignalR (`BE-D08`), valoraciones/reseñas (`BE-D09`) y limpieza opcional del botón redundante `Refrescar lista` dentro del desplegable si permanece en la plantilla.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Reserva normal (`200`) | Pulsar *Reservar plaza* con sesión iniciada en un trayecto `Activo` con plazas | Toast de éxito, recarga del detalle, badge *Plaza confirmada*, plazas libres decrementadas y botón *Cancelar mi reserva*. |
| Conflicto `409 PLAZAS_AGOTADAS` | Intentar reservar cuando otro usuario acaba de ocupar la última plaza | Toast warning con el `title` del servidor y refresco automático mostrando *Unirme a la lista de espera*. |
| Propietario en `/trayectos/:id` | Abrir un trayecto propio autenticado | No muestra botones de reservar ni cola; muestra *Editar*, *Eliminar* y *Ver pasajeros* (`/mi-actividad?tab=viajes`). |
| Modal informativo previo a cola | Pulsar *Unirme a la lista de espera* en un trayecto `Completo` | Abre el modal `info` con los 3 pasos numerados **sin** llamar a la API. Si se cancela, no se hace `POST`. Al pulsar *Entendido, unirme*, llama a `POST /cola`, muestra toast con `#N` y cambia el estado a *En lista de espera*. |
| Cancelar reserva / salir de cola | Confirmar en `ConfirmModalComponent` (`warning`) desde detalle o `/mi-actividad` | Ejecuta `DELETE /api/reservas/{id}` (`204`) o `DELETE /api/reservas/cola/{idCola}`, actualiza plazas/cola y mueve la entrada a *Histórico* cuando procede. |
| Pestañas y URL en `/mi-actividad` | Cambiar entre *Mis reservas y cola* y *Mis viajes publicados* y recargar (F5) | La URL refleja `?tab=reservas` o `?tab=viajes` y restaura la pestaña activa. |
| Activas vs Histórico | Revisar reservas `Cancelada` y viajes `Finalizado` o `Cancelado` | No aparecen en *Activas/Activos*; solo se muestran al activar *Histórico* y sin botones de cancelar/salir de cola. |
| Colisión de `id` en `mis-reservas` | Cargar una respuesta con una `Reserva` y una `ColaEspera` con el mismo `id` | Renderiza ambas tarjetas sin advertencias `NG0955` en consola gracias a `getReservaTrackKey`. |
| Desplegable de pasajeros y contacto rápido | Abrir *Ver pasajeros y cola* en un viaje publicado | Lista confirmados con botón `Email` siempre (si hay email) y `Llamar`/`WhatsApp` solo si `telefono` no es `null`; lista alumnos en cola con `#posicion` sin email/teléfono. |
| Refresco sincronizado sin F5 | Tras entrar/salir otro usuario de la cola, pulsar *Actualizar* (o cerrar y reabrir el desplegable) | Actualiza ocupación de la tarjeta y la lista interna de pasajeros/cola sin cerrar el desplegable ni recargar el navegador. |