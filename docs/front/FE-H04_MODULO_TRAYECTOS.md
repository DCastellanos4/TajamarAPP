# 🚗 FE-H04: Módulo de Trayectos (Buscador, Detalle y CRUD)

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(alcance estrictamente acotado a Trayectos; sin reservas, cola FIFO, valoraciones, `mis-viajes`, `pasajeros` ni consumo de `/api/eventos`)*
- **Objetivo:** Permitir a cualquier usuario explorar trayectos diarios de clase o desplazamientos a eventos con filtros sincronizados en la URL y consultar su detalle (incluida estimación de coste y Bizum), y permitir a los conductores autenticados publicar, editar y cancelar sus propios trayectos.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/trayecto.ts` | Constantes centralizadas (`TIPO_TRAYECTO_OPCIONES`, `MODALIDAD_OPCIONES`, `TURNO_OPCIONES`, `DIAS_SEMANA_OPCIONES`, `ESTADO_TRAYECTO_ESTILOS`) e interfaces DTO. |
| `frontend/src/app/utils/trayecto.helpers.ts` | Extracción de errores API, formateo de fechas (`es-ES`), conversión ISO local sin `Z`, parseo/serialización de `diasSemana` y helpers de badges. |
| `frontend/src/app/services/service.trayectos.ts` | Cliente HTTP para búsqueda paginada, detalle, cálculo de coste, creación, edición y borrado. |
| `frontend/src/app/components/trayectos-component/trayectos-component.ts` / `.html` | Listado paginado `/trayectos`, filtros básicos + panel avanzado, sync con `queryParams` y tarjetas enlazadas al detalle. |
| `frontend/src/app/components/trayecto-detalle-component/trayecto-detalle-component.ts` / `.html` | Detalle `/trayectos/:id`, privacidad de `telefonoBizum`, vista `404`, acciones de propietario y modal propio de confirmación de borrado. |
| `frontend/src/app/components/crear-trayectos-component/crear-trayectos-component.ts` / `.html` | Formulario único para `/trayectos/nuevo` (validación previa de perfil conductor) y `/trayectos/:id/editar` (propiedad, campos bloqueados y calculadora manual). |
| `frontend/src/app/app-routing-module.ts` | Rutas `/trayectos`, `/trayectos/nuevo`, `/trayectos/:id`, `/trayectos/:id/editar` y redirección `/publicar` → `/trayectos/nuevo`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Constantes y DTOs (`models/trayecto.ts`)
Las opciones de selección y estados están centralizados en `models/trayecto.ts`:
- `TIPO_TRAYECTO_OPCIONES`: `'Puntual'`, `'Recurrente'`.
- `MODALIDAD_OPCIONES`: `'SoloIda'`, `'SoloVuelta'`, `'IdaYVuelta'`.
- `TURNO_OPCIONES`: `'Mañana'` (con `ñ`), `'Tarde'`.
- `DIAS_SEMANA_OPCIONES`: códigos `'L'`, `'M'`, `'X'`, `'J'`, `'V'`, `'S'`, `'D'` (`Lunes`..`Domingo`).
- `ESTADO_TRAYECTO_ESTILOS`: estilos para `'Activo'`, `'Completo'`, `'Cancelado'`, `'Finalizado'`, `'NoDisponible'` y fallback neutro en `getEstadoBadge()`.

### 2. Listado y sincronización con la URL (`TrayectosComponent`)
- `ngOnInit()` se suscribe a `this._route.queryParamMap` (`takeUntilDestroyed`) para hidratar el `FormGroup` de filtros (`Origen`, `Destino`, `Fecha`, `SoloConPlazas`, `TipoTrayecto`, `Modalidad`, `Turno`, `EventoId`), `paginaActual` (mínimo `1`, default `1`) y `tamanoPagina` (`1..100`, default `9`).
- Cualquier búsqueda, cambio de toggle `SoloConPlazas`, limpieza o cambio de página actualiza la URL con `this._router.navigate([], { relativeTo: this._route, queryParams })`, manteniendo sincronizada la barra de direcciones y el historial del navegador.
- El botón **Más filtros** muestra el contador de filtros avanzados activos (`filtrosAvanzadosActivos()`) y se abre automáticamente si la URL llega con alguno de ellos aplicado.

### 3. Detalle, privacidad y borrado (`TrayectoDetalleComponent`)
- Lee `:id` desde `ActivatedRoute.paramMap`. Si no es un entero positivo o el backend responde `404`, activa `notFound` y muestra la pantalla `404`.
- Calcula `esPropietario` con `computed()`: `Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario)`.
- Para eliminar no usa `confirm()` nativo, sino un modal dark mode propio (`mostrarModalEliminar`) que muestra origen, destino y fecha del trayecto antes de ejecutar `DELETE /api/trayectos/{id}`.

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
| `POST` | `api/trayectos` | `Bearer JWT` | **In:** `CrearTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`201`) | Extrae `mensaje ?? detail ?? title ?? message` (o primer error de `ModelState`), muestra alerta inline y `ToastService.error`. |
| `PUT` | `api/trayectos/{id}` | `Bearer JWT` | **In:** `EditarTrayectoDto`<br>**Out:** `TrayectoDetalleDto` (`200`) | Igual extracción de error de negocio/validación (`400`/`403`/`404`) con alerta inline + toast. |
| `DELETE` | `api/trayectos/{id}` | `Bearer JWT` | **Out:** confirmación `200` | `ToastService.error` si falla; al completar, toast de éxito y navegación a `/trayectos`. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Listado (`/trayectos`):**
  - Toda la tarjeta enlaza a `/trayectos/:id`. No incluye botones de *Editar* ni *Eliminar* porque `TrayectoResumenDto` no expone `conductorIdUsuario`.
  - Oculta la insignia de estrellas si `conductorTotalResenas === 0 || conductorPuntuacionMedia === null`.
  - Estados cubiertos: skeleton de carga (6 tarjetas), error con reintento, estado vacío con acciones rápidas (*Limpiar filtros* / *Publicar trayecto*) y paginación *Anterior* / *Siguiente*.
- **Detalle (`/trayectos/:id`):**
  - **Privacidad de `telefonoBizum`:** si `!logged()`, oculta el teléfono y muestra un aviso con enlace a `/login?returnUrl=/trayectos/:id`.
  - **Acciones de propietario:** solo visibles cuando `logged()` y `currentUser()?.idUsuario === trayecto.conductor.idUsuario`.
- **Formulario Crear / Editar (`/trayectos/nuevo` y `/trayectos/:id/editar`):**
  - `origen`: obligatorio, máx. 150 caracteres; botón rápido `"Usar Tajamar"`.
  - `destino`: opcional (`null` si queda vacío) en creación; **obligatorio** (máx. 150 caracteres) en edición; botón rápido `"Usar Tajamar"`.
  - `fechaHoraSalida`: `datetime-local`; en creación bloquea fechas anteriores (`fechaFuturaValidator` y atributo `min`); siempre se serializa como ISO local sin `Z` (`YYYY-MM-DDTHH:mm:ss`).
  - `plazasTotales`: entero entre `1` y `9` (precargado con `perfilApp.plazasCoche` en creación; el máximo real del vehículo lo valida el backend devolviendo `400` con `mensaje`).
  - `diasSemana`: chips interactivos (`L`..`D`), visibles y obligatorios (`>= 1` día) solo cuando `tipoTrayecto !== 'Puntual'`; serializados en formato `"L,M,X,J,V"` (y `null` si es `'Puntual'`).
  - **Campos bloqueados en edición:** `tipoTrayecto`, `eventoId` y `estado` no pertenecen a `EditarTrayectoDto`, por lo que se muestran como chips informativos de solo lectura.
  - **Cálculo de coste estimado:** botón manual *Calcular coste estimado* deshabilitado si falta `origen` o `destino`.
- **Pendiente explícito (fuera de alcance actual):** reservas, cola de espera FIFO, reseñas/valoraciones, `/mi-actividad`, `GET /api/trayectos/mis-viajes`, `GET /api/trayectos/{id}/pasajeros`, alertas S.O.S., SignalR y selector dinámico desde `/api/eventos` (`eventoId` es un input numérico manual).

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Búsqueda con filtros y URL | Filtrar en `/trayectos` por origen, turno y activar *Solo con plazas* | La URL se actualiza con `queryParams`, el contador de *Más filtros* refleja el número activo y al recargar mantiene resultados y página. |
| Privacidad de `telefonoBizum` | Abrir `/trayectos/:id` sin sesión iniciada y luego con sesión | Sin sesión oculta `telefonoBizum` y enlaza a `/login?returnUrl=/trayectos/:id`; autenticado lo muestra. |
| Creación sin perfil de conductor | Entrar a `/trayectos/nuevo` con `esConductor: false` o sin perfil | El formulario queda bloqueado y muestra CTA hacia `/perfil?completar=1`. |
| Trayecto recurrente con chips | Seleccionar `Recurrente`, elegir días `L`, `X`, `V` y fecha futura | Si no hay días seleccionados bloquea el envío; al seleccionar envía `diasSemana: "L,X,V"` y `fechaHoraSalida` sin `Z`. |
| Exceder plazas del coche | Indicar `plazasTotales` superior a `plazasCoche` del perfil | El backend responde `400` y la UI muestra el `mensaje` exacto en alerta inline y `ToastService.error`. |
| Edición con campos bloqueados | Abrir `/trayectos/:id/editar` siendo el propietario | Muestra `tipoTrayecto`, `estado` y `eventoId` bloqueados, exige `destino` obligatorio y guarda mediante `PUT`. |
| Borrado con modal propio | Pulsar *Eliminar* en `/trayectos/:id` siendo propietario y confirmar | Se abre el modal dark mode con ruta y fecha; al confirmar ejecuta `DELETE`, muestra toast y redirige a `/trayectos`. |
