# 🔐 FE-H02: Autenticación, Login y Navegación Principal

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Gestionar el inicio y cierre de sesión contra la API propia, persistir de forma reactiva el estado de autenticación, el token JWT y la completitud del perfil en `sessionStorage`, coordinar la conexión automática de SignalR y ofrecer la barra de navegación editorial **T-Llevo** adaptable a escritorio y móvil, con acceso unificado a `/publicar`, solicitud rápida de rescate S.O.S. (`<app-alerta-sos-modal>`) y franja de onboarding pendiente.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/usuario.ts` | Modelo `Usuario(email, password)` enviado en el login. |
| `frontend/src/app/models/usuarioSession.ts` | Modelo `UsuarioSesion(idUsuario, nombre, apellidos, email, imagen, rol)`. |
| `frontend/src/app/models/loginResponse.ts` | Modelo `LoginResponse(token, perfilCompletado, usuario: UsuarioSesion)`. |
| `frontend/src/app/services/service.auth.ts` (+ `.spec.ts`) | Estado reactivo global (`logged`, `token`, `currentUser`, `perfilCompletado`) y `getToken()` sincronizados con `sessionStorage`. |
| `frontend/src/app/services/service.login.ts` | Servicio HTTP (provisto en `AppModule`) para `POST api/auth/login` con `SKIP_TOKEN`. |
| `frontend/src/app/components/login-component/login-component.ts` / `.html` / `.css` / `.spec.ts` | Vista editorial split-screen de acceso (`Inicia sesión en T-Llevo`), esquema de corredores hacia Campus Tajamar, validación, toggle de contraseña, toasts propios y redirección `returnUrl` (sin enlace `/crear-usuario`). |
| `frontend/src/app/components/menu-component/menu-component.ts` / `.html` / `.css` / `.spec.ts` | Barra sticky editorial **T-Llevo** (breakpoint `lg:`), enlaces públicos y privados, CTA `/publicar`, botón **Solicitar rescate** con `<app-alerta-sos-modal>`, menú de usuario, panel móvil `#mobile-menu` con backdrop externo y franja superior negra de onboarding. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Estado Reactivo de Sesión (`ServiceAuth`)

`ServiceAuth` (`providedIn: 'root'`) expone cuatro `signal()` públicos y centraliza tres claves en `sessionStorage`:

- `TOKEN_KEY = 'Token'` → JWT devuelto por la API (expuesto en `token()` y `getToken()`).
- `USUARIO_KEY = 'Usuario'` → JSON serializado de `UsuarioSesion`.
- `PERFIL_COMPLETADO_KEY = 'PerfilCompletado'` → `'true'` o `'false'` para conservar el estado de onboarding tras recargar.

Métodos implementados:

- `checkInitialState()`: se ejecuta en el constructor; restaura `token`, `logged`, `currentUser` (protegido con `try/catch`, eliminando `'Usuario'` si el JSON está corrupto) y `perfilCompletado` (`perfilCompletadoRaw === 'true'`).
- `getToken(): string | null`: retorna `this.token()` (consumido por `ServiceSignalR`).
- `logIn(data: LoginResponse)`: guarda las tres claves en `sessionStorage` y actualiza `token`, `logged`, `currentUser` y `perfilCompletado`.
- `setPerfilCompletado(completado: boolean)`: actualiza `'PerfilCompletado'` en `sessionStorage` y el signal `perfilCompletado`.
- `logOut()`: elimina las tres claves de `sessionStorage` y resetea los cuatro signals (`token` y `currentUser` a `null`, `logged` y `perfilCompletado` a `false`), provocando la desconexión automática de SignalR desde `App`.

### 2. Flujo de Login (`LoginComponent` + `ServiceLogin`)

```mermaid
sequenceDiagram
  actor U as Usuario
  participant LC as LoginComponent
  participant SL as ServiceLogin
  participant API as POST /api/auth/login
  participant SA as ServiceAuth
  participant SR as ServiceSignalR
  participant R as Router

  U->>LC: Envía usuario y contraseña
  LC->>LC: Recorta usuario y valida campos no vacíos (ToastService.warning si falta)
  LC->>SL: logIn(Usuario)
  SL->>API: POST con HttpContext(SKIP_TOKEN = true)
  alt 200 OK con token
    API-->>SL: LoginResponse { token, perfilCompletado, usuario }
    SL->>SA: logIn(response) -> guarda sessionStorage y signals (logged + token)
    SA-->>SR: effect() en App dispara iniciarConexion()
    LC->>LC: ToastService.success('Sesión iniciada')
    LC->>R: navigateByUrl(returnUrl || '/')
  else 400 / 401 / Sin token / Error de red
    API-->>SL: HttpErrorResponse
    LC->>LC: extractErrorMessage() -> alerta inline + ToastService.error()
  end
```

### 3. Identidad Editorial de `LoginComponent`

`LoginComponent` (`standalone: false`) sigue el sistema visual editorial claro de **T-Llevo** (`bg-white text-black font-sans`) en una rejilla de 12 columnas (`lg:grid-cols-12`):

- **Columna izquierda (`lg:col-span-5`, máx. `420px`):**
  - Título `Inicia sesión en T-Llevo` y subtítulo explicativo para acceder con cuenta de Tajamar.
  - Alerta inline condicional (`@if (mensaje())`) con `role="alert"` en `bg-rose-50 border-rose-200 text-[#c81e1e]`.
  - Inputs `#cajaUsuario` (`autocomplete="username"`) y `#cajaContraseña` (`autocomplete="current-password"`) sobre superficie `#f3f3f3` con transición a `bg-white border-black` al enfocar, más botón de visibilidad de contraseña.
  - Pie informativo (`<footer>`): indica que las cuentas las gestiona el centro y que, para solicitar acceso o recuperar la contraseña, debe contactarse con administración. Se eliminó por completo el antiguo enlace inexistente a `/crear-usuario`.
- **Columna derecha (`hidden lg:block lg:col-span-7`):**
  - Tarjeta estructural (`bg-[#f3f3f3] border border-neutral-200 rounded-2xl`) titulada *Red de trayectos compartidos — Madrid hacia Campus Tajamar*.
  - Diagrama vectorial SVG (`viewBox="0 0 680 360"`) que muestra los ramales desde *Atocha / Méndez Álvaro* (Corredor sur) y *Conde de Casal* (Corredor este) convergiendo en *Enlace Vallecas*, *Nueva Numancia* y la terminal *Campus Tajamar*, junto con un pie en dos columnas (*Trayectos diarios y eventos* y *Gastos compartidos*).

### 4. Navegación Principal, CTA `/publicar`, Rescate S.O.S. y Onboarding (`MenuComponent`)

`MenuComponent` (`standalone: false`) inyecta `ServiceAuth`, `Router`, `DestroyRef` y `ElementRef`, y utiliza el breakpoint `lg:` (`1024px`) para evitar saltos de línea en tablet:

- **Barra sticky adaptable al scroll:** alterna entre `bg-white border-transparent` en reposo y `bg-white/95 backdrop-blur-sm border-neutral-200 shadow-[0_1px_10px_rgba(0,0,0,0.05)]` cuando `isScrolled()` (`window.scrollY > 8`) o `menuMobileOpen()` está activo.
- **Marca y enlaces de navegación (escritorio `≥ 1024px` y móvil `#mobile-menu`):**
  - Marca **T-Llevo** (`[routerLink]="['/']"`).
  - Enlaces públicos siempre visibles: `Eventos` (`/eventos`, `exact: true`), `Trayectos` (`/trayectos`) y `Ranking` (`/ranking`).
  - Enlaces privados visibles solo con `@if (logged())`: `Mi actividad` (`/mi-actividad`) y `Alertas S.O.S.` (`/alertas`).
- **Acciones derecha en escritorio (`hidden lg:flex`):**
  - **Con sesión (`logged()`):**
    1. **CTA `Publicar`:** enlace primario negro `[routerLink]="['/publicar']"` que abre `PublicarComponent` (selector unificado para publicar trayecto o evento).
    2. **Botón `Solicitar rescate`:** botón de alerta (`bg-rose-50 hover:bg-rose-100 border-rose-200 text-[#c81e1e]` con indicador circular rojo) que llama a `abrirModalRescate()` y abre el modal global `<app-alerta-sos-modal [visible]="rescateModalOpen()" (cerrar)="cerrarModalRescate()">` montado fuera de `<nav>`.
    3. **Menú de cuenta (`#desktop-user-menu`):** controlado por clic (`toggleUserMenu()`, `aria-expanded`, `aria-haspopup="menu"`) con avatar (fallback a inicial de `nombre`), indicador de punto negro si `!perfilCompletado()`, nombre completo, email, enlace `Perfil` (`/perfil`, con badge `Pendiente` si falta onboarding) y botón `Cerrar sesión` (`logOut()` + navegación a `/login`).
  - **Sin sesión (`!logged() && !isLoginRoute()`):** botón `Iniciar sesión` (`/login`). Se oculta automáticamente cuando la ruta activa es `/login`.
- **Móvil y tablet (`< 1024px`):**
  - Cabecera superior con el logo **T-Llevo**, botón compacto **`+ Publicar`** (`/publicar`, si `logged()`) y botón hamburguesa (`aria-expanded`, `aria-controls="mobile-menu"`, `aria-label` dinámico `'Abrir menú'` / `'Cerrar menú'`).
  - Panel desplegable `#mobile-menu` con los mismos enlaces de navegación según sesión y bloque inferior de cuenta (`Iniciar sesión` o resumen de usuario + `Perfil` con badge `Pendiente` + `Cerrar sesión`), sin depender de `hover`.
  - **Backdrop externo y cierres:** el fondo oscuro (`fixed inset-0 z-40 bg-black/35 lg:hidden`) se renderiza **fuera de `<nav>`** para evitar el *trap* CSS de `backdrop-blur-sm`. Tanto `menuMobileOpen` como `userMenuOpen` se cierran al navegar (`NavigationEnd` con `takeUntilDestroyed`) o al pulsar `Escape`; `userMenuOpen` se cierra también al hacer clic fuera de `_elementRef.nativeElement`.
- **Franja superior de onboarding:**
  - Visible bajo el menú y el backdrop cuando `logged() && !perfilCompletado()`.
  - Franja en contraste editorial negro (`bg-black text-white border-b border-neutral-800`) con el aviso *"Completa tu perfil con tu teléfono y vehículo para publicar o reservar trayectos."* y el botón blanco **`Completar perfil`** con `[routerLink]="['/perfil']"` y `[queryParams]="{ completar: '1' }"`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/auth/login` | `Público / SKIP_TOKEN` (`HttpContext`) | **In:** `Usuario { email, password }`<br>**Out:** `LoginResponse { token, perfilCompletado, usuario: UsuarioSesion }` | Extrae `string` directo o `body['mensaje'] ?? body['message'] ?? body['title'] ?? body['detail']`; fallbacks específicos para `status === 0` (sin conexión), `401` (credenciales incorrectas) y `400` (datos no válidos). |

> **Coherencia con el backend ([BE-D02](../back/BE-D02_AUTH_PERFIL.md)):** el backend `AuthController` devuelve `{ token, perfilCompletado, usuario }`, coincidiendo exactamente con `LoginResponse` en `ServiceLogin`. La creación de alertas S.O.S. desde el botón **Solicitar rescate** se delega íntegramente a `AlertaSosModalComponent` (`ServiceAlertas`).

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Validación previa en Login:** `LoginComponent.logIn()` recorta espacios en `#cajaUsuario` (`trim()`) y comprueba que usuario y contraseña no estén vacíos; si falta alguno, muestra alerta inline y `ToastService.warning(..., 'Campos incompletos')` sin lanzar petición HTTP.
- **Bloqueo de doble envío:** `isLoading` (`signal(false)`) impide reentradas y deshabilita el botón de envío (`"Iniciando sesión..."`).
- **Visibilidad de contraseña:** `showPassword` (`signal(false)`) alterna `[type]="showPassword() ? 'text' : 'password'"` y el icono SVG con `aria-label` accesible.
- **Preservación de destino (`returnUrl`):** tras autenticar correctamente, lee `ActivatedRoute.snapshot.queryParamMap.get('returnUrl') || '/'` y navega con `navigateByUrl`.
- **Sesión aislada por pestaña:** al persistir en `sessionStorage`, cada pestaña del navegador mantiene su propia sesión independiente (útil para probar conductor y pasajeros en paralelo con SignalR).
- **Fallback de avatar:** si `usuario()?.imagen` es nulo o dispara `(error)` (`imageError = true`), `MenuComponent` renderiza la inicial de `nombre` sobre fondo `bg-neutral-900 text-white` (se reinicia `imageError = false` al cerrar sesión).
- **Tests unitarios (Vitest):**
  - `service.auth.spec.ts` (`2` tests): persistencia/limpieza de `Token`, `Usuario`, `PerfilCompletado` y restauración inicial desde `sessionStorage`.
  - `login-component.spec.ts` (`5` tests): creación, toggle de contraseña, aviso con campos vacíos, navegación a `returnUrl` y gestión de error `401`.
  - `menu-component.spec.ts` (`1` test): creación declarando `MenuComponent` y `AlertaSosModalComponent` con `ReactiveFormsModule`, `RouterModule.forRoot([])` y `provideHttpClient()`.

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-04: Eliminación del auto-registro (`/crear-usuario`) en Login
- **Contexto:** La plantilla inicial de `LoginComponent` incluía un enlace a `/crear-usuario`, ruta inexistente en `AppRoutingModule` porque las cuentas institucionales pertenecen al centro educativo.
- **Decisión:** Retirar el enlace roto `/crear-usuario` y reemplazarlo por un pie informativo claro que remite a las credenciales de Tajamar y a administración.
- **Consecuencias:** Evita rutas muertas en navegación pública y alinea la UX con el modelo de autenticación gestionada por el centro.

### ADR-05: Centralización de `/publicar` y rescate rápido S.O.S. en `MenuComponent`
- **Contexto:** Con la incorporación de eventos comunitarios y alertas S.O.S., la barra debía ofrecer acceso directo desde cualquier pantalla sin saturar el flujo principal ni obligar al usuario a salir de su vista actual para pedir un rescate.
- **Decisión:** Unificar el CTA `Publicar` hacia `/publicar` (`PublicarComponent`) y montar `<app-alerta-sos-modal>` directamente junto al `<nav>` en `MenuComponent`, activado por el botón **Solicitar rescate** en escritorio y complementado con el enlace `Alertas S.O.S.` (`/alertas`) en escritorio y móvil.
- **Consecuencias:** Un único punto de publicación para trayectos/eventos y creación inmediata de alertas S.O.S. desde cualquier ruta autenticada, manteniendo el backdrop móvil y el modal fuera de `<nav>` para evitar conflictos de *stacking context* con `backdrop-blur-sm`.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Login con campos vacíos** | Pulsar *Iniciar sesión* sin escribir usuario o contraseña. | No llama a la API; muestra `ToastService.warning` y alerta inline en rojo. |
| **Credenciales incorrectas** | Enviar usuario o contraseña inválidos (`401`). | Muestra toast de error y alerta con el mensaje del servidor (o fallback `401`); `isLoading` vuelve a `false`. |
| **Sin enlace roto `/crear-usuario`** | Inspeccionar el pie de `/login`. | Muestra el aviso *"Las cuentas las gestiona el centro."* sin enlaces a `/crear-usuario`. |
| **Login correcto con `returnUrl`** | Acceder a `/perfil` sin sesión, loguearse en `/login?returnUrl=%2Fperfil`. | Guarda `Token`, `Usuario` y `PerfilCompletado` en `sessionStorage`, conecta SignalR, muestra toast y redirige a `/perfil`. |
| **Recarga (F5) tras login** | Recargar el navegador con sesión iniciada. | `MenuComponent` mantiene usuario y `perfilCompletado`; `App` reconecta SignalR al restaurar `token` y `logged`. |
| **Franja negra de onboarding** | Iniciar sesión con `perfilCompletado: false`. | Aparece la franja negra superior con botón blanco **Completar perfil** (`/perfil?completar=1`) y badge `Pendiente` en el menú de usuario. |
| **CTA `Publicar` y botón `Solicitar rescate`** | Con sesión en escritorio (`≥ 1024px`), pulsar **Publicar** o **Solicitar rescate**. | **Publicar** navega a `/publicar`; **Solicitar rescate** abre `<app-alerta-sos-modal>` sobre la vista actual. |
| **Cierre de sesión** | Pulsar *Cerrar sesión* en `#desktop-user-menu` o `#mobile-menu`. | Limpia `sessionStorage`, resetea signals, desconecta SignalR y navega a `/login` (donde se oculta el botón `Iniciar sesión` del header). |
| **Barra responsive y cierres** | Probar `< 1024px`, abrir `☰`, navegar, pulsar backdrop o `Escape`. | Cabecera en una sola fila con **T-Llevo**, `+ Publicar` y `☰`; el backdrop cubre la pantalla fuera de `<nav>` y `#mobile-menu` se cierra automáticamente. |
