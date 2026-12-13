# ⚡ FE-H06: Notificaciones en Tiempo Real (SignalR), Toasts Propios y Audio

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(con mejoras menores opcionales de backend anotadas para David)*
- **Objetivo:** Sustituir `ngx-yet-another-toast-library` por un sistema global de notificaciones flotantes con animación y sonido sutil sintetizado con Web Audio API, integrar `@microsoft/signalr` contra `/hubs/notificaciones` con conexión automática vinculada a la sesión y reconexión transparente, y actualizar reactivamente plazas libres y estados en `/trayectos`, `/trayectos/:id` y `/mi-actividad` sin recargar la página.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/notificacion.ts` | Tipos y DTOs (`TipoNotificacion`, `NotificacionDatos`, `NotificacionDto`, `PlazasActualizadasEvent`, `ToastVariant`, `ToastOptions`, `ToastItem`). |
| `frontend/src/app/utils/notification-sound.ts` | Generador de *chime* doble mediante Web Audio API (sin `.mp3`), desbloqueo en `pointerdown`/`keydown`, `await ctx.resume()` y fallo silencioso en tests. |
| `frontend/src/app/services/service.toast.ts` | Cola reactiva de toasts (`signal<ToastItem[]>`), preferencias de sonido (`localStorage`), soporte de alertas `live`, pausa/reanudación en `hover` y autocierre animado. |
| `frontend/src/app/services/service.signalr.ts` | Conexión al hub `/hubs/notificaciones`, reconexión automática, streams RxJS (`Subject`) y gestión de grupos `trayecto_{id}` con conteo de referencias. |
| `frontend/src/app/components/toast-container-component/toast-container-component.ts` / `.html` / `.spec.ts` | UI flotante (`top-20 right-4 z-[100]`), animaciones CSS, badge *En vivo* con `animate-ping`, barra de progreso, navegación por clic y botón para silenciar/activar sonido. |
| `frontend/src/app/app.ts` / `app.html` / `app-module.ts` / `app.spec.ts` | Arranque y cierre automático de SignalR vía `effect()` + `untracked()`, declaración de `ToastContainerComponent` y montaje junto a `<app-menu-component/>`. |
| `frontend/src/app/services/service.auth.ts` | Añade signal `token` y `getToken()` leyendo `sessionStorage.getItem('Token')`. |
| `frontend/src/styles.css` | `@keyframes` (`toast-slide-in`, `toast-slide-out`, `toast-progress`, `seat-pulse`) y utilidades CSS asociadas. |
| `frontend/src/index.html` | Se elimina `data-bs-theme="dark"` al retirar `ngx-yet-another-toast-library`. |
| `frontend/src/app/components/trayectos-component/` | Suscripción a grupos visibles, badge de estado + contador único con pulso `.animate-seat-pulse` (`isRecentlyUpdated`), refresco silencioso (`refrescarTrayectoSilencioso`) para sincronizar `plazasTotales` y *fade-out* de `300 ms` al cancelarse en vivo (`removingTrayectoIds`, `isRemoving`, `iniciarEliminacionConFade`, desuscripción del grupo y ajuste de `totalRegistros`). |
| `frontend/src/app/components/trayecto-detalle-component/` | Suscripción al trayecto actual, manejo inmediato de `'Cancelado'` (`0` plazas, pulso y estilo `rose`), `refrescarDetalleSilencioso` normalizando `0` en `Cancelado` con pulso tras el `GET`, y sincronización de `miReservaActiva`. |
| `frontend/src/app/components/mi-actividad-component/` | Suscripción a reservas y viajes activos, actualización de contadores y refresco en segundo plano ante eventos SignalR. |
| `crear-trayectos-component.ts`, `login-component.ts`, `perfil-component.ts` (+ sus `.spec.ts`) | Migración de imports de `ngx-yet-another-toast-library` a `services/service.toast.ts` y eliminación de `provideToastService(...)`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Ciclo de vida automático de la conexión (`App` + `ServiceSignalR`)
En `app.ts`, un `effect()` observa `this._auth.logged()` y `this._auth.token()` y ejecuta dentro de `untracked()`:
- Si hay sesión y token → `this._signalr.iniciarConexion()`.
- Si se cierra sesión → `this._signalr.detenerConexion()`.

```mermaid
sequenceDiagram
  actor U as Usuario
  participant APP as App (effect)
  participant SR as ServiceSignalR
  participant HUB as /hubs/notificaciones
  participant V as Trayectos / Detalle / MiActividad
  participant TS as ToastService + Audio

  U->>APP: Login o recarga con sesión
  APP->>SR: iniciarConexion()
  SR->>HUB: POST /negotiate + WS (?access_token=JWT)
  HUB-->>SR: 101 Switching Protocols
  SR->>HUB: UnirseATrayecto(id) (grupos en _suscripcionesTrayectos)
  HUB-->>SR: NuevaReserva / PromocionCola / TrayectoCancelado
  SR->>TS: live(variant, mensaje, titulo, options) + chime Web Audio
  SR-->>V: Subject emite evento para refrescar datos
  HUB-->>SR: PlazasActualizadas (sin toast ni sonido)
  SR-->>V: onPlazasActualizadas -> refresco silencioso + pulso .animate-seat-pulse (o fade-out 300 ms si Cancelado en /trayectos)
```

### 2. Reconexión transparente y conteo de referencias (`ServiceSignalR`)
- **Deduplicación de conexiones:** `_connectionEpoch` y `_startPromise` impiden abrir conexiones paralelas o dejar sockets huérfanos en transiciones rápidas login/logout.
- **Transportes y reintentos:** `WebSockets | ServerSentEvents | LongPolling` con `.withAutomaticReconnect([0, 2000, 5000, 10000, 30000])` (cubre cortes de hasta ~47 segundos) y `LogLevel.Warning`.
- **Conteo de referencias por trayecto (`_suscripcionesTrayectos: Map<number, number>`):**
  - `unirseATrayecto(id)` incrementa el contador y solo invoca `'UnirseATrayecto'` en el hub cuando pasa de `0` a `1`.
  - `salirDeTrayecto(id)` decrementa y solo invoca `'SalirDeTrayecto'` al llegar a `0`, evitando desuscribir un trayecto que sigue abierto en otra vista.
- **Re-suscripción tras caída:** tanto al completar `start()` como dentro de `onreconnected()`, `sincronizarGruposActivos()` vuelve a invocar `'UnirseATrayecto'` para cada ID activo (probado parando la API con `Ctrl + C` y levantándola con `dotnet run --no-build`).

### 3. Sistema de Toasts y Audio (`ToastService` + `ToastContainerComponent` + `notification-sound.ts`)
- **Compatibilidad de firma:** mantiene `.success(msg, title?, options?)`, `.error(...)`, `.warning(...)`, `.info(...)` y añade `.live(variant, msg, title?, options?)`.
- **Límites y tiempos:** máximo `5` toasts simultáneos (`MAX_TOASTS = 5`), duración `4000 ms` por defecto (`6500 ms` en alertas `live`), salida animada de `230 ms`.
- **Interacción:** pasar el ratón por encima pausa tanto el temporizador JS (`pause`/`resume`) como la barra CSS (`.toast-card:hover .toast-progress-bar`); hacer clic en una alerta con `route` la cierra y navega (con `queryParams` si aplica).
- **Audio Web Audio API (`notification-sound.ts`):**
  - Tonos senoidales sintetizados (`[659.25, 880.0]` Hz ascendentes para `success`/`info`; `[523.25, 392.0]` Hz descendentes para `warning`/`error`), pico de ganancia `0.2`.
  - Desbloquea `AudioContext` en `pointerdown` y `keydown` (sin `{ once: true }` para recuperarse tras suspensiones en segundo plano).
  - Usa `await ctx.resume()` y descarta chimes retrasados si reanudar tarda `> 1500 ms`; silencia errores en entornos sin audio (Vitest/jsdom).
  - El botón de altavoz del toast persiste el silencio en `localStorage` bajo la clave `'rutatech_sound_muted'`.

---

## 🌐 Contratos SignalR Consumidos (`/hubs/notificaciones`)

La URL se construye en `buildHubUrl()` a partir de `environment.apiPropia` (quitando `/` final y el sufijo `/api` si existe).

| Evento servidor → cliente | Toast / Sonido | Tono | Ruta al hacer clic | Destinatarios / Acción en UI |
| :--- | :--- | :--- | :--- | :--- |
| **`NuevaReserva`** | Sí (`success`, badge `Nueva reserva`) | Ascendente (`Mi5 → La5`) | `/mi-actividad?tab=viajes` | Conductor; `MiActividadComponent` recarga `viajes`. |
| **`PromocionCola`** | Sí (`info`, badge `Plaza asignada`) | Ascendente (`Mi5 → La5`) | `/trayectos/{trayectoId}` *(o `/mi-actividad?tab=reservas`)* | Alumno promocionado FIFO; `Detalle` y `MiActividad` refrescan estado. |
| **`TrayectoCancelado`** | Sí (`error`, badge `Cancelado`) | Descendente (`Do5 → Sol4`) | `/mi-actividad?tab=reservas` | Pasajeros confirmados y cola (sin duplicados vía `.Distinct()`); en `/trayectos` dispara retirada con *fade-out* de `300 ms`, y en `/trayectos/:id` y `/mi-actividad` actualiza el estado a `Cancelado`. |
| **`PlazasActualizadas`** | No (silencioso) | — | — | Grupo `trayecto_{id}` (emitido en reservas, cancelaciones de reserva sin cola, `EditarTrayectoAsync` y `CancelarTrayectoAsync`); en `/trayectos` y `/trayectos/:id` ejecuta refresco silencioso (`GET /api/trayectos/{id}`) para traer `plazasTotales` y lanza pulso `.animate-seat-pulse`, o fija `Cancelado` / `0` (en `/trayectos` con *fade-out* de `300 ms`). |
| **`RecibirNotificacion`** | Ignorado intencionalmente | — | — | No se suscribe para evitar duplicados por `Task.WhenAll` en backend. Produce el *warning* inofensivo `No client method with the name 'recibirnotificacion' found.` *(silenciable con un handler vacío opcional)*. |

**Métodos cliente → servidor:** `UnirseATrayecto(trayectoId: number)` y `SalirDeTrayecto(trayectoId: number)`.

---

## 🎛️ Reglas de Negocio, Seguridad y Observaciones Técnicas
- **Sonido en alertas vs. toasts locales:** en la configuración base solo las llamadas `.live(...)` pasan `sound: true`. Para activar el *chime* también en toasts locales basta cambiar la guarda de `enqueue()` en `service.toast.ts` a `options?.sound !== false`.
- **Política de autoplay del navegador:** cada pestaña receptora requiere al menos una interacción (clic/tecla) previa para permitir reproducir audio automáticamente.
- **JWT en query string (`?access_token=...`):** es el mecanismo estándar de `@microsoft/signalr` porque las APIs nativas de WebSocket y SSE en navegadores no permiten añadir `Authorization: Bearer ...`. Recomendaciones de despliegue:
  - Usar siempre **`https://` / `wss://`** en producción (TLS cifra también la query string).
  - En backend (`JwtBearerEvents.OnMessageReceived` en `Program.cs`), leer `access_token` **únicamente** cuando la ruta comience por `/hubs/notificaciones`.
  - No registrar query strings completas en logs de producción ni compartir capturas o trazas de consola con el token real sin censurar.
- **Estado y mejoras menores opcionales de backend (seguimiento con David):**
  - **Ya implementado en `TrayectoService.cs`:** `CancelarTrayectoAsync` emite `NotificarPlazasActualizadasAsync(idTrayecto, 0, "Cancelado")` al grupo `trayecto_{id}` (además de `NotificarTrayectoCanceladoAsync` a confirmados y cola), y `EditarTrayectoAsync` recalcula `Estado` (`Activo` ↔ `Completo`) y emite `NotificarPlazasActualizadasAsync` cuando cambia `PlazasDisponibles` o `Estado`.
  - **Opcional — `PlazasTotales` en `PlazasActualizadas`:** el evento aún no incluye `PlazasTotales`, por lo que `/trayectos` y `/trayectos/:id` realizan un `GET /api/trayectos/{id}` silencioso para evitar descuadres temporales (`4 / 2` o `2 / 4`).
  - **Opcional — `PlazasDisponibles` en BD al cancelar:** `CancelarTrayectoAsync` emite `0` por SignalR pero no guarda `trayecto.PlazasDisponibles = 0` en base de datos; el frontend lo normaliza a `0` al recibir el evento y tras el `GET` silencioso en detalle.
  - **Opcional — subir plazas habiendo cola:** en `EditarTrayectoAsync`, incrementar `PlazasTotales` en un viaje `Completo` con alumnos en cola deja la plaza libre en `Activo` sin promocionar automáticamente al primero.
  - **Seguridad previa a despliegue (`Program.cs`):** `OnMessageReceived` sigue usando `path.StartsWithSegments("/hubs")`; conviene acotarlo a `/hubs/notificaciones`.
  - **`POST /api/trayectos/{id}/cola` (`Reservations.cs`):** no cambia plazas ni emite evento SignalR.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Conexión WebSocket al iniciar sesión | Abrir DevTools (`F12`) → **Network** → **`Socket`** y recargar/iniciar sesión | Aparece `notificaciones?id=...` con estado **`101`** y mensajes `UnirseATrayecto` en la pestaña *Messages*. |
| `NuevaReserva` + `PlazasActualizadas` | Ventana A (conductor) en `/trayectos` o `/trayectos/:id`; clic previo para audio; Ventana B reserva plaza | A oye tono ascendente, ve toast **«Nueva reserva»** (clic abre `/mi-actividad?tab=viajes`) y el contador baja con pulso `.animate-seat-pulse` sin recargar. |
| Edición de `PlazasTotales` en vivo | Ventana A mirando `/trayectos` o `/trayectos/:id`; conductor cambia plazas (`2 → 4` y `4 → 2` o `Completo ↔ Activo`) | A actualiza `plazasDisponibles / plazasTotales` y estado (`Activo` / `Completo`) con pulso `.animate-seat-pulse`, sin mostrar valores descuadrados (`4 / 2` ni `2 / 4`). |
| Entrada en cola FIFO | Con `0 / 1` plazas, Ventana C se une a la cola | C ve confirmación local (`#1`); A y B no reciben toast ni sonido. |
| `PromocionCola` | Ventana B cancela su reserva con C en cola mirando `/trayectos/:id` o `/mi-actividad` | C oye tono ascendente, recibe toast **«Plaza asignada»** y pasa a *Plaza confirmada* al instante. |
| Liberación de plaza sin cola | Cancelar la última reserva sin usuarios en cola | A ve subir las plazas con pulso visual, **sin toast ni sonido**. |
| `TrayectoCancelado` + `PlazasActualizadas` | Conductor cancela un trayecto teniendo pasajeros/cola y un observador logueado en `/trayectos` | Afectados oyen tono descendente, ven toast rojo **«Cancelado»** (clic lleva a `/mi-actividad?tab=reservas`) y estado `Cancelado` (`0` plazas, estilo `rose` en `/trayectos/:id`). El observador en `/trayectos` ve *fade-out* de `300 ms` y retirada de la tarjeta sin toast ni sonido. |
| Botón de silencio | Pulsar icono de altavoz en un toast en vivo | Guarda `rutatech_sound_muted = "true"` en `localStorage`; las siguientes alertas se muestran sin sonido hasta reactivarlo. |
| Reconexión automática | Parar API con `Ctrl + C` y levantarla en `< 47 s` con `dotnet run --no-build` sin recargar A | Consola muestra `1006` + reintentos a `0 / 2 / 5 / 10 s`; al volver la API se abre un nuevo socket `101`, re-envía `UnirseATrayecto` y vuelven a entrar reservas en vivo. |
| Build y suite Vitest | `npx ng build` y `npx ng test --watch=false` en `frontend/` | Build OK *(último dato previo al último commit: `660.41 kB`, solo warning de presupuesto; `16` `.spec.ts` / `37` tests — re-verificar y actualizar cifra si cambia)*. |