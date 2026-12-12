# 🔐 FE-H02: Autenticación, Login y Navegación Principal

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(con aviso enlazado a `/crear-usuario` pendiente de ruta)*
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
| `frontend/src/app/components/menu-component/menu-component.ts` / `.html` / `.spec.ts` | Barra sticky **RutaTech**, enlaces centrales, dropdown de usuario con fallback de avatar, CTA `Publicar` y banner de onboarding pendiente. |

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
`MenuComponent` consume directamente `ServiceAuth` mediante `inject(ServiceAuth)`:
- **Enlaces centrales:** `Eventos` (`/`), `Trayectos` (`/trayectos`) y `Mi actividad` (`/mi-actividad`).
- **Acciones derecha:**
  - Si `!logged()`: enlace `Iniciar sesión` → `/login`.
  - Si `logged()`: menú desplegable con avatar del usuario (si falla la carga con `(error)="imageError = true"`, muestra la inicial en un recuadro con degradado), enlace a `Perfil` (`/perfil`, con badge `Pendiente` si `!perfilCompletado()`) y botón `Cerrar sesión` (`logOut()` + navegación a `/login`).
  - CTA principal **Publicar** → `[routerLink]="['/publicar']"` (redirige a `/trayectos/nuevo`).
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
- **Migración de toasts y tests:** `login-component.ts` y `login-component.spec.ts` usan el `ToastService` propio (`services/service.toast.ts`), sin `provideToastService`. `menu-component.spec.ts` añade `RouterModule` y `provideRouter([])` para resolver `routerLink`.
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