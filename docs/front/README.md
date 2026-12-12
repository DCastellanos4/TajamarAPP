# 🎨 Documentación Frontend - TajamarAPP (RutaTech)

Documentación técnica del frontend de **TajamarAPP** (marca visible en la interfaz: **RutaTech**), una aplicación web en **Angular** y **Tailwind CSS v4** para la comunidad educativa de Tajamar enfocada en la gestión de eventos tecnológicos y movilidad compartida (trayectos diarios a clase y desplazamientos puntuales a eventos).

> Documentación generada exclusivamente a partir del código real presente en `frontend/`. La documentación del backend se encuentra en [docs/back/README.md](../back/README.md).

---

## 📑 Índice de Documentos (`FE-H`)

| Código | Documento | Estado | Descripción |
| :--- | :--- | :--- | :--- |
| **FE-H01** | [Setup, Arquitectura y Transversales](FE-H01_SETUP_ARQUITECTURA.md) | ✅ Completada | Stack Angular `NgModule`, Signals, Tailwind v4 dark mode, entornos, rutas, `AuthGuard`, `authInterceptor`, `SKIP_TOKEN` y `ToastService`. |
| **FE-H02** | [Autenticación, Login y Navegación](FE-H02_AUTH_LOGIN_MENU.md) | ✅ Completada | `ServiceAuth` (persistencia en `sessionStorage`), `ServiceLogin`, `LoginComponent` (`returnUrl`, errores y toggle de contraseña) y `MenuComponent` (sesión y banner de onboarding). |
| **FE-H03** | [Perfil Extendido y Onboarding](FE-H03_PERFIL_ONBOARDING.md) | ✅ Completada | `ServicePerfil`, `PerfilApp` / `PerfilMeResponse`, `PerfilComponent` (onboarding, lectura, edición, validadores dinámicos de conductor y selector de marca con opción `"Otro"`). |
| **FE-H04** | [Módulo de Trayectos (CRUD y Buscador)](FE-H04_MODULO_TRAYECTOS.md) | ✅ Completada | `ServiceTrayectos`, DTOs y helpers, listado paginado con filtros y sync en URL (`/trayectos`), detalle con privacidad Bizum y modal de borrado (`/trayectos/:id`), y formulario crear/editar (`/trayectos/nuevo`, `/trayectos/:id/editar`). |

---

## 🧰 Stack Tecnológico Real (`frontend/package.json`)

| Tecnología / Librería | Versión (`package.json`) | Uso en el proyecto |
| :--- | :--- | :--- |
| **Angular** (`@angular/core`, `common`, `forms`, `router`, `platform-browser`) | `^22.2.0` | Framework SPA con arquitectura `NgModule` (`standalone: false`), `signal()`, `computed()` y `ReactiveFormsModule`. |
| **RxJS** | `~7.8.0` | Manejo reactivo de rutas/formularios y conversión a promesas con `firstValueFrom`. |
| **Tailwind CSS** (`tailwindcss`, `@tailwindcss/postcss`) | `^4.1.12` | Sistema de estilos utility-first importado vía `@import 'tailwindcss';` en `frontend/src/styles.css`. |
| **ngx-yet-another-toast-library** | `^22.1.0` | Notificaciones toast globales (`provideToastService` + `ToastService`) adaptadas con `data-bs-theme="dark"`. |
| **TypeScript** | `~6.0.2` | Tipado estricto (`noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `strictInjectionParameters`, `strictInputAccessModifiers`). |
| **Vitest & jsdom** | `^5.0.0` / `^30.0.0` | Tests unitarios ejecutados mediante `@angular/build:unit-test` (`ng test`). |
| **Prettier** | `^3.8.1` | Formateo (`printWidth: 100`, `singleQuote: true`, parser `angular` para `.html`). |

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
npm run build

# 4. Ejecutar tests unitarios (Vitest)
npm test
```

- **URL local habitual de desarrollo:** `http://localhost:4200/`
- **Backend esperado (`apiPropia`):** `http://localhost:5050/` (configurado en `frontend/src/environments/environment.ts` y `environment.development.ts`).

---

## 📊 Estado Actual de Módulos

| Módulo / Funcionalidad | Estado real | Notas sobre el código actual |
| :--- | :--- | :--- |
| **Arquitectura base, HTTP Interceptor & Toasts** | ✅ Implementado | `AppModule`, `AppRoutingModule`, `AuthGuard`, `authInterceptor`, `SKIP_TOKEN`, `ToastService`. |
| **Autenticación, Login y Menú** | ✅ Implementado | `ServiceAuth`, `ServiceLogin`, `LoginComponent`, `MenuComponent`. *(Detalle: el enlace `/crear-usuario` en `login-component.html` apunta a una ruta no definida).* |
| **Perfil Extendido y Onboarding** | ✅ Implementado | `ServicePerfil`, `PerfilComponent` (soporta perfil nuevo, lectura y edición con datos de vehículo). |
| **Trayectos (Listado, Detalle, Crear, Editar, Borrar)** | ✅ Implementado | `ServiceTrayectos`, `TrayectosComponent`, `TrayectoDetalleComponent`, `CrearTrayectosComponent`. |
| **Home / Eventos** (`/`, `/crear-evento`) | ⏳ Pendiente / No implementado | `HomeComponent` y `CrearEventoComponent` solo contienen plantilla scaffold (`works!`). No existe consumo de `/api/eventos`. |
| **Mi Actividad** (`/mi-actividad`, `mis-viajes`, `pasajeros`) | ⏳ Pendiente / No implementado | `MiActividadComponent` solo contiene plantilla scaffold (`works!`). |
| **Reservas y Cola de Espera FIFO** | ⏳ Pendiente / No implementado | Sin modelos, servicios ni vistas en `frontend/src/app/`. |
| **Valoraciones y Reseñas** | ⏳ Pendiente / No implementado | Solo se muestran los campos de media y total recibidos en `TrayectoResumenDto` y `TrayectoDetalleDto`. |
| **Notificaciones SignalR (`/hubs/notificaciones`)** | ⏳ Pendiente / No implementado | `@microsoft/signalr` no está instalado ni integrado. |
| **Alertas S.O.S / Rankings / Medallas** | ⏳ Pendiente / No implementado | Sin implementación en el frontend. |

---

## 🗺️ Mapa Consolidado de Rutas (`app-routing-module.ts`)

| Ruta | Componente / Redirección | Protección | Estado UI |
| :--- | :--- | :--- | :--- |
| `/` (`""`) | `HomeComponent` | Pública | ⏳ Pendiente / No implementado (scaffold) |
| `/login` | `LoginComponent` | Pública | ✅ Implementado |
| `/trayectos` | `TrayectosComponent` | Pública | ✅ Implementado |
| `/trayectos/nuevo` | `CrearTrayectosComponent` (creación) | `AuthGuard` | ✅ Implementado |
| `/trayectos/:id` | `TrayectoDetalleComponent` | Pública | ✅ Implementado |
| `/trayectos/:id/editar` | `CrearTrayectosComponent` (edición) | `AuthGuard` | ✅ Implementado |
| `/publicar` | Redirección → `/trayectos/nuevo` | — | ✅ Implementado (`pathMatch: 'full'`) |
| `/perfil` | `PerfilComponent` | `AuthGuard` | ✅ Implementado |
| `/mi-actividad` | `MiActividadComponent` | `AuthGuard` | ⏳ Pendiente / No implementado (scaffold) |
| `/crear-evento` | `CrearEventoComponent` | `AuthGuard` | ⏳ Pendiente / No implementado (scaffold) |

> **Nota sobre enlaces existentes:** En `menu-component.html` el botón **Publicar** apunta a `/publicar` (redirigido a `/trayectos/nuevo`). En `login-component.html` existe un enlace a `/crear-usuario`, ruta que actualmente no existe en `AppRoutingModule`.

---

## 🌐 Resumen de Endpoints Consumidos por el Frontend

| Método | Endpoint | Servicio | Autenticación | Estado |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `ServiceLogin` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/perfil/me` | `ServicePerfil` | `Bearer JWT` | ✅ Integrado |
| `POST` | `/api/perfil` | `ServicePerfil` | `Bearer JWT` | ✅ Integrado |
| `GET` | `/api/trayectos` | `ServiceTrayectos` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Público / SKIP_TOKEN` | ✅ Integrado |
| `GET` | `/api/trayectos/calcular-coste` | `ServiceTrayectos` | `Bearer JWT` *(vía interceptor)* | ✅ Integrado |
| `POST` | `/api/trayectos` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `PUT` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
| `DELETE` | `/api/trayectos/{id}` | `ServiceTrayectos` | `Bearer JWT` | ✅ Integrado |
