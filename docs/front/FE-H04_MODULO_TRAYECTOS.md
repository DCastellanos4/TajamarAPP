# 🚗 FE-H04: Módulo de Trayectos (Buscador, Detalle, Costes Bizum y CRUD)

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(reservas/cola FIFO y `/mi-actividad` en [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md); actualizaciones reactivas SignalR y toasts propios en [FE-H06](FE-H06_SIGNALR_TOASTS.md))*
- **Objetivo:** Permitir a cualquier usuario explorar trayectos diarios de clase o desplazamientos a eventos con filtros sincronizados en la URL, ver cambios de plazas y estado en tiempo real sin recargar, consultar el detalle (incluido el desglose transparente de costes, modal rápido de Bizum y opiniones del conductor), y permitir a los conductores autenticados publicar (en ruta dedicada o embebido en `/publicar`), editar y cancelar sus propios trayectos.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/trayecto.ts` | Constantes (`TIPO_TRAYECTO_OPCIONES`, `MODALIDAD_OPCIONES`, `TURNO_OPCIONES` con `value: 'Manana'`, `DIAS_SEMANA_OPCIONES`, `ESTADO_TRAYECTO_ESTILOS`) e interfaces DTO (`TrayectoResumenDto` con `tieneRescateSOS?`, `TrayectoDetalleDto`, `ConductorResumenDto`, `EstimacionCosteDto`, `CrearTrayectoDto`, `EditarTrayectoDto`, `EventoOpcion`). |
| `frontend/src/app/utils/trayecto.helpers.ts` | Extracción de errores/códigos HTTP (`extractApiErrorMessage` con `404` parametrizable, `extractApiErrorCode`), formateo `es-ES` (`formatFechaHoraEs`, `formatEurosEs`, `formatImporteBizumCopia`, `formatNumeroEs`), utilidades Bizum (`normalizeTelefonoBizum`, `buildConceptoBizumCorto`, `copyTextToClipboard`), fechas ISO locales y badges (`getTurnoLabel`, `getReservaEstadoBadge`, `buildWhatsAppUrl`). |
| `frontend/src/app/services/service.trayectos.ts` | Cliente HTTP para búsqueda paginada, detalle, cálculo de coste, creación, edición, borrado, `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/services/service.trayecto-eventos.ts` | Adaptador HTTP público (`SKIP_TOKEN`) y de solo lectura (`getEventosDisponibles()`) que filtra eventos activos y futuros para poblar el selector de trayectos. |
| `frontend/src/app/components/trayectos-component/trayectos-component.ts` / `.html` / `.spec.ts` | Listado buscador paginado (`/trayectos`), filtros sincronizados con URL, suscripción SignalR por tarjetas visibles, refresco silencioso y *fade-out* de `300 ms` al cancelarse un viaje en vivo. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` / `.spec.ts` | Vista editorial clara `/trayectos/:id`, estado `404`, acciones de propietario, reservas/cola (`ServiceReservas`), `<app-confirm-modal-component>`, integración de `<app-coste-bizum-component>`, sección de opiniones del conductor (`ServiceValoraciones`) y tiempo real SignalR. |
| `frontend/src/app/components/coste-bizum-component/coste-bizum-component.ts` / `.html` / `.css` / `.spec.ts` | Bloque de costes transparentes (`Aportación estimada · Gasolina`), escenario de coche lleno, privacidad de teléfono Bizum, modal rápido de pago con copia en un clic y reacción en vivo ante cambios de importe o cancelación. |
| `frontend/src/app/components/crear-trayectos-component/crear-trayectos-component.ts` / `.html` / `.spec.ts` | Formulario dual Crear / Editar (`/trayectos/nuevo`, `/trayectos/:id/editar`) con modo `@Input` signal `embedded = input<boolean>(false)` para integrarse dentro de `/publicar`, *segmented control* (`Trayecto general` / `Para un evento`), `<app-evento-selector-component>`, autocompletado no destructivo, stepper `− / +` y calculadora de coste. |
| `frontend/src/app/components/evento-selector-component/` (`.ts` / `.html` / `.spec.ts`) | Selector visual desacoplado (`EventoOpcion[]`) con miniatura/fallback de calendario, buscador local si hay `> 6` eventos, navegación por teclado/ARIA, *popover* en escritorio y *bottom sheet* en móvil. |
| `frontend/src/app/components/confirm-modal-component/` | Modal reutilizable usado para eliminar trayectos y gestionar confirmaciones/información de reservas y cola. |
| `frontend/src/app/app-routing-module.ts` | Registra `/trayectos`, `/trayectos/nuevo`, `/trayectos/:id`, `/trayectos/:id/editar` y `/publicar` (`PublicarComponent`). |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Constantes, DTOs y Helpers (`models/trayecto.ts` y `utils/trayecto.helpers.ts`)

Las opciones de selección y estados están centralizados en `models/trayecto.ts`:

- `TIPO_TRAYECTO_OPCIONES`: `'Puntual'`, `'Recurrente'`.
- `MODALIDAD_OPCIONES`: `'SoloIda'`, `'SoloVuelta'`, `'IdaYVuelta'`.
- `TURNO_OPCIONES`: `{ value: 'Manana', label: 'Mañana' }`, `{ value: 'Tarde', label: 'Tarde' }` *(se usa `'Manana'` sin `ñ` para coincidir con los filtros del backend)*.
- `DIAS_SEMANA_OPCIONES`: códigos `'L'`, `'M'`, `'X'`, `'J'`, `'V'`, `'S'`, `'D'` (`Lunes`..`Domingo`).
- `TrayectoResumenDto`: incluye `tieneRescateSOS?: boolean` para señalizar trayectos originados en rescates S.O.S.
- `EstimacionCosteDto`: `{ distanciaKm, costeTotalTrayecto, plazasOcupadas, costePorPlaza, conceptoBizum, telefonoBizum, ahorroEstimadoVsTaxi, co2AhorradoKg }`.

Helpers añadidos en `trayecto.helpers.ts` para costes y Bizum:

- `formatEurosEs(valor)`: formatea con 2 decimales en `es-ES` y sufijo `€`.
- `formatImporteBizumCopia(valor)`: formatea con 2 decimales en `es-ES` sin separador de miles (`useGrouping: false`) para pegado limpio en apps bancarias.
- `normalizeTelefonoBizum(telefono)`: recorta y elimina espacios en blanco.
- `buildConceptoBizumCorto(conceptoRaw, destino?, fechaHoraSalida?)`: acota el concepto a un máximo de `35` caracteres (`BIZUM_CONCEPTO_MAX_LENGTH`), generando el formato `T-Llevo <lugar> <DDMes>` si el texto original supera el límite.
- `copyTextToClipboard(texto)`: utiliza `navigator.clipboard.writeText` con fallback automático mediante `<textarea>` oculto y `document.execCommand('copy')`.
- `formatNumeroEs(valor, decimales)`: formatea distancia y kg de CO₂ en `es-ES`.

### 2. Listado, URL y Plazas en Vivo (`TrayectosComponent`)

- `ngOnInit()` se suscribe a `this._route.queryParamMap` (`takeUntilDestroyed`) para hidratar el `FormGroup` de filtros (`Origen`, `Destino`, `Fecha`, `SoloConPlazas`, `TipoTrayecto`, `Modalidad`, `Turno`, `EventoId`), `paginaActual` (mínimo `1`) y `tamanoPagina` (`1..100`, defecto `9`).
- Cada búsqueda, cambio de `SoloConPlazas`, limpieza o cambio de página actualiza la URL con `this._router.navigate([], { relativeTo: this._route, queryParams })`.
- El botón **Más filtros** muestra el contador `filtrosAvanzadosActivos()` y se despliega automáticamente si la URL llega con filtros avanzados activos.
- **Tiempo real (SignalR):**
  - `sincronizarSuscripcionesTrayectos(ids)` se une a los grupos `trayecto_{id}` visibles y sale de los que desaparecen al filtrar, paginar o destruir el componente.
  - `onPlazasActualizadas` → `aplicarCambioPlazas()`: ignora tarjetas en retirada (`isRemoving`); si `estadoTrayecto === 'Cancelado'` delega en `aplicarEstadoTrayecto(trayectoId, 'Cancelado')`; en el resto ejecuta `refrescarTrayectoSilencioso()` (`GET /api/trayectos/{id}`) para sincronizar `plazasTotales` sin descuadres transitorios y dispara `.animate-seat-pulse`.
  - `onTrayectoCancelado` → `iniciarEliminacionConFade()`: marca la tarjeta como `'Cancelado'` con `0` plazas, se desuscribe del grupo, aplica transición de salida (`opacity-0 scale-95 pointer-events-none`) y tras `300 ms` la retira de `elementos` restando `1` a `totalRegistros`.

### 3. Detalle Editorial Claro, Reseñas y Acciones (`TrayectoDetalleComponent`)

`TrayectoDetalleComponent` (`/trayectos/:id`) adopta el diseño editorial claro (`bg-white text-black font-sans`):

- Lee `:id` desde `ActivatedRoute.paramMap`. Si no es un entero positivo o el backend responde `404`, activa `notFound` y renderiza el estado `404`.
- `esPropietario` (`computed()`): `Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario)`.
- `getEstadoInfo()` aplica badges en estética clara: `rose-50` / `#c81e1e` (`Cancelado`), `#f3f3f3` (`Finalizado`), `amber-50` (`Completo` o `0` plazas) y `emerald-50` (`Activo`).
- **Acciones y `<app-confirm-modal-component>`:** gestionadas por `modalAccion` (`'ELIMINAR_TRAYECTO' | 'CANCELAR_RESERVA' | 'SALIR_COLA' | 'UNIRSE_COLA' | 'RESERVAR_PLAZA' | null`). Para el propietario oculta *Reservar* / *Cola* y muestra *Editar*, *Eliminar* y *Ver pasajeros* (`/mi-actividad?tab=viajes`).
- **Opiniones sobre el conductor:** al cargar el detalle, `cargarDetalle()` ejecuta en paralelo `cargarEstadoReservaUsuario(id)` y `cargarResenasConductor(detalle.conductor.idUsuario)` (`ServiceValoraciones.getResenasConductor`). Renderiza tarjetas de reseña con avatar/inicial, fecha `dd/MM/yyyy`, estrellas, comentario, tags (`parseTags()`), skeleton, error aislado con *Reintentar* y estado vacío.
- **Tiempo real (SignalR):** suscrito a `trayecto_{id}`. Ante `onPlazasActualizadas` con `'Cancelado'`, fija `estado: 'Cancelado'` y `plazasDisponibles: 0` al instante con pulso; en cambios activos ejecuta `refrescarDetalleSilencioso(id)`. Ante `onPromocionCola` o `onTrayectoCancelado`, ejecuta `refrescarEstado(id)` para sincronizar `miReservaActiva`.

### 4. Desglose de Costes y Pago Rápido por Bizum (`CosteBizumComponent`)

`TrayectoDetalleComponent` delega la sección financiera en `<app-coste-bizum-component>`:

- **Signal inputs (`input()`):** `estimacionCoste`, `estadoTrayecto` (def. `'Activo'`), `plazasTotales` (def. `0`), `puedePagarBizum` (`estaConfirmado() && !esPropietario()`), `conductorNombre`, `destino`, `fechaHoraSalida`.
- **Desglose transparente:**
  - Muestra la aportación estimada por persona (`importeFormateado`), número de personas en el reparto (`Math.max(1, plazasOcupadas + 1)`), distancia en km, total del trayecto, ahorro frente a taxi y kg de CO₂ ahorrados.
  - Si `plazasOcupadas === 0 && plazasTotales > 0`, calcula `escenarioCocheLleno` (`Baja hasta X € si se llenan las N plazas`).
- **Privacidad y disponibilidad del botón Bizum:**
  - `mostrarBloqueBizum` solo es `true` cuando existe `estimacionCoste`, `puedePagarBizum()` es `true` y el trayecto no está `'Cancelado'`.
  - Si el pasajero no tiene plaza confirmada, es el conductor o no ha iniciado sesión, el botón **Pagar con Bizum** y el teléfono permanecen ocultos. Si `puedePagarBizum()` es `true` pero el conductor no tiene teléfono configurado, muestra aviso informativo.
- **Modal rápido de Bizum (`abrirPagoBizum()`):**
  - Copia el teléfono limpio automáticamente al abrir sin disparar un toast competidor, mostrando el badge integrado `"✓ Teléfono copiado al portapapeles"` si la copia tuvo éxito.
  - Presenta importe, teléfono y `conceptoCorto` (`≤ 35` caracteres) con botones individuales de copia (`copiarCampo('importe' | 'telefono' | 'concepto')`) y feedback de `2000 ms` (`✓ Copiado`), más una guía en 2 pasos para el envío en la app bancaria.
  - Se cierra con `Escape`, clic en backdrop o botón *Listo*.
- **Reacción en vivo (`effect()`):** mientras el modal está abierto, si `costePorPlaza` varía (`≥ 0.005`), muestra un aviso contextual (*"Importe actualizado al unirse un compañero"* o *"Importe actualizado al liberarse una plaza"*); si `estadoTrayecto()` cambia a `'Cancelado'`, cierra el modal automáticamente y muestra `ToastService.warning('El viaje ha sido cancelado, no realices el envío.', 'Trayecto cancelado')`.

### 5. Formulario Dual Crear / Editar y Modo `embedded` (`CrearTrayectosComponent`)

```mermaid
flowchart TD
  A["Ruta /trayectos/nuevo, /trayectos/:id/editar o /publicar (embedded=true)"] --> B{"¿Tiene parámetro :id?"}
  B -- "No (Creación)" --> C["GET /api/perfil/me (+ lee ?eventoId= opcional)"]
  C --> D{"¿perfilCompletado && esConductor?"}
  D -- "No" --> E["Bloquear formulario + CTA /perfil?completar=1"]
  D -- "Sí" --> F["Precargar plazasTotales + validar fecha futura + cargarEventos()"]
  B -- "Sí (Edición)" --> G["GET /api/trayectos/:id"]
  G --> H{"¿currentUser.idUsuario == conductor.idUsuario?"}
  H -- "No" --> I["Bloquear edición (Acceso denegado)"]
  H -- "Sí" --> J["Precargar datos + destino obligatorio + mostrar tipo/evento/estado bloqueados"]
```

- **Modo embebido (`embedded = input<boolean>(false)`):**
  - Cuando `PublicarComponent` (`/publicar`) renderiza `<app-crear-trayectos-component [embedded]="true">`, el componente omite el wrapper de página completa (`min-h-[calc(100vh-4rem)] ... max-w-5xl`), oculta el enlace superior de retorno (`@if (!embedded())`) y oculta la cabecera `<h1>` propia para integrarse limpiamente bajo el selector *Trayecto / Evento* de `/publicar`.
  - Cuando se accede directamente por `/trayectos/nuevo` o `/trayectos/:id/editar`, `embedded()` es `false` y renderiza el layout completo con navegación de vuelta y cabecera editorial.

### 6. Selector de Eventos Desacoplado (`EventoSelectorComponent`)

- **Inputs:** `eventos: EventoOpcion[]`, `selectedId: number | null`, `loading: boolean`, `errorMessage: string`, `disabled: boolean` *(los tres últimos como `@Input()` clásicos; usar `fixture.componentRef.setInput(...)` en Vitest)*.
- **Outputs:** `selectedChange: EventEmitter<EventoOpcion | null>` y `retry: EventEmitter<void>`.
- **Comportamiento UI:** opción superior `"Ninguno · Trayecto general"`, miniatura `44×44` con fallback de badge día/mes (`getEventoFechaBadge`), buscador local sin tildes visible si `eventos.length > 6`, accesibilidad ARIA (`listbox`/`option`) y teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`). En móvil (`< 640 px`) abre como *bottom sheet* (`fixed inset-x-0 bottom-0`) y en escritorio (`≥ 640 px`) como *popover* bajo el trigger (sin `backdrop-blur-md` en el contenedor padre para evitar atrapar nodos `fixed`).
- **Preselección opcional por `?eventoId=`:** en creación, `CrearTrayectosComponent` lee `ActivatedRoute.snapshot.queryParamMap.get('eventoId')` (`_eventoIdQueryPendiente`) y, al completarse `cargarEventos()`, si coincide con un evento disponible, activa automáticamente `modoTrayecto('evento')` y llama a `onEventoSeleccionado()`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/trayectos` | `Público / SKIP_TOKEN` | **Query (solo con valor):** `Origen`, `Destino`, `Fecha`, `TipoTrayecto`, `Modalidad`, `Turno`, `EventoId`, `SoloConPlazas`, `Pagina` (def. `1`), `TamanoPagina` (def. `9`)<br>**Out:** `TrayectoResumenDtoResultadoPaginadoDto` | Tarjeta de error con botón *Reintentar* y `ToastService.error`. |
| `GET` | `api/trayectos/{id}` | `Público / SKIP_TOKEN` | **Out:** `TrayectoDetalleDto` | Estado dedicado `404`; otros errores muestran `loadError` con *Reintentar* y toast. |
| `GET` | `api/trayectos/calcular-coste` | `Bearer JWT` *(vía interceptor)* | **Query:** `origen`, `destino`, `plazas` (`1..9`)<br>**Out:** `EstimacionCosteDto` | `ToastService.error` si falla el cálculo. |
| `GET` | `api/trayectos/mis-viajes` | `Bearer JWT` | **Out:** `TrayectoResumenDto[]` | Consumido por `MiActividadComponent` (ver [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md)). |
| `GET` | `api/trayectos/{id}/pasajeros` | `Bearer JWT` | **Out:** `PasajerosTrayectoDto` | Consumido por el desplegable de pasajeros en `MiActividadComponent` (ver [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md)). |
| `POST` | `api/trayectos` | `Bearer JWT` | **In:** `CrearTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`201`) | Extrae `mensaje ?? detail ?? title ?? message` (o primer error de `ModelState`), muestra alerta inline y `ToastService.error`. |
| `PUT` | `api/trayectos/{id}` | `Bearer JWT` | **In:** `EditarTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`200`) | Igual extracción de error (`400`/`403`/`404`) con alerta inline + toast. |
| `DELETE` | `api/trayectos/{id}` | `Bearer JWT` | **Out:** confirmación `200` | `ToastService.error` si falla; al completar, toast de éxito y navegación a `/trayectos`. |
| `GET` | `api/eventos` | `Público / SKIP_TOKEN` | **Out:** `EventoOpcion[]` *(filtrado por activos y fecha futura en `ServiceTrayectoEventos`)* | Error inline con *Reintentar* dentro del selector; no bloquea publicar un trayecto general. |
| `GET` | `api/conductores/{conductorUsuarioId}/resenas` | `Bearer JWT` *(vía interceptor)* | **Out:** `ResumenResenasConductor` | Error inline con *Reintentar* dentro de la sección de opiniones en `/trayectos/:id`. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Listado (`/trayectos`):**
  - Toda la tarjeta enlaza a `/trayectos/:id` sin botones *Editar*/*Eliminar* (`TrayectoResumenDto` no expone `conductorIdUsuario`).
  - Oculta la insignia de estrellas si `conductorTotalResenas === 0 || conductorPuntuacionMedia === null`.
  - Normaliza el turno con `getTurnoTexto()` (`'Manana'` → `'Mañana'`).
- **Detalle (`/trayectos/:id`) y Bizum (`CosteBizumComponent`):**
  - **Privacidad de `telefonoBizum`:** el desglose financiero (coste por plaza, distancia, ahorro vs. taxi y CO₂) es público, pero el botón **Pagar con Bizum** y el teléfono solo se habilitan si `estaConfirmado() && !esPropietario() && estado !== 'Cancelado'`.
  - **Concepto corto Bizum:** nunca supera `35` caracteres (`buildConceptoBizumCorto`).
  - **Modal informativo:** `<app-confirm-modal-component>` enlaza `[infoItems]="modalConfig().infoItems"` en `RESERVAR_PLAZA` y `UNIRSE_COLA`.
- **Formulario Crear / Editar (`/trayectos/nuevo`, `/trayectos/:id/editar` y embebido en `/publicar`):**
  - `origen`: obligatorio, máx. `150` caracteres; botón rápido `"Usar Tajamar"`.
  - `destino`: opcional (`null` si queda vacío) en creación; **obligatorio** (máx. `150` caracteres) en edición; valor inicial `'Tajamar'`.
  - `fechaHoraSalida`: `datetime-local`; en creación bloquea fechas anteriores (`fechaFuturaValidator` con `60 s` de margen); serializa como ISO local sin `Z` (`toLocalIsoSeconds`).
  - `plazasTotales`: entero `1..9` con stepper `− / +` acotado a `maxPlazas()` (`Math.min(9, capacidadCoche)` si hay vehículo; `9` en caso contrario).
  - `diasSemana`: chips interactivos (`L`..`D`), obligatorios (`≥ 1`) cuando `tipoTrayecto !== 'Puntual'`; serializados como `"L,M,X,J,V"` (o `null` si es puntual).
  - **Campos bloqueados en edición:** `tipoTrayecto`, `eventoId` y `estado` en chips de solo lectura.
  - **Modo `Trayecto general` vs `Para un evento` (solo creación):** un *segmented control* alterna ambos modos; pasar a `Para un evento` guarda `_tipoGeneralPrevio` y fuerza `tipoTrayecto = 'Puntual'`. Al volver a `Trayecto general`, limpia el evento y restaura `_tipoGeneralPrevio`.
  - **Autocompletado editable desde evento:** al elegir evento, rellena `destino` y `fechaHoraSalida` (UTC → hora local con `isoUtcToDateTimeLocalInput`) solo si no fueron editados manualmente; si ya había cambios manuales, muestra aviso ámbar con botón `"Aplicar"`.
- **Tests unitarios (Vitest):**
  - `trayectos-component.spec.ts` (`2` tests), `crear-trayectos-component.spec.ts` (`4` tests), `trayecto-detalle-component.spec.ts` (`3` tests), `evento-selector-component.spec.ts` (`4` tests) y `coste-bizum-component.spec.ts` (`4` tests).

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-07: Encapsulamiento del Desglose y Pago Bizum en `CosteBizumComponent`
- **Contexto:** `TrayectoDetalleComponent` concentraba lógica de detalle del viaje, reservas/cola, SignalR y reseñas. Añadir el modal rápido de Bizum, la copia con fallback al portapapeles, el acotamiento del concepto a `35` caracteres y la reacción en vivo ante cambios de ocupación o cancelaciones habría sobrecargado el componente padre.
- **Decisión:** Extraer `<app-coste-bizum-component>` con Signal Inputs (`input()`) y un `effect()` reactivo que monitoriza `estadoTrayecto()` y `costePorPlaza` mientras el modal está abierto, dejando en `TrayectoDetalleComponent` únicamente la regla de visibilidad `[puedePagarBizum]="estaConfirmado() && !esPropietario()"`.
- **Consecuencias:** Aísla la lógica de portapapeles/formateo (`trayecto.helpers.ts`), protege el teléfono del conductor frente a usuarios no confirmados y garantiza que el pasajero no envíe un Bizum sobre un viaje recién cancelado o con un importe desactualizado.

### ADR-08: Reutilización de `CrearTrayectosComponent` mediante `[embedded]="true"`
- **Contexto:** Al introducir la pantalla unificada `/publicar` (`PublicarComponent`) para publicar tanto trayectos como eventos, el usuario necesitaba el mismo formulario de creación sin duplicar validaciones, autocompletado de eventos ni cálculo de costes, pero sin doble cabecera ni enlaces de navegación redundantes.
- **Decisión:** Incorporar `embedded = input<boolean>(false)` en `CrearTrayectosComponent` para adaptar el contenedor, ocultar el botón de retorno y omitir el `<h1>` cuando se renderiza embebido dentro de `PublicarComponent`, manteniendo intactas las rutas directas `/trayectos/nuevo` y `/trayectos/:id/editar`.
- **Consecuencias:** Cero duplicación de código entre `/publicar` y `/trayectos/nuevo`, manteniendo una experiencia visual limpia en ambos puntos de entrada.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Búsqueda con filtros y URL** | Filtrar en `/trayectos` por origen, turno *Mañana* y *Solo con plazas*. | La URL envía `Turno=Manana`, las tarjetas muestran `Turno Mañana` y al recargar conserva filtros y página. |
| **Actualización reactiva y cancelación en vivo** | Reservar, editar `PlazasTotales` o cancelar desde otra pestaña mirando `/trayectos` o `/trayectos/:id`. | Actualiza contadores con `.animate-seat-pulse` sin valores descuadrados; al cancelar, `/trayectos` aplica *fade-out* (`300 ms`) y `/trayectos/:id` pasa a `Cancelado` / `0`. |
| **Desglose de costes y privacidad Bizum** | Abrir `/trayectos/:id` sin confirmar plaza y luego con reserva `Confirmada` (sin ser propietario). | El desglose de gasolina/ahorro es visible siempre, pero **Pagar con Bizum** y el teléfono solo aparecen con plaza confirmada. |
| **Modal Bizum y cambios en vivo** | Abrir **Pagar con Bizum**, copiar importe/concepto y simular entrada de otro pasajero o cancelación del viaje. | Copia el teléfono al abrir sin toast extra; el concepto no supera `35` caracteres; avisa si cambia el importe y cierra con toast `warning` si se cancela el viaje. |
| **Modo embebido en `/publicar`** | Entrar a `/publicar` con perfil conductor y cambiar entre *Trayecto* y *Evento*. | `CrearTrayectosComponent` se renderiza sin doble `<h1>` ni enlace *Volver a trayectos*. |
| **Autocompletado de evento y `?eventoId=`** | Seleccionar un evento o entrar por `/trayectos/nuevo?eventoId=7`. | Activa `Para un evento`, rellena `destino` y `fechaHoraSalida` local sin pisar ediciones manuales previas. |
| **Tests del módulo** | Ejecutar `npx ng test --watch=false` en `frontend/`. | Pasan `trayectos-component.spec.ts` (`2`), `crear-trayectos-component.spec.ts` (`4`), `trayecto-detalle-component.spec.ts` (`3`), `evento-selector-component.spec.ts` (`4`) y `coste-bizum-component.spec.ts` (`4`). |
