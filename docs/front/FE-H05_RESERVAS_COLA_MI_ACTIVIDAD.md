# 🎟️ FE-H05: Reservas, Cola de Espera FIFO, Mi Actividad y Valoraciones

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(integración en tiempo real con SignalR documentada en [FE-H06](FE-H06_SIGNALR_TOASTS.md))*
- **Objetivo:** Permitir a cualquier usuario autenticado reservar plaza en un trayecto (con modal de confirmación previo), entrar en la lista de espera FIFO cuando no quedan plazas (previa explicación mediante modal informativo), cancelar su reserva o salir de la cola, y centralizar en `/mi-actividad` (bajo el rediseño editorial claro de **T-Llevo**) la gestión en vivo de reservas/colas, rescates S.O.S. (`esRescateSOS` / `tieneRescateSOS`), valoración de conductores tras viajes finalizados y consulta de pasajeros publicados.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/reserva.ts` | Tipos, `ESTADO_RESERVA_ESTILOS` e interfaces DTO (`ReservaCreadaDto`, `ColaCreadaDto`, `MiReservaDto` con `esRescateSOS?: boolean`, `PasajeroResumenDto`, `AlumnoEnColaDto`, `PasajerosTrayectoDto`). |
| `frontend/src/app/models/valoracion.ts` | Interfaz `CrearValoracion` (`trayectoId`, `puntuacion`, `comentario`, `tags`), `Resena` y `ResumenResenasConductor`. |
| `frontend/src/app/services/service.reservas.ts` | Cliente HTTP autenticado (`reservarPlaza`, `unirseACola`, `getMisReservas`, `cancelarReserva`, `salirDeCola`). |
| `frontend/src/app/services/service.trayectos.ts` | Incluye `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/services/service.valoraciones.ts` | Cliente HTTP para `crearValoracion(CrearValoracion)` y `getResenasConductor(conductorUsuarioId)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | `extractApiErrorCode`, `getReservaEstadoBadge`, `getTurnoLabel`, `buildWhatsAppUrl` y `extractApiErrorMessage`. |
| `frontend/src/app/components/confirm-modal-component/confirm-modal-component.ts` / `.html` | Modal reutilizable con variantes `'danger'`, `'warning'` e `'info'` (`infoItems`), bloqueo por `isLoading` y cierre con backdrop / `Escape`. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` / `.spec.ts` | Cruza `GET api/reservas/mis-reservas` con `trayectoId`, gestiona modales `RESERVAR_PLAZA`, `UNIRSE_COLA`, `CANCELAR_RESERVA` y `SALIR_COLA`, errores `409` y refrescos por SignalR. |
| `frontend/src/app/components/mi-actividad-component/mi-actividad-component.ts` / `.html` / `.spec.ts` | Panel editorial claro `/mi-actividad` con pestañas (`?tab=reservas\|viajes`), filtros *Activas/Activos* e *Histórico*, badges `SOS · Rescate` (`esRescateSOS` / `tieneRescateSOS`), desplegable de pasajeros/cola con contacto rápido, modal de valoración de conductores y sincronización con `ServiceSignalR`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/reserva.ts` y `models/valoracion.ts`)

- **`TipoEntradaReserva`:** `'Reserva' | 'ColaEspera' | string`.
- **`ESTADO_RESERVA_ESTILOS`:** estilos base para `'Confirmada'`, `'EnEspera'` y `'Cancelada'`. En la vista editorial clara de `MiActividadComponent`, los badges utilizan los métodos locales `getEstadoReservaInfo()` (incluye `'Promocionado'` en negro sólido) y `getEstadoTrayectoInfo()`.
- **DTOs de acción:** `ReservaCreadaDto` (`{ id, trayectoId, estado }`) y `ColaCreadaDto` (`{ trayectoId, posicion, estado }`).
- **DTO de listado personal (`MiReservaDto`):** combina reserva o entrada de cola con datos del trayecto, evento, conductor, vehículo, `conductorTelefono` y la bandera opcional **`esRescateSOS?: boolean`**.
- **DTO de viajes publicados (`TrayectoResumenDto`):** incluye **`tieneRescateSOS?: boolean`** para distinguir trayectos vinculados a un rescate S.O.S.
- **DTOs del panel del conductor:** `PasajerosTrayectoDto` (`plazasTotales`, `plazasDisponibles`, `plazasOcupadas`, `estado`, `pasajerosConfirmados: PasajeroResumenDto[]`, `alumnosEnCola: AlumnoEnColaDto[]`).
- **DTO de valoración (`CrearValoracion`):** `{ trayectoId, puntuacion, comentario, tags }`.

### 2. Modal Reutilizable (`ConfirmModalComponent`)

Declarado en `AppModule` (`selector: 'app-confirm-modal-component'`, `standalone: false`), centraliza las confirmaciones destructivas e informativas:

- **Inputs:** `open`, `title`, `description`, `highlightTitle`, `highlightSubtitle`, `confirmText`, `loadingText`, `cancelText`, `variant: 'danger' | 'warning' | 'info'`, `infoItems: string[]`, `isLoading`.
- **Outputs:** `confirmed`, `cancelled`.
- **Variantes:** `'danger'` (eliminar/cancelar trayecto), `'warning'` (cancelar reserva o salir de cola) e `'info'` (modal previo a `RESERVAR_PLAZA` con aportación Bizum si existe, o `UNIRSE_COLA` con 3 pasos FIFO).

### 3. Flujo de Reserva y Cola en `TrayectoDetalleComponent`

`TrayectoDetalleDto` no informa si el usuario actual ya tiene plaza o está en cola. Por ello, cuando `logged()` es `true`, `cargarEstadoReservaUsuario(trayectoId)` consulta `GET api/reservas/mis-reservas` y selecciona la entrada activa coincidente por `trayectoId` (priorizando `'Confirmada'` frente a `'EnEspera'`).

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

### 4. Rediseño Editorial Claro de `MiActividadComponent` (`/mi-actividad`)

Protegido con `AuthGuard` y sincronizado con `?tab=reservas|viajes`, adopta la estética editorial clara de **T-Llevo** (`bg-white text-black font-sans`, tarjetas `rounded-2xl border border-neutral-200`, bloques `#f3f3f3` y subrayado negro en pestañas):

1. **Pestaña `Mis reservas y cola` (`tab = 'reservas'`):**
   - *Segmented toggle* **Activas** (orden ascendente por `fechaHoraSalida`) vs **Histórico** (orden descendente).
   - Criterio `esReservaActiva(item)`: `(estado === 'Confirmada' || estado === 'EnEspera') && estadoTrayecto !== 'Finalizado' && estadoTrayecto !== 'Cancelado'`.
   - Badges de contexto: estado de reserva (`getEstadoReservaInfo`), `"Desde lista de espera"` si proviene de cola promocionada, estado del trayecto (`getEstadoTrayectoInfo`), modalidad, turno y badge rojo **`SOS · Rescate`** (`bg-rose-50 border-rose-200 text-[#c81e1e]`) cuando `item.esRescateSOS` es `true`.
   - Conector vertical minimalista (`• Salida` → `■ Destino`) enlazado a `/trayectos/:id`, botones `Ver trayecto`, `Cancelar reserva` / `Salir de la cola` y contacto rápido (`Llamar` `tel:` y `WhatsApp`) para reservas activas confirmadas con teléfono.
2. **Pestaña `Mis trayectos publicados` (`tab = 'viajes'`):**
   - *Segmented toggle* **Activos** (orden ascendente) vs **Histórico** (orden descendente).
   - Criterio `esViajeActivo(viaje)`: `estado !== 'Finalizado' && estado !== 'Cancelado'`.
   - Estado vacío con CTA **`Publicar trayecto`** apuntando a `/publicar`.
   - Tarjetas con badge de ocupación (`ocupadas / totales`), badge rojo **`SOS · Rescate`** cuando `viaje.tieneRescateSOS` es `true`, enlaces `Editar`, botón `Cancelar` (modal `danger`) y desplegable `Ver pasajeros y cola` / `Ocultar pasajeros`:
     - **Pasajeros confirmados:** avatar con fallback (`failedImages`), nombre completo, email, bio y botones `Email`, `Llamar` y `WhatsApp` (sin acciones de valoración hacia pasajeros; las valoraciones en el sistema actual evalúan al conductor del trayecto).
     - **Lista de espera (`alumnosEnCola`):** badge `#posicion`, avatar con fallback, nombre completo y fecha de registro *(sin email ni teléfono por contrato backend)*.

### 5. Valoración de Conductores tras Trayectos Finalizados (`MiActividadComponent`)

- **Detección automática de viajes ya valorados (`comprobarValoracionesExistentes`):** al cargar `cargarReservas()`, agrupa los `conductorIdUsuario` únicos de reservas con `estado === 'Confirmada'` y `estadoTrayecto === 'Finalizado'`, consulta en silencio `ServiceValoraciones.getResenasConductor(conductorId)` y añade a `trayectosValorados` (`Set<number>`) aquellos `trayectoId` cuya reseña pertenezca al usuario actual (`pasajeroUsuarioId === usuarioId`). Si alguna consulta auxiliar falla, no bloquea la vista.
- **Acción en tarjeta (`puedeValorar(item)`):** cuando `estado === 'Confirmada'`, `estadoTrayecto === 'Finalizado'` y el `trayectoId` no está en `trayectosValorados()`, muestra una franja inferior en `#f3f3f3` con el botón **`Valorar trayecto`** (`abrirModalValoracion(item)`). Si ya fue valorado (`yaValorado(item.trayectoId)`), muestra el indicador *"Ya has valorado este trayecto."*
- **Modal de valoración (`modalValoracionAbierto`):**
  - Muestra ruta (`origen → destino`) y nombre del conductor.
  - Selector de `1` a `5` estrellas con texto dinámico (`Muy mejorable`, `Podría mejorar`, `Bien`, `Muy bien`, `Excelente`).
  - Etiquetas rápidas seleccionables (`etiquetasDisponibles = ['Puntual', 'Majo', 'Buen coche']`), serializadas con comas en `tags` (la etiqueta `'Puntual'` contribuye al progreso de la medalla `PUNTUALIDAD_SUIZA`).
  - Comentario opcional de hasta `500` caracteres con contador en vivo (`X/500`).
  - Validación antes de enviar (`puntuacion` entre `1` y `5`, `comentario <= 500`), cierre por `Escape` o backdrop (bloqueado mientras `enviandoValoracion()` es `true`), y envío vía `ServiceValoraciones.crearValoracion(payload)` (`POST api/valoraciones`). Al completar, añade el `trayectoId` a `trayectosValorados`, cierra el modal y muestra `ToastService.success('Gracias por valorar tu viaje.', 'Valoración enviada')`.

### 6. Estrategia de Refresco y Sincronización en Vivo (`MiActividadComponent`)

- **Refresco sin parpadeo:** `cargarReservas(showLoader = true)` y `cargarViajes(showLoader = true)` separan carga inicial (`isLoading*`) de refresco en segundo plano (`isRefreshing*`).
- **Invalidación de `pasajerosCache`:** `cargarViajes()` limpia `pasajerosCache` y `errorPasajeros`, y si hay un desplegable abierto (`expandedViajeId`), recarga `cargarPasajeros(expandedId)`.
- **Suscripción reactiva a SignalR (`sincronizarSuscripcionesSignalR()`):** se une a los grupos `trayecto_{id}` de reservas y viajes activos y sale al finalizar/cancelarse o en `ngOnDestroy()`.
  - `onPlazasActualizadas`: actualiza `plazasDisponibles` y `estado` / `estadoTrayecto` en memoria.
  - `onNuevaReserva`: ejecuta `cargarViajes(false)`.
  - `onPromocionCola` y `onTrayectoCancelado`: ejecutan `cargarReservas(false)` y `cargarViajes(false)`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Eventos SignalR / Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/trayectos/{id}/reservar` | `Bearer JWT` | **In:** `{}`<br>**Out:** `ReservaCreadaDto { id, trayectoId, estado: "Confirmada" }` | Emite `NotificarNuevaReservaAsync` y `NotificarPlazasActualizadasAsync`. Interpreta `409`: `PLAZAS_AGOTADAS`, `RESERVA_DUPLICADA`, `TRAYECTO_PROPIO`. |
| `POST` | `api/trayectos/{id}/cola` | `Bearer JWT` | **In:** `{}`<br>**Out (`201`):** `ColaCreadaDto { trayectoId, posicion, estado: "EnEspera" }` | No cambia plazas ni emite SignalR. Toast error y refresco del detalle si falla. |
| `GET` | `api/reservas/mis-reservas` | `Bearer JWT` | **Out (`200`):** `MiReservaDto[]` *(incluye `esRescateSOS` e históricas)* | Silencioso en `/trayectos/:id`; en `/mi-actividad` muestra error con *Reintentar* y dispara `comprobarValoracionesExistentes()`. |
| `DELETE` | `api/reservas/{id}` | `Bearer JWT` | **Out (`204 No Content`):** sin cuerpo | Emite `NotificarPlazasActualizadasAsync` o `NotificarPromocionColaAsync` según haya cola. |
| `DELETE` | `api/reservas/cola/{idCola}` | `Bearer JWT` | **Out:** `{ mensaje?: string }` | Toast éxito con `res.mensaje` o fallback; toast error si falla. |
| `GET` | `api/trayectos/mis-viajes` | `Bearer JWT` | **Out (`200`):** `TrayectoResumenDto[]` *(incluye `tieneRescateSOS`)* | Estado de error con *Reintentar* y toast. |
| `GET` | `api/trayectos/{id}/pasajeros` | `Bearer JWT` | **Out (`200`):** `PasajerosTrayectoDto` | Error inline dentro del desplegable con botón *Reintentar* y toast. |
| `POST` | `api/valoraciones` | `Bearer JWT` | **In:** `CrearValoracion { trayectoId, puntuacion, comentario, tags }`<br>**Out:** `Resena` | En `400` muestra aviso específico (trayecto no finalizado o ya valorado); en otros errores usa `extractApiErrorMessage()`. |
| `GET` | `api/conductores/{conductorUsuarioId}/resenas` | `Bearer JWT` *(vía interceptor)* | **Out:** `ResumenResenasConductor` | Usado silenciosamente al cargar reservas para detectar trayectos ya valorados por el usuario. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Perfil no obligatorio para reservar/cola:** solo se exige sesión iniciada (`logged()`).
- **Confirmación previa:** `RESERVAR_PLAZA` y `UNIRSE_COLA` abren `ConfirmModalComponent` (`variant: 'info'`) antes de lanzar el `POST`.
- **Colisión de `id` en `mis-reservas`:** `@for` usa `track getReservaTrackKey(item)` (`${item.tipoEntrada}-${item.id}`) evitando errores `NG0955`.
- **Alcance de valoraciones en `/mi-actividad`:** actualmente el botón y modal de valoración permiten a los **pasajeros** con reserva `Confirmada` en un trayecto `Finalizado` valorar al **conductor** (`CrearValoracion`). Las tarjetas de pasajeros confirmados dentro de *Mis trayectos publicados* muestran datos de contacto (`Email`, `Llamar`, `WhatsApp`), sin flujo implementado para valorar pasajeros.
- **Normalización de WhatsApp (`buildWhatsAppUrl`):** limpia caracteres no numéricos y antepone `34` a teléfonos españoles de 9 dígitos para construir `https://wa.me/...` con mensaje prellenado para **T-Llevo**.
- **Tests (`mi-actividad-component.spec.ts`):** `1` test (`should create`) declarando `MiActividadComponent` y `ConfirmModalComponent` con mocks de `ServiceReservas`, `ServiceTrayectos` y `ServiceSignalR`. *(Nota: la apertura/envío del modal de valoraciones y los badges S.O.S. aún no tienen tests unitarios dedicados en este spec).*

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-09: Verificación Silenciosa de Reseñas Previas y Modal de Valoración Integrado en `/mi-actividad`
- **Contexto:** `MiReservaDto` no incluye un flag booleano propio que indique si el pasajero ya valoró un trayecto finalizado. Mostrar el botón *Valorar trayecto* indefinidamente generaría errores `400` innecesarios al reintentar valorar.
- **Decisión:** Tras cargar `getMisReservas()`, consultar en paralelo y de forma no bloqueante `ServiceValoraciones.getResenasConductor()` únicamente para los conductores únicos de reservas confirmadas en viajes finalizados, manteniendo en `trayectosValorados` (`Set<number>`) los `trayectoId` ya reseñados por el usuario actual.
- **Consecuencias:** Permite conmutar en cliente entre el botón **Valorar trayecto** y el estado *"Ya has valorado este trayecto"* sin requerir cambios inmediatos en el DTO de backend `MiReservaDto`, asumiendo un pequeño número de peticiones GET auxiliares solo cuando existen viajes finalizados sin valorar.

### ADR-10: Visibilidad Unificada de Rescates S.O.S. en Reservas y Viajes Publicados
- **Contexto:** Los trayectos creados al rescatar una alerta S.O.S. necesitaban diferenciarse visualmente tanto para el pasajero rescatado como para el conductor que aceptó el rescate dentro de su historial y actividad diaria.
- **Decisión:** Incorporar banderas opcionales (`esRescateSOS?` en `MiReservaDto` y `tieneRescateSOS?` en `TrayectoResumenDto`) y renderizar el badge editorial `SOS · Rescate` (`rose-50 / border-rose-200 / #c81e1e`) de forma consistente en ambas pestañas de `MiActividadComponent`.
- **Consecuencias:** Trazabilidad inmediata de los rescates S.O.S. en `/mi-actividad` manteniendo compatibilidad retroactiva si el backend omite la propiedad en trayectos convencionales.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| **Reserva normal y conflicto `409`** | Confirmar reserva en `/trayectos/:id`; probar también cuando otro usuario ocupa la última plaza. | Pasajero ve *Plaza confirmada*; conductor recibe toast **«Nueva reserva»**; ante `409 PLAZAS_AGOTADAS`, muestra toast warning y cambia al botón de cola. |
| **Cola FIFO y promoción en vivo** | Entrar en cola (`#1`) y cancelar la reserva de otro pasajero en otra sesión. | Entrada en cola sin toast ajeno; al liberarse plaza, el promocionado recibe toast **«Plaza asignada»** y pasa a `Confirmada`. |
| **Badges S.O.S. en `/mi-actividad`** | Consultar una reserva con `esRescateSOS: true` o un viaje publicado con `tieneRescateSOS: true`. | Ambos muestran el badge rojo editorial **`SOS · Rescate`** en la tarjeta correspondiente. |
| **Valoración de trayecto finalizado** | Ir a *Mis reservas y cola* → *Histórico* en una reserva `Confirmada` de viaje `Finalizado`, pulsar **Valorar trayecto** y enviar `5★` + etiqueta `'Puntual'`. | Se abre el modal editorial claro; al enviar ejecuta `POST api/valoraciones`, muestra toast de confirmación y reemplaza el botón por *"Ya has valorado este trayecto."* |
| **Prevención de doble valoración tras recarga** | Recargar (F5) `/mi-actividad` después de valorar un trayecto finalizado. | `comprobarValoracionesExistentes()` detecta la reseña previa y mantiene *"Ya has valorado este trayecto."* sin mostrar el botón. |
| **Desplegable de pasajeros y contacto rápido** | Abrir *Ver pasajeros y cola* en *Mis trayectos publicados*. | Lista confirmados con `Email`, `Llamar`/`WhatsApp` y cola con `#posicion` sin datos de contacto. |
