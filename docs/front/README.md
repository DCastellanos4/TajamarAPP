# 🎨 Documentación Frontend - TajamarAPP (RutaTech)

Documentación técnica del frontend de **TajamarAPP** (marca visible en la interfaz: **RutaTech**), una aplicación web en **Angular** y **Tailwind CSS v4** para la comunidad educativa de Tajamar enfocada en la gestión de eventos tecnológicos y movilidad compartida (trayectos diarios a clase y desplazamientos puntuales a eventos).

> Documentación generada a partir del código real presente en `frontend/`. La documentación del backend se encuentra en [docs/back/README.md](../back/README.md).

---

## 📑 Índice de Documentos (`FE-H`)

| Código | Documento | Estado | Descripción |
| :--- | :--- | :--- | :--- |
| **FE-H01** | [Setup, Arquitectura y Transversales](FE-H01_SETUP_ARQUITECTURA.md) | ✅ Completada | Stack Angular `NgModule` (14 componentes), Signals, Tailwind v4 dark mode, animaciones globales, entornos, rutas (incluida `/ranking`), `AuthGuard`, `authInterceptor`, `SKIP_TOKEN`, `ToastService` propio, `ToastContainerComponent`, `notification-sound.ts` y `ConfirmModalComponent`. |
| **FE-H02** | [Autenticación, Login y Navegación](FE-H02_AUTH_LOGIN_MENU.md) | ✅ Completada | `ServiceAuth` (persistencia en `sessionStorage` + `token` / `getToken()`), `ServiceLogin`, `LoginComponent` (`returnUrl`, errores y toggle de contraseña) y `MenuComponent` (breakpoint `lg:`, menú móvil híbrido, enlace `Ranking`, `Publicar` visible y centralizado, sesión y banner de onboarding). |
| **FE-H03** | [Perfil Extendido y Onboarding](FE-H03_PERFIL_ONBOARDING.md) | ✅ Completada | `ServicePerfil`, `PerfilApp` / `PerfilMeResponse`, `PerfilComponent` (onboarding, lectura, edición, validadores dinámicos de conductor, selector de marca con opción `"Otro"` y vitrina de medallas). |
| **FE-H04** | [Módulo de Trayectos (CRUD y Buscador)](FE-H04_MODULO_TRAYECTOS.md) | ✅ Completada | `ServiceTrayectos` (incluidos `mis-viajes` y `pasajeros`), DTOs y helpers (`Manana`, `getTurnoLabel`, `extractApiErrorCode`), listado paginado con sync en URL, refresco silencioso de `plazasTotales` y *fade-out* de cancelados (`/trayectos`), detalle con privacidad Bizum, pulso reactivo y `ConfirmModalComponent` (`/trayectos/:id`), `EventoSelectorComponent`, `ServiceTrayectoEventos`, segmented control, autocompletado y formulario crear/editar (`/trayectos/nuevo`, `/trayectos/:id/editar`). |
| **FE-H05** | [Reservas, Cola de Espera FIFO y Mi Actividad](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md) | ✅ Completada | `ServiceReservas`, modelos de reserva/pasajeros, `ConfirmModalComponent` (`danger`/`warning`/`info`), reserva/cola con modal de confirmación en `/trayectos/:id` y panel `/mi-actividad` con pestañas, histórico, desplegable de pasajeros y sincronización reactiva con SignalR. |
| **FE-H06** | [Notificaciones en Tiempo Real (SignalR), Toasts y Audio](FE-H06_SIGNALR_TOASTS.md) | ✅ Completada | `ServiceSignalR` (conexión automática por sesión, reconexión y re-suscripción con conteo de referencias), `ToastService` propio, `ToastContainerComponent` animado, chime Web Audio API silenciable (`localStorage`), pulso visual de plazas en vivo y retirada animada de viajes cancelados. |
| **FE-H07** | [Ranking con Podio y Vitrina de Medallas](FE-H07_RANKING_MEDALLAS.md) | ✅ Completada | `models/ranking.ts`, `ServiceRanking`, `RankingComponent` (`/ranking` con selector `?tipo=conductores\|pasajeros`, podio Oro/Plata/Bronce, avatares con fallback y tabla con scroll) y vitrina de medallas en `PerfilComponent` (`GET /api/medallas/me`). |

---

## 🧰 Stack Tecnológico Real (`frontend/package.json`)

| Tecnología / Librería | Versión (`package.json`) | Uso en el proyecto |
| :--- | :--- | :--- |
| **Angular** (`@angular/core`, `common`, `forms`, `router`, `platform-browser`) | `^22.2.0` | Framework SPA con arquitectura `NgModule` (`standalone: false`), `signal()`, `computed()` y `ReactiveFormsModule`. |
| **RxJS** | `~7.8.0` | Manejo reactivo de rutas/formularios, streams de eventos SignalR y conversión a promesas con `firstValueFrom`. |
| **Tailwind CSS** (`tailwindcss`, `@tailwindcss/postcss`) | `^4.1.12` | Sistema de estilos utility-first importado vía `@import 'tailwindcss';` en `frontend/src/styles.css`, junto a `@keyframes` propios para toasts y pulso de plazas. |
| **@microsoft/signalr** | *(instalado vía npm)* | Cliente WebSocket / SSE / Long Polling para `/hubs/notificaciones` con autenticación JWT y reconexión automática. |
| **Web Audio API** | Nativa del navegador | Síntesis de *chime* sutil para alertas en vivo sin ficheros `.mp3` (`utils/notification-sound.ts`). |
| **TypeScript** | `~6.0.2` | Tipado estricto (`noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `strictInjectionParameters`, `strictInputAccessModifiers`). |
| **Vitest & jsdom** | `^5.0.0` *(runtime `5.1.1`)* / `^30.0.0` | Tests unitarios ejecutados mediante `@angular/build:unit-test` (`ng test`). |
| **Prettier** | `^3.8.1` | Formateo (`printWidth: 100`, `singleQuote: true`, parser `angular` para `.html`). |

> **`ngx-yet-another-toast-library` fue desinstalada** y reemplazada completamente por `ToastService` (`services/service.toast.ts`) y `ToastContainerComponent` (`components/toast-container-component/`).

---

## 🚀 Cómo Levantar el Frontend en Local

Desde la carpeta `frontend/`:

```bash
# 1. Instalar dependencias
npm install

# 2. Servidor de desarrollo (usa environment.development.ts por fileReplacements)
npm start
# o: npx ng serve

# 3. Compilación de producción (salida en frontend/dist/tajamarAPP)
npx ng build

# 4. Ejecutar tests unitarios (Vitest)
npm test
# o una sola pasada sin watch:
npx ng test --watch=false
```

- **URL local habitual de desarrollo:** `http://localhost:4200/`
- **Backend esperado (`apiPropia`):** `http://localhost:5050/` (configurado en `frontend/src/environments/environment.ts` y `environment.development.ts`).
- **Hub SignalR derivado de `apiPropia`:** `ws://localhost:5050/hubs/notificaciones` (en producción debe ir sobre `https://` / `wss://`).
- **Último build verificado** *(previo a `FE-H07`; re-verificar con `npx ng build`)*: `660.41 kB` iniciales (`main`: `592.37 kB`, `styles`: `68.04 kB`) — *warning* por superar el presupuesto inicial de `500.00 kB` en `160.41 kB` (límite de error: `1 MB`).
- **Tests unitarios configurados** *(re-verificar cifra exacta con `npx ng test --watch=false`)*: `17` archivos `.spec.ts` / `40` tests en Vitest (`+1` archivo `ranking-component.spec.ts` con `2` tests y `+1` test en `perfil-component.spec.ts` respecto a los `16` / `37` previos).

---

## 📊 Estado Actual de Módulos

| Módulo / Funcionalidad | Estado real | Notas sobre el código actual |
| :--- | :--- | :--- |
| **Arquitectura base, HTTP Interceptor, Toasts propios y Modal reutilizable** | ✅ Implementado | `AppModule` (14 componentes), `AppRoutingModule`, `AuthGuard`, `authInterceptor`, `SKIP_TOKEN`, `ToastService`, `ToastContainerComponent`, `notification-sound.ts`, `ConfirmModalComponent` (`danger`, `warning`, `info`). |
| **Autenticación, Login y Menú** | ✅ Implementado | `ServiceAuth`, `ServiceLogin`, `LoginComponent`, `MenuComponent` (breakpoint `lg:`, menú desplegable móvil, enlace `Ranking` y CTA `Publicar` centralizado). *(Detalle: el enlace `/crear-usuario` en `login-component.html` apunta a una ruta no definida).* |
| **Perfil Extendido, Onboarding y Vitrina de Medallas** | ✅ Implementado | `ServicePerfil`, `PerfilComponent` (soporta perfil nuevo, lectura y edición con datos de vehículo, más vitrina de medallas vía `ServiceRanking`). |
| **Trayectos (Listado, Detalle, Crear, Editar, Borrar)** | ✅ Implementado | `ServiceTrayectos`, `TrayectosComponent` (badge de estado + contador único, refresco silencioso de `plazasTotales` y *fade-out* de 300 ms al cancelarse en vivo), `TrayectoDetalleComponent` (normalización a `0` y estilo `rose` en cancelaciones), `CrearTrayectosComponent` y `EventoSelectorComponent` + `ServiceTrayectoEventos`. |
| **Reservas y Cola de Espera FIFO** | ✅ Implementado | `ServiceReservas`, `models/reserva.ts`, acciones en `TrayectoDetalleComponent` (incluye manejo de errores `409` y modales de confirmación para reserva y cola) y gestión en `/mi-actividad`. |
| **Mi Actividad** (`/mi-actividad`, `mis-viajes`, `pasajeros`) | ✅ Implementado | `MiActividadComponent` con pestañas `?tab=reservas|viajes`, toggle Activas/Histórico, desplegable de pasajeros/cola con contacto rápido y refresco automático vía SignalR. |
| **Notificaciones SignalR (`/hubs/notificaciones`)** | ✅ Implementado | `ServiceSignalR`, conexión/desconexión automática en `App` (`effect()`), reconexión transparente, re-suscripción a grupos `trayecto_{id}`, toasts animados en vivo con sonido silenciable y pulso visual de plazas sin recargar. `TrayectoService.cs` ya emite `PlazasActualizadas` al cancelar o editar `PlazasTotales` (recalculando `Activo` ↔ `Completo`). *(Pendientes menores en backend: incluir `PlazasTotales` en `PlazasActualizadas`, poner `PlazasDisponibles = 0` en BD al cancelar y acotar `?access_token=` a `/hubs/notificaciones` en `Program.cs`).* |
| **Rankings y Medallas** (`/ranking`, vitrina en `/perfil`) | ✅ Implementado | `models/ranking.ts`, `ServiceRanking`, `RankingComponent` (podio Oro/Plata/Bronce, selector `Conductores`/`Pasajeros`, tabla con scroll e indicador si estás en el Top 10) y vitrina de medallas en `PerfilComponent`. *(Opcional en backend: endpoints `/api/ranking/*/me` si se desea mostrar la posición exacta para puestos `#11+`).* |
| **Home / Eventos** (`/`, `/crear-evento`) | ⏳ Pendiente / No implementado | `HomeComponent` y `CrearEventoComponent` solo contienen plantilla scaffold (`works!`). No existe consumo de `/api/eventos` fuera de `ServiceTrayectoEventos`. |
| **Valoraciones y Reseñas** | ⏳ Pendiente / No implementado | Solo se muestran los campos de media y total recibidos en `TrayectoResumenDto` y `TrayectoDetalleDto`. |
| **Alertas S.O.S.** | ⏳ Pendiente / No implementado | Sin implementación en el frontend. |

---

## 🗺️ Mapa Consolidado de Rutas (`app-routing-module.ts`)

| Ruta | Componente / Redirección | Protección | Estado UI |
| :--- | :--- | :--- | :--- |
| `/` (`""`) | `HomeComponent` | Pública | ⏳ Pendiente / No implementado (scaffold) |
| `/login` | `LoginComponent` | Pública | ✅ Implementado |
| `/trayectos` | `TrayectosComponent` | Pública *(escucha plazas en vivo si hay sesión)* | ✅ Implementado |
| `/trayectos/nuevo` | `CrearTrayectosComponent` (creación) | `AuthGuard` | ✅ Implementado |
| `/trayectos/:id` | `TrayectoDetalleComponent` | Pública *(acciones de reserva/cola/propietario y SignalR requieren sesión)* | ✅ Implementado |
| `/trayectos/:id/editar` | `CrearTrayectosComponent` (edición) | `AuthGuard` | ✅ Implementado |
| `/publicar` | Redirección → `/trayectos/nuevo` | — | ✅ Implementado (`pathMatch: 'full'`) |
| `/perfil` | `PerfilComponent` | `AuthGuard` | ✅ Implementado |
| `/mi-actividad` | `MiActividadComponent` *(soporta `?tab=reservas\|viajes`)* | `AuthGuard` | ✅ Implementado |
| `/ranking` | `RankingComponent` *(soporta `?tipo=conductores\|pasajeros`)* | Pública *(resalta al usuario autenticado si figura en el Top 10)* | ✅ Implementado |
| `/crear-evento` | `CrearEventoComponent` | `AuthGuard` | ⏳ Pendiente / No implementado (scaffold) |

> **Nota sobre enlaces existentes:** En `menu-component.html` el botón **Publicar** apunta a `/publicar` (redirigido a `/trayectos/nuevo`). En `login-component.html` existe un enlace a `/crear-usuario`, ruta que actualmente no existe en `AppRoutingModule`.

---

## 🌐 Resumen de Endpoints y Hub Consumidos por el Frontend

| Protocolo / Método | Endpoint | Servicio | Autenticación | Estado |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `ServiceLogin` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/perfil/me` | `ServicePerfil` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/perfil` | `ServicePerfil` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/trayectos` | `ServiceTrayectos` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/trayectos/calcular-coste` | `ServiceTrayectos` | `Bearer JWT` *(vía interceptor)* | ✅ Integrado |
| `GET` | `/api/trayectos/mis-viajes` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/trayectos/{id}/pasajeros` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/trayectos` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `PUT` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `DELETE` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/trayectos/{id}/reservar` | `ServiceReservas` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/trayectos/{id}/cola` | `ServiceReservas` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/reservas/mis-reservas` | `ServiceReservas` | `Bearer JWT` | ✅ Integrado |
| `DELETE` | `/api/reservas/{id}` | `ServiceReservas` | `Bearer JWT` | ✅ Integrado |
| `DELETE` | `/api/reservas/cola/{idCola}` | `ServiceReservas` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/ranking/conductores` | `ServiceRanking` | `Público` *(sin `SKIP_TOKEN` explícito)* | ✅ Integrado |
| `GET` | `/api/ranking/pasajeros` | `ServiceRanking` | `Público` *(sin `SKIP_TOKEN` explícito)* | ✅ Integrado |
| `GET` | `/api/medallas/me` | `ServiceRanking` | `Bearer JWT` | ✅ Integrado |
| `WS` / `SSE` / `LP` | `/hubs/notificaciones` | `ServiceSignalR` | `Bearer JWT` (`negotiate`) + `?access_token=` | ✅ Integrado |