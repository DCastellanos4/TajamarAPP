# 🚗 FE-H04: Módulo de Trayectos (Buscador, Detalle y CRUD)

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(reservas/cola FIFO y `/mi-actividad` en [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md); actualizaciones reactivas SignalR y toasts propios en [FE-H06](FE-H06_SIGNALR_TOASTS.md); selector de eventos aislado dentro del módulo para futuro acoplamiento con la rama de Eventos)*
- **Objetivo:** Permitir a cualquier usuario explorar trayectos diarios de clase o desplazamientos a eventos con filtros sincronizados en la URL, ver cambios de plazas y estado en tiempo real sin recargar, consultar el detalle (incluida estimación de coste y Bizum), y permitir a los conductores autenticados publicar, editar y cancelar sus propios trayectos.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/trayecto.ts` | Constantes centralizadas (`TIPO_TRAYECTO_OPCIONES`, `MODALIDAD_OPCIONES`, `TURNO_OPCIONES` con `value: 'Manana'`, `DIAS_SEMANA_OPCIONES`, `ESTADO_TRAYECTO_ESTILOS`) e interfaces DTO. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Extracción de errores API (con mensaje `404` parametrizable), `extractApiErrorCode`, formateo de fechas (`es-ES`), conversión ISO local sin `Z`, parseo/serialización de `diasSemana`, `getTurnoLabel`, `getReservaEstadoBadge` y `buildWhatsAppUrl`. |
| `frontend/src/app/services/service.trayectos.ts` | Cliente HTTP para búsqueda paginada, detalle, cálculo de coste, creación, edición, borrado, `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/services/service.trayecto-eventos.ts` | Adaptador HTTP mínimo y de solo lectura (`getEventosDisponibles()`) para poblar el selector de `/trayectos/nuevo` sin acoplarse al futuro servicio del módulo de Eventos. |
| `frontend/src/app/components/evento-selector-component/` (`.ts` / `.html` / `.spec.ts`) | Selector visual desacoplado (`EventoOpcion[]`) con miniatura/fallback de calendario, buscador local si hay `> 6` eventos, navegación por teclado/ARIA, *popover* en escritorio y *bottom sheet* en móvil. |
| `frontend/src/app/components/confirm-modal-component/` | Modal dark mode reutilizable usado para eliminar trayectos y gestionar confirmaciones/información de reservas y cola. |
| `frontend/src/app/components/crear-trayectos-component/crear-trayectos-component.ts` / `.html` / `.spec.ts` | Formulario único reorganizado en bloques (`Tipo y evento vinculado`, `Ruta y horario`, `Detalles del viaje`), *segmented control* (`Trayecto general` / `Para un evento`), selección manual vía `<app-evento-selector-component>` (sin preselección por `?eventoId=`), autocompletado no destructivo, stepper `− / +` de plazas, footer `sticky` solo en móvil y modo edición con campos bloqueados. || `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` / `.spec.ts` | Detalle `/trayectos/:id`, privacidad de `telefonoBizum`, vista `404`, acciones de propietario, reservas/cola (`ServiceReservas`), `ConfirmModalComponent` (`modalAccion` incl. `'RESERVAR_PLAZA'` y binding `[infoItems]`), suscripción SignalR al trayecto abierto, pulso `seatsJustUpdated()`, normalización a `0` plazas / estilo `rose` en `Cancelado` y refresco silencioso. |
| `frontend/src/app/components/crear-trayectos-component/crear-trayectos-component.ts` / `.html` / `.spec.ts` | Formulario único reorganizado en bloques (`Tipo y evento vinculado`, `Ruta y horario`, `Detalles del viaje`), *segmented control* (`Trayecto general` / `Para un evento`), autocompletado no destructivo, stepper `− / +` de plazas, footer `sticky` solo en móvil y modo edición con campos bloqueados. |
| `frontend/src/app/app-routing-module.ts` | Rutas `/trayectos`, `/trayectos/nuevo`, `/trayectos/:id`, `/trayectos/:id/editar` y redirección `/publicar` → `/trayectos/nuevo`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Constantes y DTOs (`models/trayecto.ts`)
Las opciones de selección y estados están centralizados en `models/trayecto.ts`:
- `TIPO_TRAYECTO_OPCIONES`: `'Puntual'`, `'Recurrente'`.
- `MODALIDAD_OPCIONES`: `'SoloIda'`, `'SoloVuelta'`, `'IdaYVuelta'`.
- `TURNO_OPCIONES`: `{ value: 'Manana', label: 'Mañana' }`, `{ value: 'Tarde', label: 'Tarde' }`. *(Se usa `'Manana'` sin `ñ` para coincidir con el backend en los filtros).*
- `DIAS_SEMANA_OPCIONES`: códigos `'L'`, `'M'`, `'X'`, `'J'`, `'V'`, `'S'`, `'D'` (`Lunes`..`Domingo`).
- `ESTADO_TRAYECTO_ESTILOS`: estilos para `'Activo'`, `'Completo'`, `'Cancelado'`, `'Finalizado'`, `'NoDisponible'` y fallback neutro en `getEstadoBadge()`.

Para la presentación visual, `getTurnoLabel()` (expuesto en componentes como `getTurnoTexto()`) normaliza tanto `'Manana'` como `'Mañana'` a `'Mañana'`.

### 2. Listado, URL y plazas en vivo (`TrayectosComponent`)
- `ngOnInit()` se suscribe a `this._route.queryParamMap` (`takeUntilDestroyed`) para hidratar el `FormGroup` de filtros (`Origen`, `Destino`, `Fecha`, `SoloConPlazas`, `TipoTrayecto`, `Modalidad`, `Turno`, `EventoId`), `paginaActual` (mínimo `1`, default `1`) y `tamanoPagina` (`1..100`, default `9`).
- Cualquier búsqueda, cambio de toggle `SoloConPlazas`, limpieza o cambio de página actualiza la URL con `this._router.navigate([], { relativeTo: this._route, queryParams })`.
- El botón **Más filtros** muestra el contador de filtros avanzados activos (`filtrosAvanzadosActivos()`) y se abre automáticamente si la URL llega con alguno de ellos aplicado.
- **Badges de tarjeta (`trayectos-component.html`):** el pill izquierdo muestra el estado mediante `getEstadoInfo(trayecto.estado, trayecto.plazasDisponibles)` (`Activo` / `Completo` / `Cancelado`), y el pill derecho muestra un único contador de plazas disponibles (`plazasDisponibles / plazasTotales`) con estilo `rose` si `estado === 'Cancelado' || plazasDisponibles === 0`, `orange` si queda `1` y `emerald` en el resto, aplicando `[class.animate-seat-pulse]="isRecentlyUpdated(trayecto.id)"`.
- **Tiempo real (SignalR):**
  - `sincronizarSuscripcionesTrayectos(ids)` se une a los grupos `trayecto_{id}` visibles y sale de los que desaparecen al filtrar, paginar o destruir el componente (`ngOnDestroy()`).
  - **`onPlazasActualizadas` → `aplicarCambioPlazas()`:** ignora el evento si la tarjeta está en retirada (`isRemoving(trayectoId)`); si `estadoTrayecto === 'Cancelado'` delega en `aplicarEstadoTrayecto(trayectoId, 'Cancelado')`; en el resto de casos ejecuta `refrescarTrayectoSilencioso()` (`GET /api/trayectos/{id}`) para sincronizar `plazasTotales` y el resto de campos editables (evitando descuadres transitorios como `4 / 2` o `2 / 4` al editar plazas, ya que el evento aún no incluye `plazasTotales`), con respaldo local en el `catch` y guardas `isRemoving()` antes y después del `await`. Si el `GET` devuelve `'Cancelado'`, dispara igualmente la retirada animada.
  - **`onTrayectoCancelado` → `aplicarEstadoTrayecto(trayectoId, 'Cancelado')` → `iniciarEliminacionConFade()`:** marca inmediatamente la tarjeta como `'Cancelado'` con `0` plazas, cancela cualquier pulso activo, se desuscribe del grupo `trayecto_{id}`, añade el ID a `removingTrayectoIds` (aplicando `opacity-0 scale-95 pointer-events-none`, `aria-hidden="true"`, `tabindex="-1"` y `transition-all duration-300 ease-out`) y, pasados `300 ms`, retira la tarjeta de `elementos` restando `1` a `totalRegistros`. El temporizador (`_removeTimers`) impide duplicar animaciones si llegan a la vez `TrayectoCancelado` y `PlazasActualizadas`.
  - Tanto `cargarTrayectos()` (antes de `resultado.set(res)`) como `ngOnDestroy()` limpian `_removeTimers` y reinician `removingTrayectoIds` para evitar condiciones de carrera al filtrar o paginar.
  - Dispara `activarPulso(trayectoId)` (1 s) para aplicar `.animate-seat-pulse` al badge de plazas al actualizarse un viaje activo/completo.

### 3. Detalle, privacidad, acciones y tiempo real (`TrayectoDetalleComponent`)
- Lee `:id` desde `ActivatedRoute.paramMap`. Si no es un entero positivo o el backend responde `404`, activa `notFound` y muestra la pantalla `404`.
- Calcula `esPropietario` con `computed()`: `Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario)`.
- Usa `<app-confirm-modal-component>` gestionado mediante el signal `modalAccion` (`'ELIMINAR_TRAYECTO' | 'CANCELAR_RESERVA' | 'SALIR_COLA' | 'UNIRSE_COLA' | 'RESERVAR_PLAZA' | null`), `abrirModal()`, `cerrarModal()`, `confirmarModal()` y `modalConfig`.
- Para el propietario oculta *Reservar* y *Cola de espera* y muestra *Editar*, *Eliminar* (solo si `trayectoDisponibleParaReservas()`) y *Ver pasajeros* (`/mi-actividad?tab=viajes`).
- **Tiempo real (SignalR):**
  - Mantiene suscripción al grupo `trayecto_{id}` abierto (`actualizarSuscripcionSignalR`).
  - Ante `onPlazasActualizadas` coincidente con `trayectoId()`: si `estadoTrayecto === 'Cancelado'`, fija al momento `estado: 'Cancelado'` y `plazasDisponibles: 0` y llama a `activarPulsoPlazas()` sin lanzar el `GET` silencioso (evitando restaurar el contador antiguo de BD). En el resto de casos ejecuta `refrescarDetalleSilencioso(id)`, que actualiza con `plazasTotales` real (normalizando `plazasDisponibles` a `0` si `detalle.estado === 'Cancelado'`) y dispara `activarPulsoPlazas()` tras la respuesta (evitando destellos de `4 de 2`).
  - En `trayecto-detalle-component.html`, el badge de plazas aplica estilo `rose` cuando `t.estado === 'Cancelado' || t.plazasDisponibles === 0`.
  - Ante `onPromocionCola` o `onTrayectoCancelado` coincidentes, ejecuta `refrescarEstado(id)` para sincronizar también `miReservaActiva`.

### 4. Formulario dual Crear / Editar (`CrearTrayectosComponent`)
```mermaid
flowchart TD
  A["Ruta /trayectos/nuevo o /trayectos/:id/editar"] --> B{"¿Tiene parámetro :id?"}
  B -- "No (Creación)" --> C["GET /api/perfil/me"]
  C --> D{"¿perfilCompletado && esConductor?"}
  D -- "No" --> E["Bloquear formulario + CTA /perfil?completar=1"]
  D -- "Sí" --> F["Precargar plazasTotales desde perfilApp.plazasCoche + validar fecha futura"]
  B -- "Sí (Edición)" --> G["GET /api/trayectos/:id"]
  G --> H{"¿currentUser.idUsuario == conductor.idUsuario?"}
  H -- "No" --> I["Bloquear edición (Acceso denegado)"]
  H -- "Sí" --> J["Precargar datos + destino obligatorio + mostrar tipo/evento/estado bloqueados"]
```

### 5. Selector de eventos desacoplado y contrato de integración
El selector no pertenece al módulo de **Eventos** (a cargo de la compañera de Eventos), sino que vive aislado dentro del dominio de Trayectos para poder publicar viajes vinculados sin generar conflictos de ramas ni esperar a la implementación completa de `/`, `/crear-evento` o el servicio oficial de eventos.

- **Componente presentacional (`EventoSelectorComponent`):**
  - **Inputs:** `eventos: EventoOpcion[]`, `selectedId: number | null`, `loading: boolean`, `errorMessage: string`, `disabled: boolean` *(los tres últimos son `@Input()` simples; en tests unitarios con Vitest usar `fixture.componentRef.setInput(...)`)*.
  - **Outputs:** `selectedChange: EventEmitter<EventoOpcion | null>` y `retry: EventEmitter<void>`.
  - **Comportamiento UI:** opción fija superior `"Ninguno · Trayecto general"`, miniatura `44×44` con fallback de badge día/mes (`getEventoFechaBadge`) si `imagen` es `null` o dispara `(error)`, contador de asistentes opcional, buscador normalizado (sin tildes, por `nombre` o `lugar`) visible solo cuando `eventos.length > 6`, accesibilidad ARIA (`listbox`/`option`, `aria-activedescendant`) y teclado (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`).
  - **Responsive y capas CSS:** en móvil (`< 640 px`) se muestra como *bottom sheet* (`fixed inset-x-0 bottom-0`) con fondo clicable `bg-black/60`; en escritorio (`≥ 640 px`) pasa a *popover* anclado al trigger (`sm:absolute sm:bottom-auto sm:left-0 sm:right-0 sm:top-full sm:mt-2`). Por ello, el `<section>` principal del formulario **no debe llevar `backdrop-blur-md`** (en CSS `backdrop-filter` atrapa los hijos `fixed`).

- **Puntos de acoplamiento cuando esté listo el módulo de Eventos:**
  1. **Enlace desde Eventos → Publicar viaje (pendiente / deshabilitado actualmente):** se eliminó la lectura de `?eventoId=` en `CrearTrayectosComponent` (junto con `avisoEventoUrl`, `parseEventoIdQuery` y `preselectId`). La publicación entra por el CTA global `Publicar` (`/publicar` → `/trayectos/nuevo`) y el usuario elige el evento manualmente en `<app-evento-selector-component>`. Si el módulo de Eventos necesitase *deep-linking* más adelante, podrá reincorporarse sobre `queryParamMap`.
  2. **Fuente de datos:** cuando exista el servicio compartido de Eventos, bastará con sustituir la llamada interna de `ServiceTrayectoEventos.getEventosDisponibles()` (o mapear su DTO a `EventoOpcion`: `{ id, nombre, inicio, lugar, imagen?, totalAsistentes? }`) sin tocar `EventoSelectorComponent`.
  3. **Reutilización futura en filtros:** `<app-evento-selector-component>` también puede sustituir al input numérico `EventoId` del filtro avanzado de `/trayectos` más adelante.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/trayectos` | `Público / SKIP_TOKEN` | **Query (solo con valor):** `Origen`, `Destino`, `Fecha`, `TipoTrayecto`, `Modalidad`, `Turno`, `EventoId`, `SoloConPlazas`, `Pagina` (def. `1`), `TamanoPagina` (def. `9`)<br>**Out:** `TrayectoResumenDtoResultadoPaginadoDto` | Muestra tarjeta de error con botón *Reintentar* y `ToastService.error`. |
| `GET` | `api/trayectos/{id}` | `Público / SKIP_TOKEN` | **Out:** `TrayectoDetalleDto` | Estado dedicado `404`; otros errores muestran `loadError` con *Reintentar* y toast. |
| `GET` | `api/trayectos/calcular-coste` | `Bearer JWT` *(vía interceptor)* | **Query:** `origen`, `destino`, `plazas` (`plazasTotales` del formulario, min `1`)<br>**Out:** `EstimacionCosteDto` | `ToastService.error` si falla el cálculo. |
| `GET` | `api/trayectos/mis-viajes` | `Bearer JWT` | **Out:** `TrayectoResumenDto[]` | Consumido por `MiActividadComponent` (ver [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md)). |
| `GET` | `api/trayectos/{id}/pasajeros` | `Bearer JWT` | **Out:** `PasajerosTrayectoDto` | Consumido por el desplegable de pasajeros en `MiActividadComponent` (ver [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md)). |
| `POST` | `api/trayectos` | `Bearer JWT` | **In:** `CrearTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`201`) | Extrae `mensaje ?? detail ?? title ?? message` (o primer error de `ModelState`), muestra alerta inline y `ToastService.error`. |
| `PUT` | `api/trayectos/{id}` | `Bearer JWT` | **In:** `EditarTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`200`) | Igual extracción de error de negocio/validación (`400`/`403`/`404`) con alerta inline + toast. |
| `DELETE` | `api/trayectos/{id}` | `Bearer JWT` | **Out:** confirmación `200` | `ToastService.error` si falla; al completar, toast de éxito y navegación a `/trayectos`. |
| `GET` | `api/eventos` | `Público / SKIP_TOKEN` *(verificar en `service.trayecto-eventos.ts`)* | **Out:** `EventoOpcion[]` *(consumo mínimo vía `ServiceTrayectoEventos` en `/trayectos/nuevo`)* | No bloquea el formulario si falla: muestra tarjeta inline con botón *Reintentar* y permite seguir publicando un trayecto general. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Listado (`/trayectos`):**
  - Toda la tarjeta enlaza a `/trayectos/:id`. No incluye botones de *Editar* ni *Eliminar* porque `TrayectoResumenDto` no expone `conductorIdUsuario`.
  - Oculta la insignia de estrellas si `conductorTotalResenas === 0 || conductorPuntuacionMedia === null`.
  - Muestra el turno con `getTurnoTexto()` (`'Manana'` → `'Mañana'`).
  - Estados cubiertos: skeleton de carga (6 tarjetas), error con reintento, estado vacío con acciones rápidas y paginación *Anterior* / *Siguiente*.
  - Sin botón `Publicar` propio en cabecera ni en estado vacío: la acción está centralizada en `MenuComponent`.
- **Detalle (`/trayectos/:id`):**
  - **Privacidad de `telefonoBizum`:** si `!logged()`, oculta el teléfono y muestra un aviso con enlace a `/login?returnUrl=/trayectos/:id`.
  - **Acciones de propietario:** solo visibles cuando `logged()` y `currentUser()?.idUsuario === trayecto.conductor.idUsuario`.
  - **Modal informativo:** `<app-confirm-modal-component>` enlaza `[infoItems]="modalConfig().infoItems"` en `trayecto-detalle-component.html`, renderizando la lista de puntos en `RESERVAR_PLAZA` y `UNIRSE_COLA`.
- **Helpers de error (`trayecto.helpers.ts`):**
  - `extractApiErrorMessage(error, fallback, notFoundMessage)` parametriza el mensaje para HTTP `404`.
  - `extractApiErrorCode(error)` devuelve `body['code']` si existe (usado para conflictos `409` en reservas).
- **Formulario Crear / Editar (`/trayectos/nuevo` y `/trayectos/:id/editar`):**
  - `origen`: obligatorio, máx. 150 caracteres; botón rápido `"Usar Tajamar"`.
  - `destino`: opcional (`null` si queda vacío) en creación; **obligatorio** (máx. 150 caracteres) en edición; botón rápido `"Usar Tajamar"`.
  - `fechaHoraSalida`: `datetime-local`; en creación bloquea fechas anteriores (`fechaFuturaValidator` y atributo `min`); siempre se serializa como ISO local sin `Z` (`YYYY-MM-DDTHH:mm:ss`).
  - `plazasTotales`: entero entre `1` y `9` con stepper `− / +` limitado a `maxPlazas()` (`Math.min(9, capacidadCoche)` si hay vehículo registrado; `9` en caso contrario), precargado con `perfilApp.plazasCoche` en creación.
  - `diasSemana`: chips interactivos (`L`..`D`), visibles y obligatorios (`>= 1` día) solo cuando `tipoTrayecto !== 'Puntual'`; serializados en formato `"L,M,X,J,V"` (y `null` si es `'Puntual'`).
  - **Campos bloqueados en edición:** `tipoTrayecto`, `eventoId` y `estado` se muestran como chips informativos de solo lectura.
  - **Cálculo de coste estimado:** botón manual *Calcular coste estimado* deshabilitado si falta `origen` o `destino`.
  - **Modo `Trayecto general` vs `Para un evento` (solo creación):** un *segmented control* alterna ambos modos; al pasar a `Para un evento` guarda `_tipoGeneralPrevio`, fuerza `tipoTrayecto = 'Puntual'` y oculta el selector de frecuencia. Al volver a `Trayecto general`, limpia el evento y restaura `_tipoGeneralPrevio`.
  - **Autocompletado editable desde evento:** al seleccionar un evento, rellena `destino` con `evento.lugar` (solo si está vacío, es `'Tajamar'`, venía de un autocompletado previo o no ha sido editado manualmente) y `fechaHoraSalida` convirtiendo UTC a hora local mediante `isoUtcToDateTimeLocalInput` (solo si está vacía o venía de autocompletado previo). Si el usuario ya había modificado alguno, no lo sobrescribe y muestra un aviso ámbar con botón `"Aplicar"`. Al quitar el evento restaura los valores previos únicamente si coinciden con los autocompletados.
  - **Footer responsive:** barra `sticky bottom-0` solo en móvil; en escritorio vuelve a flujo normal (`sm:static sm:z-auto`) para no superponerse a los campos del formulario.
  - **Sin preselección por URL (`?eventoId=`):** `ActivatedRoute` solo se suscribe a `paramMap` para detectar `:id` en modo edición; en creación siempre arranca en `Trayecto general` con el selector manual disponible.
- **Tests unitarios:** `trayectos-component.spec.ts`, `crear-trayectos-component.spec.ts`, `trayecto-detalle-component.spec.ts` y `evento-selector-component.spec.ts` actualizados sin `provideToastService`, usando `services/service.toast.ts` (y `fixture.componentRef.setInput(...)` para `@Input()` simples en el selector).
- **Estado y mejoras menores del backend (`TrayectoService.cs`):**
  - **Ya implementado:** `EditarTrayectoAsync` recalcula `Estado` (`Activo` ↔ `Completo`) y emite `NotificarPlazasActualizadasAsync` al cambiar `PlazasDisponibles` o `Estado`; `CancelarTrayectoAsync` emite `NotificarPlazasActualizadasAsync(idTrayecto, 0, "Cancelado")` al grupo `trayecto_{id}`; `BuscarTrayectosAsync` devuelve viajes `'Activo'` y `'Completo'` cuando `SoloConPlazas` no es `true`.
  - **Opcional / mejora futura:** incluir `PlazasTotales` en el payload de `PlazasActualizadas` (evitaría el `GET` silencioso en frontend), poner `trayecto.PlazasDisponibles = 0` en BD dentro de `CancelarTrayectoAsync` (para que tras recargar `F5` en `/trayectos/:id` coincida con el estado en vivo) y definir si subir `PlazasTotales` habiendo cola debe promocionar automáticamente al primero.
- **Pendiente explícito (fuera de alcance actual):** reseñas/valoraciones, alertas S.O.S., módulo completo de Eventos (`HomeComponent`, `CrearEventoComponent` y acoplamiento definitivo con el servicio oficial de Eventos) y sustitución opcional del input numérico `EventoId` en los filtros de `/trayectos`.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Búsqueda con filtros y URL | Filtrar en `/trayectos` por origen, turno *Mañana* y activar *Solo con plazas* | La URL envía `Turno=Manana`, las tarjetas muestran `Turno Mañana`, el contador de *Más filtros* refleja el número activo y al recargar mantiene resultados y página. |
| Actualización reactiva en listado (reservas y edición) | Dejar una ventana en `/trayectos` y reservar/liberar plaza o editar `PlazasTotales` (p. ej. de `2` a `4` y de `4` a `2`) desde otra | El badge izquierdo muestra `Activo` / `Completo` y el badge único derecho actualiza `plazasDisponibles / plazasTotales` con pulso `.animate-seat-pulse` sin valores descuadrados (`4 / 2` ni `2 / 4`). |
| Cancelación en vivo en listado | Mirar `/trayectos` con sesión iniciada (sin ser pasajero) y cancelar el viaje desde el conductor | Sin toast ni sonido, la tarjeta pasa a `Cancelado` / `0` en rojo (`rose`), se desuscribe del grupo, hace *fade-out* (`300 ms`), desaparece del listado y resta `1` al total de registros. |
| Actualización reactiva en detalle | Dejar una ventana en `/trayectos/:id` y reservar/editar/cancelar desde otra | El contador se actualiza con `.animate-seat-pulse` tras el refresco silencioso (sin destello de `plazasTotales` antiguo); si se cancela, pasa al momento a `Cancelado` / `0` en rojo (`rose`). |
| Privacidad de `telefonoBizum` | Abrir `/trayectos/:id` sin sesión iniciada y luego con sesión | Sin sesión oculta `telefonoBizum` y enlaza a `/login?returnUrl=/trayectos/:id`; autenticado lo muestra. |
| Creación sin perfil de conductor | Entrar a `/trayectos/nuevo` con `esConductor: false` o sin perfil | El formulario queda bloqueado y muestra CTA hacia `/perfil?completar=1`. |
| Trayecto recurrente con chips | Seleccionar `Recurrente`, elegir días `L`, `X`, `V` y fecha futura | Si no hay días seleccionados bloquea el envío; al seleccionar envía `diasSemana: "L,X,V"` y `fechaHoraSalida` sin `Z`. |
| Edición con campos bloqueados | Abrir `/trayectos/:id/editar` siendo el propietario | Muestra `tipoTrayecto`, `estado` y `eventoId` bloqueados, exige `destino` obligatorio y guarda mediante `PUT`. |
| Borrado con `ConfirmModalComponent` | Pulsar *Eliminar* en `/trayectos/:id` siendo propietario y confirmar | Se abre el modal `danger`; al confirmar ejecuta `DELETE`, muestra toast y redirige a `/trayectos`. |
| Selector de eventos (escritorio y móvil) | Abrir `Para un evento` → `Vincular un evento...` en escritorio y en `< 640 px` | En escritorio el *popover* cae justo bajo el botón con su mismo ancho (sin pisar campos con el footer); en móvil aparece como *bottom sheet* con fondo oscuro. Si falta imagen o falla la carga, muestra el badge día/mes. Buscador solo visible con `> 6` eventos. |
| Autocompletado sin sobrescribir cambios | Escribir un `destino` manual, luego seleccionar un evento; repetir con el campo en `'Tajamar'` | Si ya había edición manual aparece aviso ámbar con botón **Aplicar** sin pisar el texto; si no, rellena `destino` y `fechaHoraSalida` en hora local. |
| Resiliencia ante fallo de `/api/eventos` | Simular fallo de red al cargar eventos en `/trayectos/nuevo` | Muestra error con botón **Reintentar** dentro del selector, sin bloquear la publicación de un trayecto general. |
| Tests del módulo | Ejecutar `npx ng test --watch=false` en `frontend/` | `trayectos-component.spec.ts` (`2`), `crear-trayectos-component.spec.ts` (`4`), `trayecto-detalle-component.spec.ts` (`3`) y `evento-selector-component.spec.ts` (`4`) pasan en Vitest. |