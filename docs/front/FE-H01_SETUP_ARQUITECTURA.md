# ⚙️ FE-H01: Setup, Arquitectura Angular, Estilos y Capa Transversal

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Stack Principal:** Angular `^22.2.0` (`NgModule`), TypeScript `~6.0.2`, Tailwind CSS `^4.1.12`, SignalR `^11.0.0`, Vitest `^5.0.0`.
- **Objetivo:** Establecer la arquitectura base de **T-Llevo** en Angular (`NgModule`), el sistema visual editorial claro y animaciones con Tailwind CSS v4, configuración de entornos, protección de rutas con `AuthGuard`, inyección automática de JWT mediante `authInterceptor` + `SKIP_TOKEN`, sistema global propio de notificaciones flotantes (`ToastService` + `ToastContainerComponent` + Web Audio API), capa base de SignalR (`ServiceSignalR`) y modal reutilizable `ConfirmModalComponent`.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/package.json` | Dependencias (`@angular/* ^22.2.0`, `tailwindcss ^4.1.12`, `@microsoft/signalr ^11.0.0`, `vitest ^5.0.0`) y scripts (`start`, `build`, `test`). Sin `ngx-yet-another-toast-library`. |
| `frontend/angular.json` | Configura `standalone: false` en schematics, builder `@angular/build:application`, reemplazo de `environment.ts` en desarrollo y runner de tests. |
| `frontend/tsconfig.json` | Reglas estrictas de TypeScript (`~6.0.2`) y compilador Angular (`strictInjectionParameters`, `strictInputAccessModifiers`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`). |
| `frontend/src/styles.css` | Importación de Tailwind CSS v4 (`@import 'tailwindcss';`), tokens de diseño `@theme` (`--font-sans` Inter, `--color-tl-*`) y `@keyframes`/clases para toasts (`animate-toast-in`, `animate-toast-out`, `toast-progress-bar`) y pulso de plazas (`animate-seat-pulse`). |
| `frontend/src/index.html` | Documento HTML raíz con `lang="es"` y título `T-Llevo` (sin `data-bs-theme="dark"`). |
| `frontend/src/main.ts` | Arranque de la aplicación con `platformBrowser().bootstrapModule(AppModule)`. |
| `frontend/src/app/app-module.ts` | Declaración de los 20 componentes de la aplicación, importación de `BrowserModule`, `AppRoutingModule`, `ReactiveFormsModule` y registro de `provideBrowserGlobalErrorListeners()`, `provideHttpClient(withInterceptors([authInterceptor]))`, `ServiceLogin` y `AuthGuard`. |
| `frontend/src/app/app-routing-module.ts` | Definición de las 14 rutas públicas y protegidas con `AuthGuard` (`/trayectos/nuevo`, `/trayectos/:id/editar`, `/mi-actividad`, `/perfil`, `/crear-evento`, `/publicar`, `/alertas`). |
| `frontend/src/app/app.ts` / `app.html` / `app.spec.ts` | Componente raíz (`App`) con layout `<app-menu-component/>`, `<app-toast-container-component/>` y `<router-outlet/>`; conecta/desconecta `ServiceSignalR` reactivamente mediante `effect()` y `untracked()`. |
| `frontend/src/app/components/confirm-modal-component/` | Modal reutilizable (`variant: 'danger' \| 'warning' \| 'info'`, `infoItems`, bloqueo por `isLoading` y cierre con `Escape` / backdrop). |
| `frontend/src/app/components/toast-container-component/` | Contenedor global de toasts flotantes animados (`top-20 right-4 z-[100]`), pausa en `hover`, barra de progreso, navegación por clic y control de silencio. |
| `frontend/src/app/guards/auth-guard.ts` | `AuthGuard` (`CanActivate`) que exige `Token` en `sessionStorage`. |
| `frontend/src/app/interceptors/auth.interceptor.ts` | Interceptor funcional `HttpInterceptorFn` para adjuntar `Authorization: Bearer <jwt_token>`. |
| `frontend/src/app/services/service.toast.ts` | Servicio root de notificaciones (`signal()` de cola y sonido persistido en `localStorage`). |
| `frontend/src/app/services/service.signalr.ts` | Cliente SignalR root con reconexión automática, streams RxJS y suscripción por grupos `trayecto_{id}` con conteo de referencias. |
| `frontend/src/app/utils/notification-sound.ts` | Síntesis de *chime* con Web Audio API, desbloqueo en interacción del usuario y fallback silencioso. |
| `frontend/src/app/utils/token.context.ts` | Define `SKIP_TOKEN = new HttpContextToken<boolean>(() => false)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Utilidades compartidas: extracción de errores/códigos HTTP (con `404` parametrizable), formateo `es-ES`, badges de trayecto/reserva, `getTurnoLabel`, `diasSemana`, enlace de WhatsApp, `isoUtcToDateTimeLocalInput` y `getEventoFechaBadge`. |
| `frontend/src/environments/environment.ts` / `environment.development.ts` | URLs base de APIs (`apiPropia` y `apiAlumnos`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Arquitectura `NgModule` + Signals + Control Flow Moderno

Aunque la documentación histórica inicial mencionaba *Standalone Components*, el proyecto real está configurado en `angular.json` con `standalone: false`:

- **Declaración centralizada:** Los **20 componentes** se declaran de forma centralizada en `AppModule` (`frontend/src/app/app-module.ts`).
- **Control Flow nativo:** Las plantillas utilizan las directivas estructurales modernas de Angular (`@if`, `@else`, `@for (...) { ... }`).
- **Reactividad moderna:** El estado de componentes y servicios utiliza `signal()`, `computed()` y `effect()`, combinados con `inject()`, `ReactiveFormsModule` y `takeUntilDestroyed(this._destroyRef)` para cancelar suscripciones a observables (`router.events`, `valueChanges`, `paramMap`, `queryParamMap` y eventos SignalR).
- **Inyección de dependencias:** Los servicios de dominio y transversales (`ServiceAuth`, `ToastService`, `ServiceSignalR`, `ServicePerfil`, `ServiceTrayectos`, `ServiceReservas`, `ServiceRanking`, `ServiceAlertas`, `ServiceValoraciones`, `ServiceEventos`, `ServiceTrayectoEventos`) usan `providedIn: 'root'`, mientras que `ServiceLogin` y `AuthGuard` se proveen explícitamente en `AppModule`.

### 2. Estructura de Carpetas Actual (`frontend/src/app/`)

```text
src/app/
├── components/
│   ├── alerta-sos-modal-component/  # Modal global para solicitar rescate S.O.S.
│   ├── alertas-sos-component/       # Tablero /alertas de rescates activos y ayuda a compañeros
│   ├── confirm-modal-component/     # Modal reutilizable (danger, warning, info)
│   ├── coste-bizum-component/       # Desglose transparente de gastos y modal rápido de Bizum
│   ├── crear-evento-component/      # Formulario de creación y edición de eventos (/crear-evento)
│   ├── crear-trayectos-component/   # Formulario Crear / Editar trayecto (ruta y modo embebido)
│   ├── evento-detalle-component/    # Detalle de evento, asistentes y trayectos asociados (/eventos/:id)
│   ├── evento-selector-component/   # Selector visual de eventos para trayectos
│   ├── eventos-component/           # Catálogo público de eventos (/eventos)
│   ├── home-component/              # Página principal de aterrizaje (/)
│   ├── login-component/             # Login editorial split-screen (/login)
│   ├── menu-component/              # Navbar sticky T-Llevo + menú móvil + modal S.O.S. + banner onboarding
│   ├── mi-actividad-component/      # Panel personal: reservas, cola, viajes, rescates S.O.S. y valoraciones
│   ├── perfil-component/            # Onboarding, lectura, edición, vitrina de medallas y reseñas
│   ├── publicar-component/          # Selector unificado para publicar trayecto o evento (/publicar)
│   ├── ranking-component/           # Ranking con podio (Oro/Plata/Bronce) y tabla de clasificación
│   ├── toast-container-component/   # Contenedor global de toasts flotantes animados
│   ├── trayecto-detalle-component/  # Detalle de trayecto + reservas/cola + Bizum + plazas en vivo
│   └── trayectos-component/         # Listado buscador paginado + plazas en vivo
├── guards/
│   └── auth-guard.ts
├── interceptors/
│   ├── auth.interceptor.ts
│   └── auth.interceptor.spec.ts
├── models/
│   ├── alertas-sos.ts
│   ├── evento.ts
│   ├── loginResponse.ts
│   ├── notificacion.ts
│   ├── perfil.ts
│   ├── ranking.ts
│   ├── rescate-sos.ts
│   ├── reserva.ts
│   ├── trayecto.ts
│   ├── usuario.ts
│   ├── usuarioSession.ts
│   └── valoracion.ts
├── services/
│   ├── service.alertas.ts
│   ├── service.auth.ts (+ .spec.ts)
│   ├── service.eventos.ts
│   ├── service.login.ts
│   ├── service.perfil.ts (+ .spec.ts)
│   ├── service.ranking.ts
│   ├── service.reservas.ts
│   ├── service.signalr.ts
│   ├── service.toast.ts
│   ├── service.trayecto-eventos.ts
│   ├── service.trayectos.ts (+ .spec.ts)
│   └── service.valoraciones.ts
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

Ambos archivos (`environment.ts` y `environment.development.ts`) definen los endpoints base de la aplicación:

```typescript
export const environment = {
  apiAlumnos: 'https://apicharlasalumnostajamartesting.azurewebsites.net/',
  apiPropia: 'http://localhost:5050/',
};
```

> **Nota de implementación:** Todas las peticiones del frontend consumen `environment.apiPropia`. `ServiceSignalR` deriva la URL del hub a partir de `apiPropia` eliminando el sufijo `/api` (si existe) y añadiendo `/hubs/notificaciones`.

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

### 5. Identidad Visual Editorial T-Llevo (Tailwind CSS v4), Animaciones y Toasts

- **Tokens de tema (`frontend/src/styles.css`):** Definidos mediante la directiva `@theme` de Tailwind v4:
  - **Tipografía:** `--font-sans: 'Inter', ui-sans-serif, system-ui, ...`
  - **Superficie base:** `--color-tl-surface: #ffffff` (`bg-white`)
  - **Superficies secundarias / inputs:** `--color-tl-muted: #f3f3f3` y `--color-tl-muted-hover: #e8e8e8`
  - **Bordes estructurales:** `--color-tl-border: #e5e5e5` (`border-neutral-200`)
  - **Tinta principal y secundaria:** `--color-tl-ink: #000000` y `--color-tl-ink-secondary: #545454`
- **Acentos y estados semánticos:**
  - **Primario / Marca:** Negro puro (`bg-black text-white`) para acciones primarias y marca editorial.
  - **Alertas / Peligro:** `#c81e1e` con fondos `rose-50` y bordes `rose-200` para alertas S.O.S., errores y cierre de sesión.
  - **Éxito / Disponibilidad:** Paleta `emerald-*` para disponibilidad de plazas y confirmaciones.
  - **Advertencia / Espera:** Paleta `amber-*` para cola de espera y valoraciones.
- **Animaciones globales (`styles.css`):**
  - `animate-toast-in` (`toast-slide-in`, 260 ms)
  - `animate-toast-out` (`toast-slide-out`, 220 ms)
  - `toast-progress-bar` (`toast-progress`, pausada automáticamente al hacer hover en `.toast-card:hover .toast-progress-bar`)
  - `animate-seat-pulse` (`seat-pulse`, 900 ms) para resaltar visualmente cambios de plazas en tiempo real.
- **Sistema de Toasts propio:** Sustituye a `ngx-yet-another-toast-library` (eliminando `provideToastService(...)` y `data-bs-theme="dark"` en `index.html`). Documentación detallada en `FE-H06`.

---

## 🌐 Endpoints y Contratos Consumidos

Este bloque transversal no consume endpoints REST propios de negocio, pero provee la infraestructura crítica para el resto de módulos:

1. **Infraestructura HTTP común:** `authInterceptor` + `environment.apiPropia` + contexto `SKIP_TOKEN`.
2. **UI Compartida:** `ConfirmModalComponent` consumido en confirmaciones destructivas e informativas.
3. **Tiempo Real y Notificaciones:** `ToastService` + `ToastContainerComponent` y el enlace WebSocket en `ServiceSignalR` (ver `FE-H06`).

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **`AuthGuard` (`frontend/src/app/guards/auth-guard.ts`):**
  - Comprueba la existencia de `sessionStorage.getItem('Token')`.
  - Si existe, permite activar la ruta (`true`).
  - Si no existe, retorna un `UrlTree` hacia `/login` preservando la ruta solicitada en el parámetro de consulta `returnUrl` (`state.url`).
- **Compilación estricta (`tsconfig.json`):**
  - Debido a `noPropertyAccessFromIndexSignature: true`, el acceso a propiedades dinámicas de objetos de error HTTP (`error.error`) o del diccionario `datos` en `NotificacionDto` debe realizarse obligatoriamente mediante notación por corchetes (ej. `body['mensaje']`, `datos['trayectoId']`).
- **Tests unitarios (`Vitest v5.1.1`):**
  - En los archivos `.spec.ts` de componentes que consumen `RouterLink`, `ActivatedRoute` o servicios con `HttpClient`, es obligatorio importar `RouterModule` / `provideRouter([])` y mockear los servicios (sin referencias residuales a `provideToastService`).
- **Presupuestos de build (`angular.json`):**
  - Presupuesto de warning inicial: `500.00 kB` (error crítico en `1 MB`). Con los 20 componentes y `@microsoft/signalr ^11.0.0`, el bundle inicial pesa `865.17 kB` (`main`: `773.26 kB`, `styles`: `91.91 kB`), generando únicamente un warning controlado de `+365.17 kB`.

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-01: Arquitectura `NgModule` tradicional frente a *Standalone Components*
- **Contexto:** Aunque el ecosistema Angular moderno promueve *Standalone Components*, el proyecto base requería un punto centralizado de declaraciones y proveedores para gestionar 20 componentes y dependencias compartidas de forma explícita.
- **Decisión:** Configurar `standalone: false` en `angular.json` y centralizar las declaraciones en `AppModule`, combinándolo con características modernas de Angular 22 (`Signals`, `inject()`, `HttpInterceptorFn` y Control Flow `@if`/`@for`).
- **Consecuencias:** Facilita el control centralizado de dependencias y módulos en una aplicación de tamaño medio sin sacrificar la reactividad moderna de Signals.

### ADR-02: Implementación de Sistema de Toasts Propio + Web Audio API
- **Contexto:** La librería de terceros `ngx-yet-another-toast-library` generaba conflictos de estilos (forzando `data-bs-theme="dark"`) y carecía de control granular sobre la pausa en hover, navegación por clic y feedback auditivo.
- **Decisión:** Desarrollar `ToastService` (basado en `signal()`), `ToastContainerComponent` y `notification-sound.ts` (síntesis de sonido con Web Audio API y persistencia de silencio en `localStorage`).
- **Consecuencias:** Cero dependencias externas de UI para notificaciones, integración nativa con el diseño editorial claro de Tailwind CSS v4 y reducción de peso en el bundle.

### ADR-03: Uso de `HttpContextToken` (`SKIP_TOKEN`) en Interceptor Funcional
- **Contexto:** El frontend realiza peticiones públicas (login, búsqueda de trayectos) incluso cuando puede existir un token expirado o residual en `sessionStorage`.
- **Decisión:** Crear `SKIP_TOKEN = new HttpContextToken<boolean>(() => false)` para que los servicios marquen explícitamente las peticiones que deben omitir la cabecera `Authorization`.
- **Consecuencias:** Desacopla el interceptor de listas hardcodeadas de URLs públicas y evita errores `401 Unauthorized` innecesarios en endpoints públicos.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Acceso anónimo a ruta protegida** | Navegar a `/perfil`, `/mi-actividad`, `/trayectos/nuevo`, `/trayectos/10/editar`, `/crear-evento`, `/publicar` o `/alertas` sin sesión. | `AuthGuard` redirige a `/login?returnUrl=<ruta_solicitada>`. |
| **Petición pública con `SKIP_TOKEN`** | Ejecutar `buscarTrayectos` o `logIn` teniendo un token guardado en `sessionStorage`. | `authInterceptor` no adjunta la cabecera `Authorization`. |
| **Petición autenticada sin `SKIP_TOKEN`** | Llamar a `GET /api/perfil/me`, `GET /api/reservas/mis-reservas` o `POST /api/trayectos` con sesión activa. | `authInterceptor` adjunta `Authorization: Bearer <jwt_token>`. |
| **Declaración de `ConfirmModalComponent` y `ToastContainerComponent`** | Renderizar `/trayectos/:id`, `/mi-actividad` y provocar un toast. | El modal abre y cierra con clic fuera y `Escape` (bloqueado cuando `isLoading === true`); el toast aparece flotando en la esquina superior derecha con animación. |
| **Dependencias limpias** | Buscar `provideToastService` o `ngx-yet-another-toast-library` en `frontend/src/`. | Sin coincidencias; `@microsoft/signalr ^11.0.0` presente en `package.json`. |
| **Compilación y tests** | Ejecutar `npx ng build` y `npx ng test --watch=false` en `frontend/`. | Build generado en `frontend/dist/tajamarAPP` sin errores (`865.17 kB`, solo warning de presupuesto) y 24 archivos / 54 tests pasando en Vitest. |