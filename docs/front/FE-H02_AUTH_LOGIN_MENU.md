# 🔐 FE-H02: Autenticación, Login y Navegación Principal

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Gestionar el inicio y cierre de sesión contra la API propia, persistir de forma reactiva el estado de autenticación, el token JWT y la completitud del perfil en `sessionStorage`, coordinar el ciclo de vida de SignalR, mostrar feedback mediante el `ToastService` propio y ofrecer una barra de navegación adaptable al estado de sesión y onboarding.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/usuario.ts` | Modelo `Usuario(email, password)` enviado en el login. |
| `frontend/src/app/models/usuarioSession.ts` | Modelo `UsuarioSesion(idUsuario, nombre, apellidos, email, imagen, rol)`. |
| `frontend/src/app/models/loginResponse.ts` | Modelo `LoginResponse(token, perfilCompletado, usuario: UsuarioSesion)`. |
| `frontend/src/app/services/service.auth.ts` | Estado reactivo global (`logged`, `token`, `currentUser`, `perfilCompletado`) y `getToken()` sincronizados con `sessionStorage`. |
| `frontend/src/app/services/service.login.ts` | Servicio HTTP para `POST api/auth/login` con `SKIP_TOKEN`. |
| `frontend/src/app/components/login-component/login-component.ts` / `.html` / `.spec.ts` | Vista split-screen de acceso con validación, loading, toasts propios (`services/service.toast.ts`), toggle de contraseña y redirección `returnUrl`. |
| `frontend/src/app/components/menu-component/menu-component.ts` / `.html` / `.spec.ts` | Barra sticky **RutaTech** (breakpoint `lg:`), CTA `Publicar` centralizado y siempre visible, dropdown de usuario en escritorio, menú móvil desplegable (`#mobile-menu`) con cierre por navegación/`Escape`/backdrop y banner de onboarding pendiente. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Estado reactivo de sesión (`ServiceAuth`)
`ServiceAuth` (`providedIn: 'root'`) expone cuatro `signal()` públicos y centraliza las claves de `sessionStorage`:
- `TOKEN_KEY = 'Token'` → JWT devuelto por la API (expuesto en el signal `token` y en `getToken()`).
- `USUARIO_KEY = 'Usuario'` → JSON serializado de `UsuarioSesion`.
- `PERFIL_COMPLETADO_KEY = 'PerfilCompletado'` → `'true'` o `'false'` para evitar perder el estado de onboarding al recargar la página.

Métodos implementados:
- `checkInitialState()`: ejecutado en el constructor; restaura `token`, `logged`, `currentUser` (protegido con `try/catch` ante JSON corrupto) y `perfilCompletado`.
- `getToken()`: lee el JWT actual desde `sessionStorage` para `ServiceSignalR`.
- `logIn(data: LoginResponse)`: persiste las tres claves en `sessionStorage` y actualiza los signals (`token`, `logged`, `currentUser`, `perfilCompletado`).
- `setPerfilCompletado(completado: boolean)`: actualiza `'PerfilCompletado'` y `perfilCompletado` al consultar o guardar el perfil.
- `logOut()`: elimina las tres claves de `sessionStorage` y resetea todos los signals (incluyendo `token` a `null`, lo que provoca la desconexión automática de SignalR desde `App`).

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
  LC->>LC: Valida campos no vacíos (Toast warning si falta)
  LC->>SL: logIn(Usuario)
  SL->>API: POST con SKIP_TOKEN = true
  alt 200 OK con token
    API-->>SL: LoginResponse { token, perfilCompletado, usuario }
    SL->>SA: logIn(response) -> guarda sessionStorage y signals (logged + token)
    SA-->>SR: effect() en App dispara iniciarConexion()
    LC->>LC: ToastService.success('Sesión iniciada')
    LC->>R: navigateByUrl(returnUrl || '/')
  else 400 / 401 / Error de red
    API-->>SL: HttpErrorResponse
    LC->>LC: extractErrorMessage() -> alerta inline + ToastService.error()
  end
```

### 3. Navegación Principal (`MenuComponent`)
`MenuComponent` consume directamente `ServiceAuth` mediante `inject(ServiceAuth)` y utiliza el breakpoint `lg:` (`1024px`) para evitar que la barra se parta en dos filas en tablet:
- **Escritorio (`≥ 1024px`):**
  - **Enlaces centrales:** `Eventos` (`/`), `Trayectos` (`/trayectos`), `Mi actividad` (`/mi-actividad`) y `Ranking` (`/ranking`).
  - **Acciones derecha:** `Iniciar sesión` (`/login`) si `!logged()`; menú desplegable de usuario con avatar y fallback de inicial, `Perfil` (`/perfil`, con badge `Pendiente` si `!perfilCompletado()`) y `Cerrar sesión` (`logOut()` + navegación a `/login`) si `logged()`.
  - **CTA principal `Publicar`:** `[routerLink]="['/publicar']"` (redirige a `/trayectos/nuevo`). Centralizado exclusivamente en la barra (se retiró de `/trayectos` y `/mi-actividad`).
- **Móvil y tablet (`< 1024px`, diseño híbrido):**
  - Cabecera superior visible con el logo, el botón compacto **`+ Publicar`** a un toque y el botón hamburguesa `☰` (`aria-expanded`, `aria-controls="mobile-menu"`, `aria-label` dinámico).
  - Panel desplegable `#mobile-menu` controlado por `menuMobileOpen = signal(false)`: incluye los 3 enlaces de navegación y, sin depender de `group-hover` en pantallas táctiles, el botón `Iniciar sesión` o la cabecera de usuario (`nombre`, `email`, `Perfil` con badge `Pendiente` si aplica y `Cerrar sesión`).
  - **Backdrop y cierres:** el fondo oscuro (`fixed inset-0 z-40`) se renderiza como elemento hermano **fuera de `<nav>`** para evitar el *trap* CSS de `backdrop-blur-md`. El menú se cierra automáticamente al pulsar el backdrop, al pulsar `Escape` (`@HostListener('document:keydown.escape')`) o al navegar (`Router.events` filtrado por `NavigationEnd` con `takeUntilDestroyed`).
- **Banner inferior de onboarding:** visible cuando `logged() && !perfilCompletado()`, con enlace `[routerLink]="['/perfil']"` y `[queryParams]="{ completar: '1' }"`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/auth/login` | `Público / SKIP_TOKEN` (`HttpContext`) | **In:** `Usuario { email, password }`<br>**Out:** `LoginResponse { token, perfilCompletado, usuario: UsuarioSesion }` | Extrae `body['mensaje'] ?? body['message'] ?? body['title'] ?? body['detail']`; mensajes específicos para `status === 0` (sin conexión), `401` (credenciales incorrectas) y `400` (datos no válidos). |

> **Coherencia con el backend ([BE-D02](../back/BE-D02_AUTH_PERFIL.md)):** el backend `AuthController` / `LoginResponseDto` devuelve exactamente `{ token, perfilCompletado, usuario }`, coincidiendo con `LoginResponse` del frontend (a diferencia de `docs/CONTRATOS_API.md`, que documentaba un JSON plano desactualizado).

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Campos vacíos en Login:** antes de llamar a la API, `LoginComponent.logIn()` recorta espacios en usuario y verifica que ambos campos tengan contenido; si falta alguno, muestra alerta inline y `ToastService.warning`.
- **Bloqueo de doble envío:** `isLoading` (`signal(false)`) deshabilita el botón de envío y muestra `"Iniciando sesión..."` mientras dura la petición.
- **Visibilidad de contraseña:** `showPassword` (`signal(false)`) alterna `[type]="showPassword() ? 'text' : 'password'"` e icono ojo / ojo tachado.
- **Preservación de destino (`returnUrl`):** tras autenticar correctamente, lee `ActivatedRoute.snapshot.queryParamMap.get('returnUrl') || '/'` y navega con `navigateByUrl`.
- **Sesión aislada por pestaña:** al usar `sessionStorage`, cada pestaña/ventana puede mantener una sesión independiente (útil para probar conductor y pasajeros en paralelo con SignalR).
- **Migración de toasts, limpieza y tests:** `login-component.ts` y `login-component.spec.ts` usan el `ToastService` propio (`services/service.toast.ts`), sin `provideToastService`. En `menu-component.ts` se eliminaron los imports sin usar (`Inject`, `ChangeDetectorRef`). `menu-component.spec.ts` importa `RouterModule` con `provideRouter([])` y verifica apertura/cierre del menú móvil (`2` tests).
- **Fallback de avatar:** tanto en `MenuComponent` como en las vistas posteriores, si `usuario.imagen` es nulo o dispara evento `(error)`, se renderiza la inicial del nombre.
- **Elemento pendiente detectado:** en `login-component.html` existe `<a [routerLink]="['/crear-usuario']">Crear una cuenta</a>`, pero la ruta `/crear-usuario` no está declarada en `AppRoutingModule`.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Login con campos vacíos | Pulsar *Iniciar sesión* sin escribir usuario o contraseña | No llama a la API; muestra `ToastService.warning` y mensaje inline en rojo. |
| Credenciales incorrectas | Enviar usuario o contraseña inválidos (`401`) | Se muestra toast de error y alerta con el mensaje del servidor (o fallback `401`); `isLoading` vuelve a `false`. |
| Login correcto con `returnUrl` | Acceder a `/perfil` sin sesión, loguearse en `/login?returnUrl=%2Fperfil` | Guarda `Token`, `Usuario` y `PerfilCompletado` en `sessionStorage`, conecta SignalR automáticamente, muestra toast de bienvenida y redirige a `/perfil`. |
| Recarga de página (F5) tras login | Recargar el navegador con sesión iniciada | `MenuComponent` mantiene usuario logueado, conserva `perfilCompletado` y `App` reconecta SignalR al restaurar `token` y `logged`. |
| Toggle de contraseña | Pulsar el icono del ojo en el campo contraseña | El input alterna entre `password` y `text` y cambia el icono SVG. |
| Usuario logueado sin perfil completo | Iniciar sesión con `perfilCompletado: false` | Aparece el banner superior con botón **Completar registro** (`/perfil?completar=1`) y el badge `Pendiente` en el menú de usuario. |
| Cierre de sesión | Pulsar *Cerrar sesión* en el dropdown del menú | Limpia `sessionStorage`, resetea signals, desconecta SignalR y navega a `/login`. |
| Barra responsive (`< 1024px` y tablet) | Probar la app entre `360px`, `768px` y `1023px` | Una sola fila limpia con logo, `+ Publicar` y `☰`, sin partirse en dos líneas; `Publicar` queda accesible en un toque. |
| Menú desplegable móvil y backdrop | Pulsar `☰` con y sin sesión iniciada | `#mobile-menu` muestra enlaces y acciones de cuenta sin necesitar *hover* (con badge `Pendiente` si falta onboarding) y el backdrop oscuro cubre toda la pantalla fuera de `<nav>`. |
| Cierre automático de `#mobile-menu` | Con el menú abierto, navegar a una ruta, pulsar el backdrop o pulsar `Escape` | El panel `#mobile-menu` y el backdrop se cierran y `aria-expanded` vuelve a `false`. |
| Tests de `MenuComponent` | Ejecutar `npx ng test --watch=false` en `frontend/` | `menu-component.spec.ts` supera los `2` tests en Vitest. |