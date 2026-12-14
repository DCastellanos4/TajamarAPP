# 👤 FE-H03: Perfil Extendido y Onboarding

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Implementar la consulta, vitrina de medallas, alta inicial (onboarding) y edición del perfil extendido del usuario en `/perfil`, unificando en un mismo componente el flujo para usuarios nuevos (`perfilCompletado === false`) y usuarios ya registrados (`perfilCompletado === true`), con validación condicional de vehículo para conductores.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/perfil.ts` | Interfaces `PerfilApp` y `PerfilMeResponse`. |
| `frontend/src/app/services/service.perfil.ts` | Consumo de `GET api/perfil/me` y `POST api/perfil`, extracción flexible de respuesta y sincronización de `ServiceAuth.setPerfilCompletado()`. |
| `frontend/src/app/components/perfil-component/perfil-component.ts` / `.spec.ts` | Lógica reactiva (`FormBuilder`, signals, validadores dinámicos, carga/guardado, resincronización, migración al `ToastService` propio e integracion con `ServiceRanking`). |
| `frontend/src/app/components/perfil-component/perfil-component.html` | Cabecera de usuario, estado skeleton, tarjeta de bienvenida onboarding, formulario con selector de marca + `"Otro"`, y vista de lectura en tarjetas. |
| `frontend/src/app/components/menu-component/menu-component.html` | Enlace desde dropdown (`Perfil`) y banner superior (`Completar registro` → `/perfil?completar=1`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/perfil.ts`)
```typescript
export interface PerfilApp {
  telefono: string | null;
  esConductor: boolean;
  marcaCoche: string | null;
  modeloCoche: string | null;
  colorCoche: string | null;
  matricula: string | null;
  plazasCoche: number;
  bio: string | null;
}

export interface PerfilMeResponse {
  usuario: UsuarioSesion;
  perfilCompletado: boolean;
  perfilApp: PerfilApp | null;
}
```

### 2. Flujo de estados en `PerfilComponent`
`PerfilComponent` se protege con `AuthGuard` en `/perfil` y gestiona cuatro vistas mutuamente excluyentes mediante signals (`isLoading`, `loadError`, `perfilCompletado`, `showOnboardingForm`, `isEditing`):

```mermaid
stateDiagram-v2
  [*] --> Cargando: ngOnInit() -> GET /api/perfil/me
  Cargando --> ErrorCarga: Error != 404 (botón Reintentar)
  Cargando --> BienvenidaOnboarding: 404 o perfilCompletado == false (sin ?completar=1)
  Cargando --> Formulario: ?completar=1 con perfilCompletado == false
  Cargando --> VistaLectura: perfilCompletado == true
  BienvenidaOnboarding --> Formulario: Pulsar "Completar registro"
  VistaLectura --> Formulario: Pulsar "Editar perfil"
  Formulario --> VistaLectura: Cancelar (si ya estaba completo) o POST exitoso + sync GET
```

### 3. Servicio `ServicePerfil` y resincronización tras guardar
- `getMiPerfil()`: ejecuta `GET api/perfil/me` (con JWT vía `authInterceptor`) y actualiza `this._authState.setPerfilCompletado(Boolean(response.perfilCompletado))`.
- `guardarPerfil(perfil: PerfilApp)`: ejecuta `POST api/perfil`, actualiza `this._authState.setPerfilCompletado(true)` y extrae `PerfilApp | null` mediante `extractPerfilFromResponse()`:
  - Si la respuesta es plana y contiene `'esConductor'`, la retorna directamente.
  - Si viene envuelta en `perfilApp`, `perfil` o `data` (como devuelve `PerfilController` en `{ mensaje, perfil }`), la desenvuelve.
  - Si solo devuelve un mensaje de confirmación, retorna `null`.
- En `PerfilComponent.guardarPerfil()`, si `saved` es `null` se usa el propio `payload` enviado para actualizar la vista **de forma inmediata** sin esperar recarga, y después se ejecuta un `getMiPerfil()` silencioso en segundo plano para reconciliar los datos exactos del servidor.

### 4. Vitrina de medallas (solo vista de lectura)
Se renderiza dentro del bloque `@else` (`perfilCompletado === true`, fuera de edición y onboarding), debajo de la rejilla de `Contacto y descripción` / `Movilidad y vehículo`:
- `cargarMedallas()` consulta `ServiceRanking.getMisMedallas()` (`GET /api/medallas/me`) cuando `cargarPerfil()` devuelve `perfilCompletado: true` y se refresca tras `guardarPerfil()`.
- **Medallas conseguidas:** tarjeta en color diferenciada por `codigo` (`SALVADOR_EXAMENES`, `PUNTUALIDAD_SUIZA`, `COCHE_ESCOBA`), badge `Conseguida` y fecha formateada con `Intl.DateTimeFormat('es-ES')` (sin depender de `DatePipe` en Vitest).
- **Medallas pendientes:** tarjeta en escala de grises (`grayscale opacity-75`), badge `Pendiente` y barra de progreso (`progreso / objetivo`).
- Incluye skeleton de 3 tarjetas, aviso inline con *Reintentar* (sin bloquear el resto del perfil), estado vacío y badge resumen `X / Y conseguidas`. *(Documentación completa en [FE-H07](FE-H07_RANKING_MEDALLAS.md)).*

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/perfil/me` | `Bearer JWT` | **Out:** `PerfilMeResponse` | Un `404` se interpreta como perfil pendiente (`perfilCompletado = false`) usando `ServiceAuth.currentUser()` como fallback sin mostrar error. Otros errores muestran `loadError`, botón *Reintentar* y `ToastService.error`. |
| `POST` | `api/perfil` | `Bearer JWT` | **In:** `PerfilApp`<br>**Out:** `PerfilApp` directo o envuelto en `{ mensaje, perfil }` | Extrae `mensaje ?? message ?? detail ?? title` (o error de red `status === 0`) y notifica con `ToastService.error`. |
| `GET` | `api/medallas/me` | `Bearer JWT` | **Out:** `MedallaDto[]` | Error inline con botón *Reintentar* sin ocultar el perfil. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Campos base (`perfilForm`):**
  - `telefono`: obligatorio, patrón `/^[0-9+\s()-]{7,20}$/`.
  - `bio`: opcional, `Validators.maxLength(500)`.
  - `esConductor`: `boolean` (`false` por defecto).
- **Validadores dinámicos cuando `esConductor === true` (`applyConductorValidators`):**
  - Se muestran los campos del vehículo y pasan a ser obligatorios (`Validators.required`, `maxLength(50)`): `marcaCoche`, `modeloCoche`, `colorCoche` y `matricula`.
  - `plazasCoche`: obligatorio entre `1` y `9` (si era `< 1`, se inicializa a `4`).
  - Al guardar, `matricula` se normaliza en mayúsculas (`toUpperCase()`).
- **Cuando `esConductor === false`:**
  - Se ocultan los campos del vehículo y se limpian sus validadores.
  - Al enviar el `POST`, se envía `null` en `marcaCoche`, `modeloCoche`, `colorCoche`, `matricula` y `0` en `plazasCoche`.
- **Selector de marca de coche + opción `"Otro"`:**
  - El desplegable `marcaCoche` incluye 25 marcas comunes (`marcasComunes`) más `MARCA_OTRA = 'OTRO'`.
  - Al seleccionar `'OTRO'`, se muestra `marcaCochePersonalizada` con validación obligatoria (`maxLength(50)` cuando `esConductor === true`), enviando su texto en `marcaCoche` al guardar.
  - Al precargar un perfil existente (`patchFormFromPerfil`), compara sin distinguir mayúsculas/minúsculas con `marcasComunes`; si la marca guardada no está en la lista, preselecciona `'OTRO'` y rellena `marcaCochePersonalizada`.
- **Toasts y tests:** `perfil-component.ts` y `perfil-component.spec.ts` importan `ToastService` desde `../../services/service.toast` (sin `provideToastService`).
- **Fallback de avatar:** si `usuarioResumen()?.imagen` falla al cargar o no existe, muestra la inicial del nombre.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Usuario nuevo en `/perfil` | Entrar a `/perfil` con `perfilCompletado === false` (o `404` en `/api/perfil/me`) | Muestra tarjeta de bienvenida con botón **Completar registro**; si se entra vía `/perfil?completar=1`, abre el formulario directamente. |
| Toggle conductor desactivado | Rellenar teléfono válido, dejar `esConductor = false` y guardar | No exige datos de coche; envía `plazasCoche: 0` y campos del coche en `null`. |
| Toggle conductor activado | Activar `esConductor = true` e intentar guardar vacío | Muestra errores en marca, modelo, color, matrícula y plazas (`1..9`), más toast de advertencia. |
| Marca de coche personalizada | Elegir `Otro (especificar marca)`, escribir `"Polestar"` y guardar | Aparece el campo extra obligatorio y el `POST` envía `"marcaCoche": "Polestar"`. |
| Guardado sin recarga | Editar perfil existente y pulsar **Guardar perfil** | La vista de lectura muestra al instante los datos actualizados (teléfono, bio y coche), desaparece el banner del menú y se muestra `ToastService.success`. |
| Recarga de marca poco común | Cargar perfil guardado con `marcaCoche: "Alfa Romeo"` y abrir edición | El `<select>` queda en `"Otro (especificar marca)"` y el input muestra `"Alfa Romeo"`. |
| Vitrina de medallas | Abrir `/perfil` con `perfilCompletado === true` | Conseguidas en color con fecha; pendientes en escala de grises con barra `progreso / objetivo`; error aislado con *Reintentar*. |
| Tests del componente | Ejecutar `npx ng test --watch=false` | `perfil-component.spec.ts` supera los 7 tests en Vitest. |