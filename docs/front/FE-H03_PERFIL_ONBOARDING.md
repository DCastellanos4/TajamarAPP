# 👤 FE-H03: Perfil Extendido, Onboarding, Medallas y Valoraciones

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Implementar la consulta, alta inicial (onboarding), edición, vitrina de medallas y sección de valoraciones/reseñas recibidas del usuario en `/perfil` bajo el diseño editorial claro de **T-Llevo**, unificando en un mismo componente el flujo para perfiles nuevos (`perfilCompletado === false`) y registrados (`perfilCompletado === true`), con validación condicional de vehículo y reputación para conductores.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/perfil.ts` | Interfaces `PerfilApp` y `PerfilMeResponse`. |
| `frontend/src/app/models/valoracion.ts` | Interfaces `CrearValoracion`, `Resena` y `ResumenResenasConductor`. |
| `frontend/src/app/models/ranking.ts` | Interfaz `MedallaDto` y mapa `MEDALLA_DESCRIPCIONES`. |
| `frontend/src/app/services/service.perfil.ts` | Consumo de `GET api/perfil/me` y `POST api/perfil`, extracción flexible de respuesta y sincronización de `ServiceAuth.setPerfilCompletado()`. |
| `frontend/src/app/services/service.valoraciones.ts` | Cliente HTTP (`providedIn: 'root'`) para `POST api/valoraciones` y `GET api/conductores/{conductorUsuarioId}/resenas`. |
| `frontend/src/app/components/perfil-component/perfil-component.ts` / `.css` / `.spec.ts` | Lógica reactiva (`FormBuilder`, signals, validadores dinámicos, carga/guardado, resincronización, pestañas `Mi perfil` / `Opiniones`, vitrina de medallas y cálculo defensivo de reputación). |
| `frontend/src/app/components/perfil-component/perfil-component.html` | Cabecera editorial clara con resumen de valoración, navegación por pestañas, tarjeta de onboarding, formulario con selector de marca + `"Otro"`, vista de lectura, vitrina de medallas y listado de reseñas. |
| `frontend/src/app/components/menu-component/menu-component.html` | Enlace desde menú de cuenta (`Perfil`) y franja superior (`Completar perfil` → `/perfil?completar=1`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/perfil.ts` y `models/valoracion.ts`)

```typescript
// models/perfil.ts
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

// models/valoracion.ts
export interface CrearValoracion {
  trayectoId: number;
  puntuacion: number;
  comentario: string | null;
  tags: string | null;
}

export interface Resena {
  id: number;
  trayectoId: number;
  conductorPerfilId: number;
  pasajeroUsuarioId: number;
  pasajeroNombre: string;
  pasajeroFoto: string | null;
  puntuacion: number;
  comentario: string | null;
  tags: string | null;
  fechaCreacion: string;
  origenTrayecto: string | null;
  destinoTrayecto: string | null;
}

export interface ResumenResenasConductor {
  conductorPerfilId?: number;
  puntuacionMedia?: number | null;
  totalResenas?: number;
  desgloseEstrellas?: Record<number, number>;
  resenas: Resena[];
}
```

### 2. Flujo de Estados y Pestañas en `PerfilComponent`

`PerfilComponent` (`standalone: false`) está protegido con `AuthGuard` en `/perfil` y coordina el ciclo de vida mediante `signal()` (`isLoading`, `loadError`, `perfilCompletado`, `showOnboardingForm`, `isEditing`, `pestanaActiva`):

```mermaid
stateDiagram-v2
  [*] --> Cargando: ngOnInit() -> GET /api/perfil/me
  Cargando --> ErrorCarga: Error != 404 (botón Reintentar)
  Cargando --> BienvenidaOnboarding: 404 o perfilCompletado == false (sin ?completar=1)
  Cargando --> Formulario: ?completar=1 con perfilCompletado == false
  Cargando --> PestanaMiPerfil: perfilCompletado == true (+ carga medallas y opiniones si esConductor)
  BienvenidaOnboarding --> Formulario: Pulsar "Completar perfil"
  PestanaMiPerfil --> Formulario: Pulsar "Editar perfil"
  PestanaMiPerfil --> PestanaOpiniones: Pulsar pestaña "Opiniones" o pill de estrellas (si esConductor)
  PestanaOpiniones --> PestanaMiPerfil: Pulsar pestaña "Mi perfil"
  Formulario --> PestanaMiPerfil: Cancelar (si ya estaba completo) o POST exitoso + sync GET
```

### 3. Servicio `ServicePerfil` y Resincronización tras Guardar

- `getMiPerfil()`: ejecuta `GET api/perfil/me` (con JWT vía `authInterceptor`) y sincroniza `this._authState.setPerfilCompletado(Boolean(response.perfilCompletado))`.
- `guardarPerfil(perfil: PerfilApp)`: ejecuta `POST api/perfil`, actualiza `this._authState.setPerfilCompletado(true)` y extrae `PerfilApp | null` mediante `extractPerfilFromResponse()`:
  - Si la respuesta incluye `'esConductor'` en la raíz, la retorna directamente.
  - Si viene envuelta en `perfilApp`, `perfil` o `data`, la desenvuelve.
  - Si solo devuelve confirmación textual sin objeto completo, retorna `null`.
- En `PerfilComponent.guardarPerfil()`, si `saved` es `null` se utiliza el `payload` enviado para actualizar `perfilData` **de forma inmediata**, se refrescan medallas (`cargarMedallas()`) y opiniones (si `esConductor && user?.idUsuario`; si deja de ser conductor limpia `resumenResenas` y vuelve a la pestaña `'perfil'`), y por último se ejecuta un `getMiPerfil()` silencioso en segundo plano para reconciliar los datos exactos del servidor.

### 4. Diseño Editorial Claro y Vitrina de Medallas

Toda la vista emplea la estética editorial clara de **T-Llevo** (`bg-white text-black font-sans`, tarjetas `rounded-2xl border border-neutral-200 bg-white`, bloques secundarios en `#f3f3f3` y acciones primarias en negro puro `bg-black text-white`):

- **Cabecera de usuario:** avatar cuadrado redondeado (`rounded-2xl`) con fallback a inicial sobre negro, nombre completo, badge de estado (`Perfil activo` en `emerald-*` o `Pendiente de completar` en `amber-*`), email, chips de `rol`, rol de movilidad (`Conductor` / `Pasajero`) y, si es conductor con opiniones (`esConductor() && totalResenasCount() > 0`), un pill clicable en `amber-50` (`★ X.X (N)`) que abre directamente la pestaña `Opiniones`.
- **Vitrina de medallas (dentro de la pestaña `Mi perfil`, con `perfilCompletado === true`):**
  - `cargarMedallas()` consulta `ServiceRanking.getMisMedallas()` (`GET api/medallas/me`) al cargar un perfil completado y al guardar cambios.
  - **Medallas conseguidas (`medalla.conseguida === true`):** tarjeta editorial de alto contraste (`bg-white border-black`), icono en caja negra (`bg-black text-white`) diferenciado por código (`SALVADOR_EXAMENES`, `PUNTUALIDAD_SUIZA` y `@default`), badge verde `Conseguida` (`bg-emerald-50 border-emerald-200 text-emerald-800`) y fecha formateada con `Intl.DateTimeFormat('es-ES')` (`Desbloqueada el DD/MM/AAAA` o fallback `Logro desbloqueado`).
  - **Medallas pendientes (`medalla.conseguida === false`):** tarjeta atenuada (`bg-[#f3f3f3]/55 border-neutral-200 opacity-75`), icono gris neutro (`bg-neutral-200 text-neutral-500`), badge `Pendiente`, contador `progreso / objetivo` y barra de progreso negra (`bg-black`, `getMedallaProgresoPct()`).
  - Incluye skeleton de 3 tarjetas, aviso inline en `rose-50` con botón *Reintentar* (sin bloquear el perfil), estado vacío y contador resumen `X / Y conseguidas`. *(Documentación ampliada en [FE-H07](FE-H07_RANKING_MEDALLAS.md)).*

### 5. Sección de Valoraciones y Reseñas Recibidas (Pestaña `Opiniones`)

Cuando `perfilCompletado()` y `esConductor()` son `true`, se muestra la barra de pestañas (`Mi perfil` | `Opiniones [N]`):

- **Carga de datos:** `cargarOpiniones(conductorId)` consume `ServiceValoraciones.getResenasConductor(conductorId)` (`GET api/conductores/{conductorUsuarioId}/resenas`) utilizando `usuario.idUsuario`.
- **Cálculo defensivo mediante `computed()`:** si el backend omite campos agregados en `ResumenResenasConductor`, el componente los deriva en cliente a partir de `resenas`:
  - `totalResenasCount`: `res.totalResenas ?? res.resenas.length`.
  - `puntuacionMediaValor`: `res.puntuacionMedia` si es numérico; si no, media aritmética de `res.resenas`.
  - `desgloseEstrellasMap`: `res.desgloseEstrellas` o agrupación de `Math.round(item.puntuacion)` de `5` a `1` estrellas.
- **Presentación en UI:**
  - **Tarjeta resumen de reputación:** puntuación media (`number:'1.1-1'`), fila de 5 estrellas según `obtenerEstrellasMedias()`, total de opiniones y barras horizontales porcentuales por cada nivel (`5★` a `1★`, `obtenerPorcentajeEstrellas()`).
  - **Listado *Lo que dicen tus pasajeros*:** tarjetas por `Resena` con foto o inicial del pasajero, fecha (`dd/MM/yyyy`), puntuación en estrellas (`1..5`), chip de ruta (`origenTrayecto → destinoTrayecto` si hay datos), comentario (`max-w-[70ch]`) y chips de etiquetas separados por comas mediante `parseTags(resena.tags)`.
  - **Estados de contingencia:** skeleton de carga (`isLoadingOpiniones`), error inline con botón *Reintentar* (`opinionesError`) y estado vacío (*"Aún no tienes opiniones"*).

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/perfil/me` | `Bearer JWT` | **Out:** `PerfilMeResponse` | Un `404` se interpreta como perfil pendiente (`perfilCompletado = false`) usando `ServiceAuth.currentUser()` como fallback sin mostrar error. Otros errores activan `loadError`, botón *Reintentar* y `ToastService.error`. |
| `POST` | `api/perfil` | `Bearer JWT` | **In:** `PerfilApp`<br>**Out:** `PerfilApp` directo o envuelto en `{ perfilApp \| perfil \| data }` | Extrae `string` directo o `mensaje ?? message ?? detail ?? title` (o `status === 0` sin conexión) y notifica con `ToastService.error`. |
| `GET` | `api/medallas/me` | `Bearer JWT` | **Out:** `MedallaDto[]` | Error inline con botón *Reintentar* sin ocultar el resto del perfil. |
| `GET` | `api/conductores/{conductorUsuarioId}/resenas` | `Bearer JWT` *(vía interceptor)* | **Out:** `ResumenResenasConductor` | Error inline en la pestaña `Opiniones` con botón *Reintentar* sin afectar a `Mi perfil`. |

> **Nota sobre `ServiceValoraciones`:** además de `getResenasConductor(conductorUsuarioId)`, `ServiceValoraciones` expone `crearValoracion(valoracion: CrearValoracion)` (`POST api/valoraciones`) para que los pasajeros evalúen a sus conductores desde el flujo de actividad/trayectos.

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Campos base (`perfilForm`):**
  - `telefono`: obligatorio, patrón `/^[0-9+\s()-]{7,20}$/`.
  - `bio`: opcional, `Validators.maxLength(500)` con contador visible `X/500`.
  - `esConductor`: `boolean` (`false` por defecto).
- **Validadores dinámicos cuando `esConductor === true` (`applyConductorValidators`):**
  - Muestra el bloque *Datos del vehículo* y exige (`Validators.required`, `Validators.maxLength(50)`) en `marcaCoche`, `modeloCoche`, `colorCoche` y `matricula`.
  - `plazasCoche`: obligatorio entre `1` y `9` (se inicializa a `4` si era `< 1`).
  - Al guardar, `matricula` se normaliza a mayúsculas (`toUpperCase()`).
- **Cuando `esConductor === false`:**
  - Oculta los campos del vehículo y limpia sus validadores.
  - Al enviar el `POST`, envía `null` en `marcaCoche`, `modeloCoche`, `colorCoche`, `matricula` y `0` en `plazasCoche`.
- **Selector de marca de coche + opción `"Otro"`:**
  - `marcasComunes` incluye 25 marcas predefinidas más `MARCA_OTRA = 'OTRO'`.
  - Al elegir `'OTRO'`, se exige `marcaCochePersonalizada` (`Validators.required`, `maxLength(50)` si `esConductor === true`) y su valor se envía como `marcaCoche`.
  - Al precargar un perfil existente (`patchFormFromPerfil`), busca coincidencia insensible a mayúsculas/minúsculas en `marcasComunes`; si no existe, selecciona `'OTRO'` y rellena `marcaCochePersonalizada`.
- **Visibilidad de pestañas y fallback de avatar:**
  - La pestaña `Opiniones` solo se renderiza cuando el perfil está completado y `esConductor() === true`; si al editar el usuario desactiva `esConductor`, la vista regresa automáticamente a `'perfil'`.
  - Si `usuarioResumen()?.imagen` es nulo o falla `(error)`, muestra la inicial del nombre sobre `bg-black text-white`.
- **Tests unitarios (`perfil-component.spec.ts`):**
  - `7` tests en Vitest que cubren: bienvenida onboarding ante `404`, carga de perfil completo, validadores dinámicos de `esConductor`, envío de payload exacto, actualización inmediata cuando `POST` devuelve `null`, soporte de marca `'OTRO'` y renderizado de vitrina de medallas conseguidas/pendientes. *(Nota: la pestaña `Opiniones` aún no cuenta con tests unitarios dedicados en `perfil-component.spec.ts`).*

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-06: Separación de Reputación (`Opiniones`) en Pestaña Dedicada y Vitrina Monocroma Editorial
- **Contexto:** Al añadir el resumen de valoraciones y reseñas recibidas a `/perfil`, apilar las reseñas debajo de los datos del vehículo y de la vitrina de medallas sobrecargaba verticalmente la vista principal y mezclaba datos editables de cuenta con reputación pública de solo lectura. Además, las tarjetas de medallas necesitaban integrarse en la nueva paleta editorial clara de **T-Llevo**.
- **Decisión:** Organizar la vista completada de conductores en dos pestañas (`Mi perfil` y `Opiniones`) accesibles también desde el badge de puntuación media en cabecera, unificar la vitrina de medallas en diseño editorial claro (`border-black` frente a `opacity-75` + barra negra) y derivar métricas agregadas de reseñas mediante `computed()` como respaldo ante respuestas parciales del backend.
- **Consecuencias:** Mantiene `Mi perfil` compacto y centrado en contacto, vehículo y logros, aísla los errores de carga entre perfil, medallas y opiniones, y garantiza que el desglose por estrellas siempre sea consistente incluso si el endpoint omite totales precalculados.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Usuario nuevo en `/perfil`** | Entrar a `/perfil` con `perfilCompletado === false` (o `404` en `api/perfil/me`). | Muestra tarjeta de bienvenida con botón **Completar perfil**; con `/perfil?completar=1`, abre el formulario directamente. |
| **Toggle conductor desactivado** | Rellenar teléfono válido, dejar `esConductor = false` y guardar. | No exige datos de coche; envía `plazasCoche: 0` y campos de coche en `null`; no muestra pestaña `Opiniones`. |
| **Toggle conductor activado** | Activar `esConductor = true` e intentar guardar vacío. | Muestra errores en marca, modelo, color, matrícula y plazas (`1..9`), más toast `Formulario incompleto`. |
| **Marca de coche personalizada** | Elegir `Otro (especificar marca)`, escribir `"Polestar"` y guardar. | Muestra el campo obligatorio `marcaCochePersonalizada` y el `POST` envía `"marcaCoche": "Polestar"`. |
| **Guardado sin recarga** | Editar perfil existente y pulsar **Guardar perfil**. | La vista de lectura muestra al instante los datos actualizados, desaparece la franja negra del menú y aparece `ToastService.success`. |
| **Vitrina de medallas editorial** | Abrir `/perfil` con `perfilCompletado === true`. | Conseguidas con borde negro, badge verde `Conseguida` y fecha `DD/MM/AAAA`; pendientes atenuadas con barra negra `progreso / objetivo`; error aislado con *Reintentar*. |
| **Sección de valoraciones / reseñas** | Abrir `/perfil` como conductor con reseñas y pulsar **Opiniones** o el pill `★ X.X (N)`. | Muestra media global, estrellas, barras de desglose `5★..1★`, listado de reseñas con ruta (`origen → destino`), comentario y tags, o estado vacío si no hay reseñas. |
| **Tests del componente** | Revisar `perfil-component.spec.ts` (`npx ng test --watch=false`). | Contiene `7` tests en Vitest para onboarding, validaciones, guardado, marca `'OTRO'` y vitrina de medallas. |
