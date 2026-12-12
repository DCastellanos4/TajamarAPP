# ⚙️ FE-H01: Setup, Arquitectura Angular, Estilos y Capa Transversal

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Establecer la arquitectura base de **RutaTech** en Angular `^22.2.0` (`NgModule`), estilos dark mode con Tailwind CSS v4, configuración de entornos, protección de rutas con `AuthGuard`, inyección automática de JWT mediante `authInterceptor` + `SKIP_TOKEN`, sistema global de notificaciones con `ToastService` y modal reutilizable `ConfirmModalComponent`.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/package.json` | Dependencias (`@angular/* ^22.2.0`, `tailwindcss ^4.1.12`, `ngx-yet-another-toast-library ^22.1.0`, `vitest ^5.0.0`) y scripts (`start`, `build`, `test`). |
| `frontend/angular.json` | Configura `standalone: false` en schematics, builder `@angular/build:application`, reemplazo de `environment.ts` en desarrollo y runner de tests. |
| `frontend/tsconfig.json` | Reglas estrictas de TypeScript y compilador Angular (`strictInjectionParameters`, `strictInputAccessModifiers`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`). |
| `frontend/src/styles.css` | Importación de Tailwind CSS v4 mediante `@import 'tailwindcss';`. |
| `frontend/src/index.html` | Documento HTML raíz con `lang="es"` y `data-bs-theme="dark"` para adaptar la paleta de los toasts. |
| `frontend/src/main.ts` | Arranque de la aplicación con `platformBrowser().bootstrapModule(AppModule)`. |
| `frontend/src/app/app-module.ts` | Declaración de componentes (incluido `ConfirmModalComponent`), importación de `BrowserModule`, `AppRoutingModule`, `ReactiveFormsModule` y registro de `provideHttpClient(withInterceptors([authInterceptor]))` y `provideToastService(...)`. |
| `frontend/src/app/app-routing-module.ts` | Definición de rutas públicas, protegidas con `AuthGuard` (`/perfil`, `/mi-actividad`, `/trayectos/nuevo`, `/trayectos/:id/editar`, `/crear-evento`) y redirección `/publicar` → `/trayectos/nuevo`. |
| `frontend/src/app/app.ts` / `app.html` | Componente raíz (`App`) con layout `<app-menu-component/>` y `<router-outlet/>`. |
| `frontend/src/app/components/confirm-modal-component/` | Modal reutilizable dark mode (`variant: 'danger' \| 'warning' \| 'info'`, `infoItems`, bloqueo por `isLoading` y cierre con `Escape` / backdrop). |
| `frontend/src/app/guards/auth-guard.ts` | `AuthGuard` (`CanActivate`) que exige `Token` en `sessionStorage`. |
| `frontend/src/app/interceptors/auth.interceptor.ts` | Interceptor funcional `HttpInterceptorFn` para adjuntar `Authorization: Bearer <jwt_token>`. |
| `frontend/src/app/utils/token.context.ts` | Define `SKIP_TOKEN = new HttpContextToken<boolean>(() => false)`. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Utilidades compartidas: extracción de errores/códigos HTTP (con `404` parametrizable), formateo `es-ES`, badges de trayecto/reserva, `getTurnoLabel`, `diasSemana` y enlace de WhatsApp. |
| `frontend/src/environments/environment.ts` / `environment.development.ts` | URLs base de APIs (`apiPropia` y `apiAlumnos`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Arquitectura `NgModule` + Signals + Control Flow moderno
Aunque la documentación histórica del repositorio (`README.md` y `docs/KANBAN_TASKS.md`) mencionaba *Standalone Components*, el proyecto real está configurado en `angular.json` con `standalone: false`:
- Todos los componentes se declaran en `AppModule` (`frontend/src/app/app-module.ts`).
- Las plantillas usan el control flow nativo de Angular (`@if`, `@else`, `@for (...) { ... }`).
- El estado reactivo de componentes y servicios utiliza `signal()` y `computed()`, combinados con `inject()`, `ReactiveFormsModule` y `takeUntilDestroyed(this._destroyRef)` para cancelar suscripciones a observables (`valueChanges`, `paramMap`, `queryParamMap`).

### 2. Estructura de carpetas actual (`frontend/src/app/`)
```text
src/app/
├── components/
│   ├── confirm-modal-component/    # Modal reutilizable (danger, warning, info)
│   ├── crear-evento-component/     # Scaffold (pendiente)
│   ├── crear-trayectos-component/  # Formulario Crear / Editar trayecto
│   ├── home-component/             # Scaffold (pendiente)
│   ├── login-component/            # Login split-screen
│   ├── menu-component/             # Navbar sticky + banner onboarding
│   ├── mi-actividad-component/     # Panel personal: reservas, cola, mis viajes y pasajeros
│   ├── perfil-component/           # Onboarding, lectura y edición de perfil
│   ├── trayecto-detalle-component/ # Detalle de trayecto + reservas/cola + modal reutilizable
│   └── trayectos-component/        # Listado buscador paginado
├── guards/
│   └── auth-guard.ts
├── interceptors/
│   ├── auth.interceptor.ts
│   └── auth.interceptor.spec.ts
├── models/
│   ├── loginResponse.ts
│   ├── perfil.ts
│   ├── reserva.ts
│   ├── trayecto.ts
│   ├── usuario.ts
│   └── usuarioSession.ts
├── services/
│   ├── service.auth.ts (+ .spec.ts)
│   ├── service.login.ts
│   ├── service.perfil.ts (+ .spec.ts)
│   ├── service.reservas.ts
│   └── service.trayectos.ts (+ .spec.ts)
└── utils/
    ├── token.context.ts
    └── trayecto.helpers.ts
```

### 3. Entornos (`environments/`)
Ambos archivos (`environment.ts` y `environment.development.ts`) definen actualmente los mismos endpoints base:
```typescript
export const environment = {
  apiAlumnos: '[https://apicharlasalumnostajamartesting.azurewebsites.net/](https://apicharlasalumnostajamartesting.azurewebsites.net/)',
  apiPropia: 'http://localhost:5050/',
};
```
*(Nota: `ServiceLogin` declara `urlAlumnos = environment.apiAlumnos`, aunque todas las peticiones actuales del frontend consumen `environment.apiPropia`).*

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

### 5. Identidad Visual (Tailwind CSS v4 Dark Mode) y Toasts
- **Paleta base:** fondo principal `bg-[#0b0f19]`, tarjetas `bg-[#111827]/80` o `/85` con `backdrop-blur-md`, bordes `border-slate-800/80`, texto principal blanco y secundarios `text-slate-300` / `text-slate-400`.
- **Acentos:** degradado principal `from-indigo-500 to-purple-600`, detalles cálidos `orange-500` / `orange-400`, estados semánticos `emerald-*` (disponible/confirmada/éxito), `indigo-*` (modal informativo/cola informativa), `amber-*` (completo/en espera/advertencia/valoración) y `rose-*` (error/cancelado/eliminar).
- **Toasts globales (`AppModule`):** configurados con `provideToastService({ position: 'top-right', offsetY: '5rem', defaultOptions: { duration: 4000, progressBar: true } })` y `data-bs-theme="dark"` en `index.html`.

---

## 🌐 Endpoints y Contratos Consumidos
Este bloque transversal no consume endpoints propios, pero provee la infraestructura HTTP común para el resto de módulos (`authInterceptor` + `environment.apiPropia`) y el componente compartido `ConfirmModalComponent` consumido por `TrayectoDetalleComponent` y `MiActividadComponent`.

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **`AuthGuard` (`frontend/src/app/guards/auth-guard.ts`):**
  - Comprueba `sessionStorage.getItem('Token')`.
  - Si existe, permite activar la ruta (`true`).
  - Si no existe, retorna un `UrlTree` hacia `/login` preservando la ruta solicitada en el query param `returnUrl` (`state.url`).
- **Compilación estricta (`tsconfig.json`):**
  - El acceso a propiedades dinámicas de objetos de error HTTP (`error.error`) debe realizarse con notación por corchetes (`body['mensaje']`, `body['code']`) debido a `noPropertyAccessFromIndexSignature: true`.
- **Presupuestos de build (`angular.json`):**
  - El presupuesto de warning inicial está fijado en `500kB` (error en `1MB`). Con el módulo de Trayectos (`FE-H04`) ya superaba ligeramente el aviso (`536.11 kB`); tras añadir `FE-H05`, conviene recalcular el peso exacto con `npx ng build`.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Acceso anónimo a ruta protegida | Navegar a `/perfil`, `/mi-actividad`, `/trayectos/nuevo` o `/trayectos/10/editar` sin sesión | `AuthGuard` redirige a `/login?returnUrl=<ruta_solicitada>`. |
| Petición pública con `SKIP_TOKEN` | Ejecutar `buscarTrayectos` o `logIn` teniendo un token guardado | `authInterceptor` no adjunta la cabecera `Authorization`. |
| Petición autenticada sin `SKIP_TOKEN` | Llamar a `GET /api/perfil/me`, `GET /api/reservas/mis-reservas` o `POST /api/trayectos` con sesión activa | `authInterceptor` adjunta `Authorization: Bearer <jwt_token>`. |
| Declaración de `ConfirmModalComponent` | Renderizar `/trayectos/:id` y `/mi-actividad` | El modal abre y cierra correctamente con clic fuera y `Escape` (bloqueado cuando `isLoading === true`). |
| Compilación del proyecto | Ejecutar `npx ng build` en `frontend/` | Generación correcta del bundle en `frontend/dist/tajamarAPP` sin errores de TypeScript. |