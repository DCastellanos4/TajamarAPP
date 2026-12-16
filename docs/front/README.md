# 🎨 Documentación Frontend - TajamarAPP (T-Llevo)

Documentación técnica del frontend de **TajamarAPP** (identidad visible en la interfaz: **T-Llevo**), una aplicación web en **Angular** y **Tailwind CSS v4** para la comunidad educativa de Tajamar enfocada en la gestión de eventos, movilidad compartida (trayectos diarios y desplazamientos a eventos), alertas S.O.S. y reputación de conductores.

> Documentación generada y contrastada directamente con el código real en `frontend/` (`20` componentes en `AppModule` y `14` rutas en `AppRoutingModule`). La documentación del backend se encuentra en [docs/back/README.md](../back/README.md).

---

## 📑 Índice de Documentos (`FE-H`)

| Código | Documento | Estado | Descripción |
| :--- | :--- | :--- | :--- |
| **FE-H01** | [Setup, Arquitectura y Transversales](FE-H01_SETUP_ARQUITECTURA.md) | ✅ Completada | Stack Angular `NgModule` (`20` componentes), Signals, sistema visual editorial claro en Tailwind CSS v4, animaciones globales, entornos, `14` rutas, `AuthGuard`, `authInterceptor`, `SKIP_TOKEN`, `ToastService` propio, `ToastContainerComponent`, `notification-sound.ts` y `ConfirmModalComponent`. |
| **FE-H02** | [Autenticación, Login y Navegación](FE-H02_AUTH_LOGIN_MENU.md) | ✅ Completada | `ServiceAuth` (`sessionStorage` + `token`/`getToken()`), `ServiceLogin`, `LoginComponent` split-screen editorial **T-Llevo** (sin `/crear-usuario`), `MenuComponent` (breakpoint `lg:`, menú móvil con backdrop externo, CTA `/publicar`, botón **Solicitar rescate** con `<app-alerta-sos-modal>` y franja negra de onboarding). |
| **FE-H03** | [Perfil Extendido, Onboarding, Medallas y Valoraciones](FE-H03_PERFIL_ONBOARDING.md) | ✅ Completada | `ServicePerfil`, `ServiceValoraciones`, `PerfilComponent` en diseño editorial claro (onboarding, lectura, edición con validadores de vehículo y marca `"Otro"`, vitrina monocroma de medallas y pestaña `Opiniones` con media y reseñas recibidas). |
| **FE-H04** | [Módulo de Trayectos (CRUD, Costes Bizum y Buscador)](FE-H04_MODULO_TRAYECTOS.md) | ✅ Completada | `ServiceTrayectos`, `ServiceTrayectoEventos`, listado paginado sincronizado con URL (`/trayectos`), detalle editorial claro con `CosteBizumComponent` y opiniones (`/trayectos/:id`), `EventoSelectorComponent` y formulario dual con modo `embedded` (`/trayectos/nuevo`, `/trayectos/:id/editar` y `/publicar`). |
| **FE-H05** | [Reservas, Cola de Espera FIFO y Mi Actividad](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md) | ✅ Completada | `ServiceReservas`, `ConfirmModalComponent`, reserva/cola en `/trayectos/:id` y `/mi-actividad` editorial claro con pestañas, badges `SOS · Rescate` (`esRescateSOS` / `tieneRescateSOS`), modal para valorar conductores, desplegable de pasajeros y sincronización SignalR. |
| **FE-H06** | [Notificaciones en Tiempo Real (SignalR), Toasts y Audio](FE-H06_SIGNALR_TOASTS.md) | ✅ Completada | `ServiceSignalR` (conexión por sesión, reconexión y conteo de referencias por grupo `trayecto_{id}`), `ToastService` propio, `ToastContainerComponent` animado, chime Web Audio API silenciable, pulso `.animate-seat-pulse` y *fade-out* de cancelados. |
| **FE-H07** | [Ranking con Podio y Vitrina de Medallas](FE-H07_RANKING_MEDALLAS.md) | ✅ Completada | `models/ranking.ts`, `ServiceRanking`, `RankingComponent` (`/ranking?tipo=conductores\|pasajeros` con podio Oro/Plata/Bronce y tabla con scroll) y vitrina de medallas en `PerfilComponent` (`GET api/medallas/me`). |
| **FE-H08** | [Alertas S.O.S. y Rescate de Compañeros](FE-H08_ALERTAS_SOS.md) | ✅ Completada | `models/alertas-sos.ts`, `models/rescate-sos.ts`, `ServiceAlertas`, modal global `AlertaSosModalComponent` (`+30 min` / `+45 min` / `+1 h`) y tablero `/alertas` (`AlertasSosComponent`) con cruce de trayectos compatibles, SignalR y bloqueo concurrente de rescate. |
| **FE-H09** | [Valoraciones y Reseñas de Conductores](FE-H09_VALORACIONES_RESENAS.md) | ✅ Completada | `models/valoracion.ts`, `ServiceValoraciones`, detección de viajes ya valorados y envío de reseñas desde `/mi-actividad`, más cálculo defensivo de media, desglose `5★..1★` y listado de comentarios en `/perfil`. |
| **FE-H10** | [Home, Catálogo de Eventos y Hub de Publicación](FE-H10_HOME_EVENTOS_PUBLICAR.md) | ✅ Completada | `models/evento.ts`, `ServiceEventos`, landing `/` (`HomeComponent`), catálogo `/eventos` (`EventosComponent`), detalle e inscripción con coches disponibles (`/eventos/:id`), creación con vista previa en vivo (`/crear-evento`) y hub `/publicar` (`PublicarComponent`). |

---

## 🧰 Stack Tecnológico Real (`frontend/package.json`)

| Tecnología / Librería | Versión (`package.json`) | Uso en el proyecto |
| :--- | :--- | :--- |
| **Angular** (`@angular/core`, `common`, `forms`, `router`, `platform-browser`) | `^22.2.0` | Framework SPA con arquitectura `NgModule` (`standalone: false`), `signal()`, `computed()`, `effect()`, `input()` y Control Flow `@if`/`@for`/`@switch`. |
| **RxJS** | `~7.8.0` | Manejo reactivo de rutas/formularios, streams de eventos SignalR y conversión a promesas con `firstValueFrom`. |
| **Tailwind CSS** (`tailwindcss`, `@tailwindcss/postcss`) | `^4.1.12` | Sistema de estilos utility-first importado vía `@import 'tailwindcss';` en `frontend/src/styles.css`, tokens `@theme` (`--font-sans`, `--color-tl-*`) y `@keyframes` propios. |
| **@microsoft/signalr** | `^11.0.0` | Cliente WebSocket / SSE / Long Polling para `/hubs/notificaciones` con autenticación JWT y reconexión automática. |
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
- **Build de producción (`npx ng build`):** `865.17 kB` iniciales (`main`: `773.26 kB`, `styles`: `91.91 kB`) — *warning* controlado por superar el presupuesto inicial de `500.00 kB` en `+365.17 kB` (límite de error: `1 MB`), sin errores de compilación.
- **Suite de tests unitarios (`npx ng test --watch=false`):** `24` archivos `.spec.ts` / `54` tests pasando en Vitest.

---

## 📊 Estado Actual de Módulos (100 % Completado)

| Módulo / Funcionalidad | Estado real | Notas sobre el código actual |
| :--- | :--- | :--- |
| **Arquitectura base, Interceptor, Toasts y Modal reutilizable** | ✅ Implementado | `AppModule` (`20` componentes declarados), `AppRoutingModule` (`14` rutas), `AuthGuard`, `authInterceptor`, `SKIP_TOKEN`, `ToastService`, `ToastContainerComponent`, `notification-sound.ts` y `ConfirmModalComponent`. |
| **Autenticación, Login y Navegación** | ✅ Implementado | `ServiceAuth`, `ServiceLogin`, `LoginComponent` (identidad editorial **T-Llevo**, sin `/crear-usuario`), `MenuComponent` (breakpoint `lg:`, menú móvil con backdrop externo, CTA `/publicar`, **Solicitar rescate** con `<app-alerta-sos-modal>` y franja de onboarding). |
| **Perfil Extendido, Onboarding y Medallas** | ✅ Implementado | `ServicePerfil`, `PerfilComponent` en diseño editorial claro (onboarding, lectura, edición con vehículo y marca `"Otro"`, vitrina monocroma de medallas y pestaña `Opiniones`). |
| **Trayectos (Listado, Detalle, Coste Bizum, CRUD)** | ✅ Implementado | `ServiceTrayectos`, `TrayectosComponent`, `TrayectoDetalleComponent` (con `CosteBizumComponent` y opiniones del conductor), `CrearTrayectosComponent` (ruta y modo `embedded`), `EventoSelectorComponent` y `ServiceTrayectoEventos`. |
| **Reservas, Cola FIFO y Mi Actividad** | ✅ Implementado | `ServiceReservas`, `TrayectoDetalleComponent` y `MiActividadComponent` editorial claro (`?tab=reservas\|viajes`, Activas/Histórico, badges `SOS · Rescate`, valoración de conductores, pasajeros/cola y SignalR). |
| **Notificaciones SignalR (`/hubs/notificaciones`)** | ✅ Implementado | `ServiceSignalR`, conexión/desconexión automática en `App`, reconexión transparente, grupos `trayecto_{id}`, toasts animados, Web Audio API, `.animate-seat-pulse` y retirada animada de cancelados. |
| **Rankings y Medallas** | ✅ Implementado | `ServiceRanking`, `RankingComponent` (`/ranking`) y vitrina de medallas en `PerfilComponent`. |
| **Alertas S.O.S. y Rescate** | ✅ Implementado | `ServiceAlertas`, `AlertaSosModalComponent` (atajos `+30 min`, `+45 min`, `+1 h`) y `AlertasSosComponent` (`/alertas` con cruce de `getMisViajes()`, SignalR y bloqueo de rescate concurrente). |
| **Valoraciones y Reseñas** | ✅ Implementado | `ServiceValoraciones`, envío de reseñas tras trayectos finalizados en `/mi-actividad` y visualización de media, desglose `5★..1★` y comentarios en `/perfil` y `/trayectos/:id`. |
| **Home, Eventos y Hub Publicar** | ✅ Implementado | `ServiceEventos`, `HomeComponent` (`/`), `EventosComponent` (`/eventos`), `EventoDetalleComponent` (`/eventos/:id` con asistencia y coches compatibles), `CrearEventoComponent` (`/crear-evento` con vista previa) y `PublicarComponent` (`/publicar`). |

---

## 🗺️ Mapa Consolidado de Rutas (`app-routing-module.ts`)

| # | Ruta | Componente | Protección | Estado UI |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/` (`""`) | `HomeComponent` | Pública | ✅ Implementado |
| 2 | `/eventos` | `EventosComponent` | Pública | ✅ Implementado |
| 3 | `/eventos/:id` | `EventoDetalleComponent` | Pública *(asistencia y publicación requieren sesión)* | ✅ Implementado |
| 4 | `/login` | `LoginComponent` | Pública | ✅ Implementado |
| 5 | `/trayectos` | `TrayectosComponent` | Pública *(escucha plazas en vivo si hay sesión)* | ✅ Implementado |
| 6 | `/trayectos/nuevo` | `CrearTrayectosComponent` (creación) | `AuthGuard` | ✅ Implementado |
| 7 | `/trayectos/:id/editar` | `CrearTrayectosComponent` (edición) | `AuthGuard` | ✅ Implementado |
| 8 | `/trayectos/:id` | `TrayectoDetalleComponent` | Pública *(reservas/cola/Bizum/propietario requieren sesión)* | ✅ Implementado |
| 9 | `/mi-actividad` | `MiActividadComponent` *(soporta `?tab=reservas\|viajes`)* | `AuthGuard` | ✅ Implementado |
| 10 | `/perfil` | `PerfilComponent` *(soporta `?completar=1`)* | `AuthGuard` | ✅ Implementado |
| 11 | `/crear-evento` | `CrearEventoComponent` | `AuthGuard` | ✅ Implementado |
| 12 | `/publicar` | `PublicarComponent` *(soporta `?tipo=evento`)* | `AuthGuard` | ✅ Implementado |
| 13 | `/ranking` | `RankingComponent` *(soporta `?tipo=conductores\|pasajeros`)* | Pública *(resalta al usuario si figura en el Top 10)* | ✅ Implementado |
| 14 | `/alertas` | `AlertasSosComponent` | `AuthGuard` | ✅ Implementado |

> **Nota sobre enlace en `HomeComponent`:** la tarjeta *Ayuda S.O.S.* en `home-component.html` enlaza actualmente a `/alertas-sos`, mientras que la ruta declarada en `AppRoutingModule` y `MenuComponent` es `/alertas`.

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
| `GET` | `/api/alertas/activas` | `ServiceAlertas` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/alertas/sos` | `ServiceAlertas` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/alertas/{alertaId}/rescatar` | `ServiceAlertas` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/valoraciones` | `ServiceValoraciones` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/conductores/{conductorUsuarioId}/resenas` | `ServiceValoraciones` | `Bearer JWT` *(vía interceptor)* | ✅ Integrado |
| `GET` | `/api/eventos` | `ServiceEventos` / `ServiceTrayectoEventos` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/eventos/{id}` | `ServiceEventos` | `Público / Bearer JWT opcional` *(vía interceptor)* | ✅ Integrado |
| `POST` | `/api/eventos` | `ServiceEventos` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/eventos/{id}/asistir` | `ServiceEventos` | `Bearer JWT` | ✅ Integrado |
| `DELETE` | `/api/eventos/{id}/asistir` | `ServiceEventos` | `Bearer JWT` | ✅ Integrado |
| `WS` / `SSE` / `LP` | `/hubs/notificaciones` | `ServiceSignalR` | `Bearer JWT` (`negotiate`) + `?access_token=` | ✅ Integrado |
