# ⚙️ FE-H01: Setup, Arquitectura Angular, Estilos y Capa Transversal

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Establecer la arquitectura base de **RutaTech** en Angular `^22.2.0` (`NgModule`), estilos dark mode y animaciones con Tailwind CSS v4, configuración de entornos, protección de rutas con `AuthGuard`, inyección automática de JWT mediante `authInterceptor` + `SKIP_TOKEN`, sistema global propio de notificaciones flotantes (`ToastService` + `ToastContainerComponent` + Web Audio API), capa base de SignalR (`ServiceSignalR`) y modal reutilizable `ConfirmModalComponent`.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/package.json` | Dependencias (`@angular/* ^22.2.0`, `tailwindcss ^4.1.12`, `@microsoft/signalr`, `vitest ^5.0.0`) y scripts (`start`, `build`, `test`). Sin `ngx-yet-another-toast-library`. |
| `frontend/angular.json` | Configura `standalone: false` en schematics, builder `@angular/build:application`, reemplazo de `environment.ts` en desarrollo y runner de tests. |
| `frontend/tsconfig.json` | Reglas estrictas de TypeScript y compilador Angular (`strictInjectionParameters`, `strictInputAccessModifiers`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`). |
| `frontend/src/styles.css` | Importación de Tailwind CSS v4 (`@import 'tailwindcss';`) y `@keyframes`/clases para toasts (`animate-toast-in`, `animate-toast-out`, `toast-progress-bar`) y pulso de plazas (`animate-seat-pulse`). |
| `frontend/src/index.html` | Documento HTML raíz con `lang="es"` y título `TajamarAPP` (se eliminó `data-bs-theme="dark"` al retirar `ngx-yet-another-toast-library`). |
| `frontend/src/main.ts` | Arranque de la aplicación con `platformBrowser().bootstrapModule(AppModule)`. |
| `frontend/src/app/app-module.ts` | Declaración de los 14 componentes (incluidos `ConfirmModalComponent`, `ToastContainerComponent`, `EventoSelectorComponent` y `RankingComponent`), importación de `BrowserModule`, `AppRoutingModule`, `ReactiveFormsModule` y registro de `provideHttpClient(withInterceptors([authInterceptor]))`. |
| `frontend/src/app/app-routing-module.ts` | Definición de rutas públicas (incluyendo `/ranking`), protegidas con `AuthGuard` (`/perfil`, `/mi-actividad`, `/trayectos/nuevo`, `/trayectos/:id/editar`, `/crear-evento`) y redirección `/publicar` → `/trayectos/nuevo`. |
| `frontend/src/app/app.ts` / `app.html` / `app.spec.ts` | Componente raíz (`App`) con layout `<app-menu-component/>`, `<app-toast-container-component/>` y `<router-outlet/>`; conecta/desconecta `ServiceSignalR` reactivamente mediante `effect()` y `untracked()`. |
| `frontend/src/app/components/confirm-modal-component/` | Modal reutilizable dark mode (`variant: 'danger' \| 'warning' \| 'info'`, `infoItems`, bloqueo por `isLoading` y cierre con `Escape` / backdrop). |
| `frontend/src/app/components/toast-container-component/` | Contenedor global de toasts flotantes animados (`top-20 right-4 z-[100]`), pausa en `hover`, barra de progreso, navegación por clic y control de silencio. |
| `frontend/src/app/guards/auth-guard.ts` | `AuthGuard` (`CanActivate`) que exige `Token` en `sessionStorage`. |
| `frontend/src/app/interceptors/auth.interceptor.ts` | Interceptor funcional `HttpInterceptorFn` para adjuntar `Authorization: Bearer <jwt_token>`. |
| `frontend/src/app/services/service.toast.ts` | Servicio root de notificaciones (`signal()` de cola y sonido persistido en `localStorage`). |
| `frontend/src/app/services/service.signalr.ts` | Cliente SignalR root con reconexión automática, streams RxJS y suscripción por grupos `trayecto_{id}` con conteo de referencias. |
| `frontend/src/app/utils/notification-sound.ts` | Síntesis de *chime* con Web Audio API, desbloqueo en interacción del usuario y fallback silencioso. |
| `frontend/src/app/utils/token.context.ts` | Define `SKIP_TOKEN = new HttpContextToken<boolean>(() => false)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Utilidades compartidas: extracción de errores/códigos HTTP (con `404` parametrizable), formateo `es-ES`, badges de trayecto/reserva, `getTurnoLabel`, `diasSemana` y enlace de WhatsApp,`isoUtcToDateTimeLocalInput` y `getEventoFechaBadge`. |
| `frontend/src/environments/environment.ts` / `environment.development.ts` | URLs base de APIs (`apiPropia` y `apiAlumnos`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Arquitectura `NgModule` + Signals + Control Flow moderno + Service Ranking
Aunque la documentación histórica del repositorio (`README.md` y `docs/KANBAN_TASKS.md`) mencionaba *Standalone Components*, el proyecto real está configurado en `angular.json` con `standalone: false`:
- Todos los componentes se declaran en `AppModule` (`frontend/src/app/app-module.ts`).
- Las plantillas usan el control flow nativo de Angular (`@if`, `@else`, `@for (...) { ... }`).
- El estado reactivo de componentes y servicios utiliza `signal()`, `computed()` y `effect()`, combinados con `inject()`, `ReactiveFormsModule` y `takeUntilDestroyed(this._destroyRef)` para cancelar suscripciones a observables (`router.events`, `valueChanges`, `paramMap`, `queryParamMap` y eventos SignalR).
- Los servicios transversales (`ServiceAuth`, `ToastService`, `ServiceSignalR`) usan `providedIn: 'root'`, por lo que no requieren funciones `provide...` en `AppModule` ni en los `TestBed` de Vitest.

### 2. Estructura de carpetas actual (`frontend/src/app/`)
```text
src/app/
├── components/
│   ├── confirm-modal-component/     # Modal reutilizable (danger, warning, info)
│   ├── crear-evento-component/      # Scaffold (pendiente)
│   ├── crear-trayectos-component/   # Formulario Crear / Editar trayecto
│   ├── evento-selector-component/   # Selector visual de eventos (aislado para trayectos)
│   ├── home-component/              # Scaffold (pendiente)
│   ├── login-component/             # Login split-screen
│   ├── menu-component/              # Navbar sticky + menú movil + banner onboarding
│   ├── mi-actividad-component/      # Panel personal: reservas, cola, mis viajes y pasajeros
│   ├── perfil-component/            # Onboarding, lectura, edición de perfil y vitrina de medallas
│   ├── ranking-component/           # Ranking con podio (Oro/Plata/Bronce) y tabla de clasificación
│   ├── toast-container-component/   # Contenedor global de toasts flotantes animados
│   ├── trayecto-detalle-component/  # Detalle de trayecto + reservas/cola + plazas en vivo
│   └── trayectos-component/         # Listado buscador paginado + plazas en vivo
├── guards/
│   └── auth-guard.ts
├── interceptors/
│   ├── auth.interceptor.ts
│   └── auth.interceptor.spec.ts
├── models/
│   ├── loginResponse.ts
│   ├── notificacion.ts
│   ├── perfil.ts
│   ├── ranking.ts
│   ├── reserva.ts
│   ├── trayecto.ts
│   ├── usuario.ts
│   └── usuarioSession.ts
├── services/
│   ├── service.auth.ts (+ .spec.ts)
│   ├── service.login.ts
│   ├── service.perfil.ts (+ .spec.ts)
│   ├── service.ranking.ts
│   ├── service.reservas.ts
│   ├── service.signalr.ts
│   ├── service.toast.ts
│   ├── service.trayecto-eventos.ts # Lectura mínima de GET /api/eventos para el selector (pendiente de acoplar a Eventos)
│   └── service.trayectos.ts (+ .spec.ts)
├── utils/
│   ├── notification-sound.ts
│   ├── token.context.ts
│   └── trayecto.helpers.ts
├── app.html
├── app.spec.ts
├── app.ts
├── app-module.ts
└── app-routing-module.ts
```

### 3. Entornos (`environments/`)
Ambos archivos (`environment.ts` y `environment.development.ts`) definen actualmente los mismos endpoints base:
```typescript
export const environment = {
  apiAlumnos: '[https://apicharlasalumnostajamartesting.azurewebsites.net/](https://apicharlasalumnostajamartesting.azurewebsites.net/)',
  apiPropia: 'http://localhost:5050/',
};
```
*(Nota: `ServiceLogin` declara `urlAlumnos = environment.apiAlumnos`, aunque todas las peticiones actuales del frontend consumen `environment.apiPropia`. `ServiceSignalR` deriva la URL del hub a partir de `apiPropia` eliminando el sufijo `/api` si existe y añadiendo `/hubs/notificaciones`).*

### 4. Flujo HTTP: `authInterceptor` + `SKIP_TOKEN`
El interceptor funcional `authInterceptor` se registra globalmente en `AppModule` mediante `provideHttpClient(withInterceptors([authInterceptor]))`:

```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_TOKEN)) {
    return next(req);
  }

  const token = sessionStorage.getItem('Token');
  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    })
  );
};
```

```mermaid
flowchart LR
  A["Petición HttpClient"] --> B{"SKIP_TOKEN == true?"}
  B -- "Sí" --> E["Enviar sin cabecera Authorization"]
  B -- "No" --> C{"¿Existe 'Token' en sessionStorage?"}
  C -- "No" --> E
  C -- "Sí" --> D["Clonar petición con Authorization: Bearer <jwt_token>"]
  D --> F["Backend API"]
  E --> F
```

### 5. Identidad Visual (Tailwind CSS v4 Dark Mode), Animaciones y Toasts
- **Paleta base:** fondo principal `bg-[#0b0f19]`, tarjetas `bg-[#111827]/80` o `/85` con `backdrop-blur-md`, bordes `border-slate-800/80`, texto principal blanco y secundarios `text-slate-300` / `text-slate-400`.
- **Acentos:** degradado principal `from-indigo-500 to-purple-600`, detalles cálidos `orange-500` / `orange-400`, estados semánticos `emerald-*` (disponible/confirmada/éxito), `indigo-*` (modal informativo/cola informativa/info en vivo), `amber-*` (completo/en espera/advertencia/valoración) y `rose-*` (error/cancelado/eliminar).
- **Animaciones globales (`styles.css`):** `animate-toast-in` (260 ms), `animate-toast-out` (220 ms), `toast-progress-bar` (pausada en `.toast-card:hover`) y `animate-seat-pulse` (900 ms) para resaltar cambios de plazas en tiempo real.
- **Toasts globales propios:** sustituyen a `ngx-yet-another-toast-library` (sin `provideToastService(...)` ni `data-bs-theme="dark"` en `index.html`). Documentación completa en [FE-H06](FE-H06_SIGNALR_NOTIFICACIONES_TOASTS.md).

---

## 🌐 Endpoints y Contratos Consumidos
Este bloque transversal no consume endpoints REST propios, pero provee:
- La infraestructura HTTP común (`authInterceptor` + `environment.apiPropia`).
- El componente compartido `ConfirmModalComponent` consumido por `TrayectoDetalleComponent` y `MiActividadComponent`.
- El sistema de alertas `ToastService` + `ToastContainerComponent` y el enlace WebSocket en `ServiceSignalR` (ver [FE-H06](FE-H06_SIGNALR_NOTIFICACIONES_TOASTS.md)).

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **`AuthGuard` (`frontend/src/app/guards/auth-guard.ts`):**
  - Comprueba `sessionStorage.getItem('Token')`.
  - Si existe, permite activar la ruta (`true`).
  - Si no existe, retorna un `UrlTree` hacia `/login` preservando la ruta solicitada en el query param `returnUrl` (`state.url`).
- **Compilación estricta (`tsconfig.json`):**
  - El acceso a propiedades dinámicas de objetos de error HTTP (`error.error`) o del diccionario `datos` en `NotificacionDto` debe realizarse con notación por corchetes (`body['mensaje']`, `datos['trayectoId']`) debido a `noPropertyAccessFromIndexSignature: true`.
- **Tests unitarios (`Vitest 5.1.1`):**
  - En los `.spec.ts` de componentes que consumen `RouterLink`, `ActivatedRoute`, `ServiceTrayectos`, `ServiceReservas`, `ServiceSignalR` o `ServiceRanking`, es necesario importar `RouterModule` / `provideRouter([])` y mockear los servicios (y eliminar cualquier referencia a `provideToastService`).
- **Presupuestos de build (`angular.json`):**
  - Presupuesto de warning inicial: `500 kB` (error en `1 MB`). Tras incorporar `@microsoft/signalr` y los nuevos componentes, el build actual pesa **`660.41 kB`** (`main`: `592.37 kB`, `styles`: `68.04 kB`), generando únicamente un *warning* de `+160.41 kB`.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Acceso anónimo a ruta protegida | Navegar a `/perfil`, `/mi-actividad`, `/trayectos/nuevo` o `/trayectos/10/editar` sin sesión | `AuthGuard` redirige a `/login?returnUrl=<ruta_solicitada>`. |
| Petición pública con `SKIP_TOKEN` | Ejecutar `buscarTrayectos` o `logIn` teniendo un token guardado | `authInterceptor` no adjunta la cabecera `Authorization`. |
| Petición autenticada sin `SKIP_TOKEN` | Llamar a `GET /api/perfil/me`, `GET /api/reservas/mis-reservas` o `POST /api/trayectos` con sesión activa | `authInterceptor` adjunta `Authorization: Bearer <jwt_token>`. |
| Declaración de `ConfirmModalComponent` y `ToastContainerComponent` | Renderizar `/trayectos/:id`, `/mi-actividad` y provocar un toast | El modal abre y cierra con clic fuera y `Escape` (bloqueado cuando `isLoading === true`); el toast aparece flotando en la esquina superior derecha con animación. |
| Dependencias limpias | Buscar `provideToastService` o `ngx-yet-another-toast-library` en `frontend/src/` | Sin coincidencias; solo `@microsoft/signalr` presente en `package.json`. |
| Compilación y tests | Ejecutar `npx ng build` y `npx ng test --watch=false` en `frontend/` | Build generado en `frontend/dist/tajamarAPP` sin errores (solo warning de `660.41 kB`) y las 16 suites / 37 tests configurados en Vitest. |