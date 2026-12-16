# 📅 FE-H10: Home, Catálogo de Eventos y Hub de Publicación

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Implementar la página principal editorial de **T-Llevo** (`/`), el catálogo público de eventos con filtros locales (`/eventos`), la ficha de detalle e inscripción con listado de coches compatibles (`/eventos/:id`), el formulario de creación de eventos con vista previa en vivo (`/crear-evento`) y el hub unificado de publicación (`/publicar`) que aloja en modo embebido tanto trayectos como eventos.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/evento.ts` | Interfaces `Evento`, `EventoDetalle`, `CrearEventoDto` y `EventoDto`. |
| `frontend/src/app/services/service.eventos.ts` | Cliente HTTP (`providedIn: 'root'`) para `getEventos()` (`SKIP_TOKEN`), `getEventoPorId(id)`, `crearEvento(payload)`, `asistirEvento(id)` y `cancelarAsistencia(id)`. |
| `frontend/src/app/components/home-component/home-component.ts` / `.html` / `.css` / `.spec.ts` | Landing editorial `/` con hero, accesos principales (*Explorar trayectos*, *Eventos Tajamar*, *Ayuda S.O.S.*), sección de 3 pasos (*Busca*, *Reserva*, *Disfruta*) y CTA final conectado a `ServiceAuth.logged()`. |
| `frontend/src/app/components/eventos-component/eventos-component.ts` / `.html` / `.css` / `.spec.ts` | Catálogo `/eventos` con búsqueda por texto (nombre o lugar), filtro por fecha local, fallback de portada `16:9` y enlace a `/eventos/:id` y `/publicar?tipo=evento`. |
| `frontend/src/app/components/evento-detalle-component/evento-detalle-component.ts` / `.html` / `.css` / `.spec.ts` | Ficha `/eventos/:id` con alta/baja de asistencia (`asistirEvento` / `cancelarAsistencia`), detección de cierre por fecha/estado y sección de coches disponibles hacia el evento (`ServiceTrayectos.buscarTrayectos`). |
| `frontend/src/app/components/crear-evento-component/crear-evento-component.ts` / `.html` / `.css` / `.spec.ts` | Formulario de creación de eventos (`/crear-evento` y modo `@Input` signal `embedded` en `/publicar`), validación de fecha futura y URL opcional, botón `"Usar Tajamar"` y tarjeta de vista previa en vivo. |
| `frontend/src/app/components/publicar-component/publicar-component.ts` / `.html` / `.css` / `.spec.ts` | Hub unificado `/publicar` (`AuthGuard`) con selector por pestañas `Trayecto` / `Evento` sincronizado con `?tipo=evento` que renderiza `<app-crear-trayectos-component [embedded]="true">` o `<app-crear-evento-component [embedded]="true">`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/evento.ts`) y Servicio (`ServiceEventos`)

- `Evento`: `{ id, nombre, inicio, lugar, imagen, activo, totalAsistentes }` (listado en `/eventos`).
- `EventoDetalle`: amplía con `{ descripcion, organizador: { id, nombre } | null, inscrito }` (detalle en `/eventos/:id`).
- `CrearEventoDto` / `EventoDto`: payload de creación `{ nombre, inicio, lugar, imagen, descripcion }` y respuesta `{ id, nombre, inicio, lugar, imagen, descripcion }`.
- `ServiceEventos` (`providedIn: 'root'`):
  - `getEventos()`: `GET api/eventos` con `HttpContext().set(SKIP_TOKEN, true)`.
  - `getEventoPorId(id)`: `GET api/eventos/{id}` (permite que el interceptor adjunte el JWT cuando hay sesión para resolver `inscrito`).
  - `crearEvento(payload)`: `POST api/eventos`.
  - `asistirEvento(id)`: `POST api/eventos/{id}/asistir` (`{}`).
  - `cancelarAsistencia(id)`: `DELETE api/eventos/{id}/asistir`.

### 2. Página de Aterrizaje (`HomeComponent` en `/`)

`HomeComponent` (`standalone: false`) inyecta `ServiceAuth` (`auth`) y presenta la identidad editorial clara de **T-Llevo**:

- **Hero:** badge `MOVILIDAD COMPARTIDA · TAJAMAR`, titular *"Tu camino a Tajamar, mejor en compañía."*, CTA primario `Buscar trayecto` (`/trayectos`), CTA secundario `Publicar viaje` (dirige a `/trayectos/nuevo` si `auth.logged()` o `/login` en caso contrario) y tarjeta resumen derecha *En marcha hoy*.
- **Accesos principales (`DESCUBRE T-LLEVO`):** tres tarjetas hacia `/trayectos` (*Encuentra tu trayecto*), `/eventos` (*Eventos Tajamar*) y *Ayuda S.O.S.* *(nota: su enlace actual apunta a `['/alertas-sos']`, mientras que la ruta registrada en `AppRoutingModule` es `/alertas`)*.
- **Cómo funciona (`ASÍ DE FÁCIL`) + CTA final:** tres pasos (`01 Busca`, `02 Reserva`, `03 Disfruta`), bloque negro `"¿Compartimos camino?"` (`auth.logged() ? ['/trayectos/nuevo'] : ['/login']`) y pie `T-Llevo · Tajamar`.

### 3. Catálogo de Eventos (`EventosComponent` en `/eventos`)

- Carga `ServiceEventos.getEventos()` en `ngOnInit()`.
- **Filtrado reactivo en cliente (`eventosFiltrados = computed(...)`):**
  - `busqueda`: filtra por coincidencia parcial (insensible a mayúsculas) sobre `evento.nombre` o `evento.lugar`.
  - `fechaSeleccionada`: compara la fecha local (`YYYY-MM-DD`) construida desde `new Date(evento.inicio)` contra el selector `<input type="date">`.
- **Tarjetas y estados:** cubre skeleton de 3 tarjetas, error con *Reintentar*, estado vacío global con CTA `/publicar?tipo=evento`, estado sin resultados para filtros y rejilla responsive con portada `16:9` (fallback SVG si `imagen` es nula o dispara `(error)` vía `imagenesConError`), badge `Activo` / `Finalizado` y contador de `inscrito` / `inscritos`.

### 4. Detalle, Asistencia y Coches Disponibles (`EventoDetalleComponent` en `/eventos/:id`)

```mermaid
flowchart TD
  A["Ruta /eventos/:id"] --> B{"¿id entero > 0?"}
  B -- "No" --> C["Error: identificador no válido"]
  B -- "Sí" --> D["GET /api/eventos/{id}"]
  D -- "OK" --> E["Renderiza ficha + lanza buscarTrayectos(EventoId, SoloConPlazas=true)"]
  E --> F{"Estado de asistencia"}
  F -- "!auth.logged()" --> G["Enlace Inicia sesión para apuntarte (/login)"]
  F -- "ev.inscrito" --> H["Badge Ya estás inscrito + Cancelar asistencia (DELETE /asistir)"]
  F -- "puedeApuntarse()" --> I["Apuntarme al evento (POST /asistir)"]
  F -- "Cerrado / pasado" --> J["Inscripción cerrada"]
```

- **`puedeApuntarse` (`computed()`):** retorna `true` solo si `ev.activo` es `true` y `new Date(ev.inicio).getTime() > Date.now()`.
- **Actualización optimista y conflictos `409`:** `apuntarse()` y `cancelarAsistencia()` actualizan `inscrito` y `totalAsistentes` en memoria tras confirmar el servidor; si `apuntarse()` recibe `409`, muestra `ToastService.warning` y recarga el evento (`cargarEvento()`).
- **Coches hacia el evento:** `cargarTrayectos()` consulta `ServiceTrayectos.buscarTrayectos({ EventoId: this._eventoId, SoloConPlazas: true, Pagina: 1, TamanoPagina: 50 })`. Si `auth.logged()` es `true`, ofrece el botón **Publicar mi coche** hacia `/trayectos/nuevo?eventoId={{ ev.id }}`.

### 5. Creación de Eventos y Hub Unificado (`/crear-evento` y `/publicar`)

```mermaid
flowchart LR
  P["PublicarComponent (/publicar?tipo=...)"] --> T{"tipoActivo()"}
  T -- "trayecto (default)" --> CT["<app-crear-trayectos-component [embedded]='true'>"]
  T -- "evento (?tipo=evento)" --> CE["<app-crear-evento-component [embedded]='true'>"]
  CE --> API["POST /api/eventos -> navigate(['/'])"]
```

- **`PublicarComponent` (`/publicar`):** lee `?tipo=evento` de `ActivatedRoute.queryParamMap` (`takeUntilDestroyed`) para activar `'evento'` o `'trayecto'` (por defecto). Al cambiar entre pestañas (`seleccionarTipo()`), actualiza `tipoActivo` y sincroniza la URL mediante `queryParamsHandling: 'merge'`.
- **`CrearEventoComponent` (`/crear-evento` o embebido):**
  - Actualmente implementa exclusivamente el flujo de **creación** de eventos (`POST api/eventos`), sin modo edición.
  - Dispone de `embedded = input<boolean>(false)` para ocultar el enlace *Volver a eventos* y la cabecera `<h1>` al mostrarse dentro de `/publicar`.
  - Incluye vista previa en vivo (`<aside>`) actualizada mediante suscripciones `valueChanges` (`nombrePreview`, `inicioPreview`, `lugarPreview`, `imagenPreview`, `descripcionPreview`) y `fechaFormateadaPreview` (`formatFechaHoraEs`), con detección de error de carga de imagen.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/eventos` | `Público / SKIP_TOKEN` | **Out:** `Evento[]` | Fija `error` con `extractApiErrorMessage()` y botón *Reintentar* en `/eventos`. |
| `GET` | `api/eventos/{id}` | `Público / Bearer JWT opcional` *(vía interceptor)* | **Out:** `EventoDetalle` | Fija `error` con `extractApiErrorMessage()` y botón *Reintentar* en `/eventos/:id`. |
| `POST` | `api/eventos` | `Bearer JWT` | **In:** `CrearEventoDto`<br>**Out:** `EventoDto` | Fija `submitError` inline + `ToastService.error(..., 'Error al publicar evento')`. |
| `POST` | `api/eventos/{id}/asistir` | `Bearer JWT` | **In:** `{}`<br>**Out:** `void` | En `409` muestra `ToastService.warning` y recarga `cargarEvento()`; otros errores lanzan `ToastService.error`. |
| `DELETE` | `api/eventos/{id}/asistir` | `Bearer JWT` | **Out:** `void` | `ToastService.error` con `extractApiErrorMessage()`. |
| `GET` | `api/trayectos` | `Público / SKIP_TOKEN` | **Query:** `EventoId`, `SoloConPlazas: true`, `Pagina: 1`, `TamanoPagina: 50`<br>**Out:** `TrayectoResumenDtoResultadoPaginadoDto` | Error inline dentro del bloque de coches disponibles con *Reintentar* sin ocultar la ficha del evento. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Validaciones de `CrearEventoComponent.eventoForm`:**
  - `nombre`: obligatorio, `Validators.maxLength(150)`.
  - `inicio`: obligatorio, `fechaFuturaValidator` (exige fecha válida no anterior a `Date.now() - 60_000`) y `[min]="minFechaInicio()"`; al enviar se serializa en ISO UTC (`fechaInicio.toISOString()`).
  - `lugar`: obligatorio, `Validators.maxLength(150)`; botón rápido `"Usar Tajamar"`.
  - `imagen`: opcional; si tiene contenido exige esquema `http://` o `https://` (`urlOpcionalValidator`) y `Validators.maxLength(500)`.
  - `descripcion`: obligatorio, `Validators.maxLength(1000)` con contador en vivo `X/1000`.
  - **Tras publicar con éxito:** muestra `ToastService.success('El evento ya aparece en el tablón de T-Llevo.', 'Evento publicado')` y navega a `'/'`.
- **Inscripción en `/eventos/:id`:**
  - Solo usuarios autenticados pueden inscribirse (`apuntarse()`) o cancelar (`cancelarAsistencia()`); el botón de inscripción exige `evento.activo === true` y fecha futura (`puedeApuntarse()`).
  - **Detalle de enlace en `HomeComponent`:** la tarjeta *Ayuda S.O.S.* de `home-component.html` apunta a `['/alertas-sos']` mientras que la ruta declarada en `AppRoutingModule` es `/alertas`.
- **Tests unitarios (Vitest):**
  - `home-component.spec.ts` (`1` test), `eventos-component.spec.ts` (`1` test), `evento-detalle-component.spec.ts` (`1` test), `crear-evento-component.spec.ts` (`1` test) y `publicar-component.spec.ts` (`1` test).

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-15: Hub Unificado `/publicar` con Formularios Embebidos (`embedded`)
- **Contexto:** Existían dos flujos de publicación independientes (`/trayectos/nuevo` y `/crear-evento`), lo que obligaba al usuario a recordar rutas distintas desde el menú principal.
- **Decisión:** Crear `PublicarComponent` en `/publicar` con conmutación sincronizada en URL (`?tipo=evento`) y dotar tanto a `CrearTrayectosComponent` como a `CrearEventoComponent` del input `embedded = input<boolean>(false)` para reutilizar los formularios sin duplicar código ni cabeceras.
- **Consecuencias:** Unifica el punto de entrada desde la barra de navegación y conserva las rutas directas (`/trayectos/nuevo`, `/crear-evento`) para enlaces profundos como `?eventoId=` desde el detalle de un evento.

### ADR-16: Filtrado Local en `/eventos` y Carga Desacoplada de Coches en `/eventos/:id`
- **Contexto:** El endpoint `GET api/eventos` devuelve el listado completo de eventos sin parámetros de paginación/búsqueda, mientras que `/eventos/:id` necesita mostrar la ficha principal rápidamente aunque falle o tarde la búsqueda de coches compartidos.
- **Decisión:** Implementar el filtrado por texto y fecha en cliente con `computed()` en `EventosComponent` y cargar en `EventoDetalleComponent` primero `getEventoPorId(id)` y, de forma independiente, `buscarTrayectos({ EventoId, SoloConPlazas: true })`.
- **Consecuencias:** Filtrado instantáneo sin latencia de red en `/eventos` y aislamiento de errores en `/eventos/:id` (un fallo al listar trayectos no impide inscribirse al evento).

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Landing `/`** | Visitar `/` con y sin sesión iniciada. | Muestra hero, accesos y 3 pasos; *Publicar viaje* y *Publicar mi trayecto* apuntan a `/login` sin sesión y a `/trayectos/nuevo` con sesión. |
| **Catálogo y filtros en `/eventos`** | Entrar en `/eventos`, buscar por nombre o lugar y seleccionar una fecha. | Filtra en tiempo real las tarjetas; muestra fallback SVG si falta portada y permite limpiar filtros o pulsar **Publicar evento** (`/publicar?tipo=evento`). |
| **Inscripción y cancelación en `/eventos/:id`** | Entrar en un evento activo futuro autenticado, pulsar **Apuntarme al evento** y luego **Cancelar asistencia**. | Actualiza `inscrito` y `totalAsistentes`, muestra toasts de confirmación/cancelación y controla `409` recargando el evento. |
| **Coches vinculados y `?eventoId=`** | En `/eventos/:id` con sesión, pulsar **Publicar mi coche**. | Navega a `/trayectos/nuevo?eventoId=<id>` y preselecciona el evento en el formulario de trayectos. |
| **Creación de evento y vista previa** | En `/crear-evento` (o `/publicar?tipo=evento`), rellenar formulario, probar `"Usar Tajamar"` y una URL de imagen. | La tarjeta derecha actualiza título, fecha, lugar, imagen y descripción en vivo; al enviar ejecuta `POST api/eventos` y navega a `/`. |
| **Tests del módulo** | Ejecutar `npx ng test --watch=false` en `frontend/`. | Pasan `home-component.spec.ts` (`1`), `eventos-component.spec.ts` (`1`), `evento-detalle-component.spec.ts` (`1`), `crear-evento-component.spec.ts` (`1`) y `publicar-component.spec.ts` (`1`) en Vitest. |
