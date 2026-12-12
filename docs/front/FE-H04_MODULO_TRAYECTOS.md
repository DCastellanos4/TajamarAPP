# 🚗 FE-H04: Módulo de Trayectos (Buscador, Detalle y CRUD)

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(reservas/cola FIFO y `/mi-actividad` en [FE-H05](FE-H05_RESERVAS_COLA_MI_ACTIVIDAD.md); actualizaciones reactivas SignalR y toasts propios en [FE-H06](FE-H06_SIGNALR_NOTIFICACIONES_TOASTS.md))*
- **Objetivo:** Permitir a cualquier usuario explorar trayectos diarios de clase o desplazamientos a eventos con filtros sincronizados en la URL, ver cambios de plazas y estado en tiempo real sin recargar, consultar el detalle (incluida estimación de coste y Bizum), y permitir a los conductores autenticados publicar, editar y cancelar sus propios trayectos.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/trayecto.ts` | Constantes centralizadas (`TIPO_TRAYECTO_OPCIONES`, `MODALIDAD_OPCIONES`, `TURNO_OPCIONES` con `value: 'Manana'`, `DIAS_SEMANA_OPCIONES`, `ESTADO_TRAYECTO_ESTILOS`) e interfaces DTO. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Extracción de errores API (con mensaje `404` parametrizable), `extractApiErrorCode`, formateo de fechas (`es-ES`), conversión ISO local sin `Z`, parseo/serialización de `diasSemana`, `getTurnoLabel`, `getReservaEstadoBadge` y `buildWhatsAppUrl`. |
| `frontend/src/app/services/service.trayectos.ts` | Cliente HTTP para búsqueda paginada, detalle, cálculo de coste, creación, edición, borrado, `getMisViajes()` y `getPasajerosTrayecto(id)`. |
| `frontend/src/app/components/confirm-modal-component/` | Modal dark mode reutilizable usado para eliminar trayectos y gestionar confirmaciones/información de reservas y cola. |
| `frontend/src/app/components/trayectos-component/trayectos-component.ts` / `.html` / `.spec.ts` | Listado paginado `/trayectos`, filtros básicos + panel avanzado, sync con `queryParams`, suscripción SignalR a grupos `trayecto_{id}` visibles, pulso visual `.animate-seat-pulse` (`isRecentlyUpdated(trayecto.id)`) y migración a `ToastService` propio. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` / `.spec.ts` | Detalle `/trayectos/:id`, privacidad de `telefonoBizum`, vista `404`, acciones de propietario, reservas/cola (`ServiceReservas`), `ConfirmModalComponent` (`modalAccion` incl. `'RESERVAR_PLAZA'`), suscripción SignalR al trayecto abierto, pulso `seatsJustUpdated()` y refresco silencioso. |
| `frontend/src/app/components/crear-trayectos-component/crear-trayectos-component.ts` / `.html` / `.spec.ts` | Formulario único para `/trayectos/nuevo` (validación previa de perfil conductor) y `/trayectos/:id/editar` (propiedad, campos bloqueados y calculadora manual). Migrado a `ToastService` propio. |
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
- **Tiempo real (SignalR):**
  - `sincronizarSuscripcionesTrayectos(ids)` se une a los grupos `trayecto_{id}` visibles y sale de los que desaparecen al filtrar, paginar o destruir el componente (`ngOnDestroy()`).
  - Escucha `onPlazasActualizadas` (actualiza `plazasDisponibles` y `estado` de forma inmutable) y `onTrayectoCancelado` (actualiza `estado` a `'Cancelado'`).
  - Dispara `activarPulso(trayectoId)` (1 s) para aplicar `[class.animate-seat-pulse]="isRecentlyUpdated(trayecto.id)"` al badge de plazas en `trayectos-component.html`.

### 3. Detalle, privacidad, acciones y tiempo real (`TrayectoDetalleComponent`)
- Lee `:id` desde `ActivatedRoute.paramMap`. Si no es un entero positivo o el backend responde `404`, activa `notFound` y muestra la pantalla `404`.
- Calcula `esPropietario` con `computed()`: `Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario)`.
- Usa `<app-confirm-modal-component>` gestionado mediante el signal `modalAccion` (`'ELIMINAR_TRAYECTO' | 'CANCELAR_RESERVA' | 'SALIR_COLA' | 'UNIRSE_COLA' | 'RESERVAR_PLAZA' | null`), `abrirModal()`, `cerrarModal()`, `confirmarModal()` y `modalConfig`.
- Para el propietario oculta *Reservar* y *Cola de espera* y muestra *Editar*, *Eliminar* (solo si `trayectoDisponibleParaReservas()`) y *Ver pasajeros* (`/mi-actividad?tab=viajes`).
- **Tiempo real (SignalR):**
  - Mantiene suscripción al grupo `trayecto_{id}` abierto (`actualizarSuscripcionSignalR`).
  - Ante `onPlazasActualizadas` coincidente con `trayectoId()`, actualiza `plazasDisponibles`/`estado` al instante, activa el pulso `[class.animate-seat-pulse]="seatsJustUpdated()"` y lanza `refrescarDetalleSilencioso(id)`.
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

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Listado (`/trayectos`):**
  - Toda la tarjeta enlaza a `/trayectos/:id`. No incluye botones de *Editar* ni *Eliminar* porque `TrayectoResumenDto` no expone `conductorIdUsuario`.
  - Oculta la insignia de estrellas si `conductorTotalResenas === 0 || conductorPuntuacionMedia === null`.
  - Muestra el turno con `getTurnoTexto()` (`'Manana'` → `'Mañana'`).
  - Estados cubiertos: skeleton de carga (6 tarjetas), error con reintento, estado vacío con acciones rápidas y paginación *Anterior* / *Siguiente*.
- **Detalle (`/trayectos/:id`):**
  - **Privacidad de `telefonoBizum`:** si `!logged()`, oculta el teléfono y muestra un aviso con enlace a `/login?returnUrl=/trayectos/:id`.
  - **Acciones de propietario:** solo visibles cuando `logged()` y `currentUser()?.idUsuario === trayecto.conductor.idUsuario`.
  - **Binding pendiente detectado en `trayecto-detalle-component.html`:** `<app-confirm-modal-component>` debe enlazar `[infoItems]="modalConfig().infoItems"` para renderizar la lista informativa en los modales `RESERVAR_PLAZA` y `UNIRSE_COLA`.
- **Helpers de error (`trayecto.helpers.ts`):**
  - `extractApiErrorMessage(error, fallback, notFoundMessage)` parametriza el mensaje para HTTP `404`.
  - `extractApiErrorCode(error)` devuelve `body['code']` si existe (usado para conflictos `409` en reservas).
- **Formulario Crear / Editar (`/trayectos/nuevo` y `/trayectos/:id/editar`):**
  - `origen`: obligatorio, máx. 150 caracteres; botón rápido `"Usar Tajamar"`.
  - `destino`: opcional (`null` si queda vacío) en creación; **obligatorio** (máx. 150 caracteres) en edición; botón rápido `"Usar Tajamar"`.
  - `fechaHoraSalida`: `datetime-local`; en creación bloquea fechas anteriores (`fechaFuturaValidator` y atributo `min`); siempre se serializa como ISO local sin `Z` (`YYYY-MM-DDTHH:mm:ss`).
  - `plazasTotales`: entero entre `1` y `9` (precargado con `perfilApp.plazasCoche` en creación).
  - `diasSemana`: chips interactivos (`L`..`D`), visibles y obligatorios (`>= 1` día) solo cuando `tipoTrayecto !== 'Puntual'`; serializados en formato `"L,M,X,J,V"` (y `null` si es `'Puntual'`).
  - **Campos bloqueados en edición:** `tipoTrayecto`, `eventoId` y `estado` se muestran como chips informativos de solo lectura.
  - **Cálculo de coste estimado:** botón manual *Calcular coste estimado* deshabilitado si falta `origen` o `destino`.
- **Tests unitarios:** `trayectos-component.spec.ts`, `crear-trayectos-component.spec.ts` y `trayecto-detalle-component.spec.ts` actualizados sin `provideToastService` y usando `services/service.toast.ts`.
- **Observación backend (pendiente de David):** `EditarTrayectoAsync` en `TrayectoService.cs` no emite `NotificarPlazasActualizadasAsync` al cambiar `PlazasTotales` ni recalcula `Estado` si estaba en `Completo`; `CancelarTrayectoAsync` avisa con `NotificarTrayectoCanceladoAsync` a pasajeros/cola, pero tampoco emite `NotificarPlazasActualizadasAsync` al grupo `trayecto_{id}`.
- **Pendiente explícito (fuera de alcance actual):** reseñas/valoraciones, alertas S.O.S. y selector dinámico desde `/api/eventos` (`eventoId` es un input numérico manual).

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Búsqueda con filtros y URL | Filtrar en `/trayectos` por origen, turno *Mañana* y activar *Solo con plazas* | La URL envía `Turno=Manana`, las tarjetas muestran `Turno Mañana`, el contador de *Más filtros* refleja el número activo y al recargar mantiene resultados y página. |
| Actualización reactiva en listado | Dejar al conductor en `/trayectos` y reservar/liberar plaza (sin cola) desde otra ventana | El badge de plazas de la tarjeta se actualiza al instante y muestra el pulso visual `.animate-seat-pulse` sin recargar. |
| Actualización reactiva en detalle | Dejar una ventana en `/trayectos/:id` y reservar/cancelar desde otra | El contador de plazas libres se actualiza con `.animate-seat-pulse` y refresca el detalle en segundo plano. |
| Privacidad de `telefonoBizum` | Abrir `/trayectos/:id` sin sesión iniciada y luego con sesión | Sin sesión oculta `telefonoBizum` y enlaza a `/login?returnUrl=/trayectos/:id`; autenticado lo muestra. |
| Creación sin perfil de conductor | Entrar a `/trayectos/nuevo` con `esConductor: false` o sin perfil | El formulario queda bloqueado y muestra CTA hacia `/perfil?completar=1`. |
| Trayecto recurrente con chips | Seleccionar `Recurrente`, elegir días `L`, `X`, `V` y fecha futura | Si no hay días seleccionados bloquea el envío; al seleccionar envía `diasSemana: "L,X,V"` y `fechaHoraSalida` sin `Z`. |
| Edición con campos bloqueados | Abrir `/trayectos/:id/editar` siendo el propietario | Muestra `tipoTrayecto`, `estado` y `eventoId` bloqueados, exige `destino` obligatorio y guarda mediante `PUT`. |
| Borrado con `ConfirmModalComponent` | Pulsar *Eliminar* en `/trayectos/:id` siendo propietario y confirmar | Se abre el modal `danger`; al confirmar ejecuta `DELETE`, muestra toast y redirige a `/trayectos`. |
| Tests del módulo | Ejecutar `npx ng test --watch=false` en `frontend/` | `trayectos-component.spec.ts`, `crear-trayectos-component.spec.ts` y `trayecto-detalle-component.spec.ts` pasan en Vitest. |