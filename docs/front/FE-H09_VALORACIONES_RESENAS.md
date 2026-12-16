# ⭐ FE-H09: Valoraciones y Reseñas de Conductores

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Permitir a los pasajeros valorar a sus conductores al finalizar un trayecto con reserva confirmada desde `/mi-actividad` (puntuación de 1 a 5 estrellas, etiquetas rápidas y comentario), evitar valoraciones duplicadas en cliente y mostrar en `/perfil` la reputación media, el desglose por estrellas y las reseñas recibidas.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/valoracion.ts` | Interfaces `CrearValoracion`, `Resena` y `ResumenResenasConductor`. |
| `frontend/src/app/services/service.valoraciones.ts` | Cliente HTTP (`providedIn: 'root'`) para `POST api/valoraciones` (`crearValoracion`) y `GET api/conductores/{conductorUsuarioId}/resenas` (`getResenasConductor`). |
| `frontend/src/app/components/mi-actividad-component/mi-actividad-component.ts` / `.html` | Detección de viajes finalizados pendientes de valorar (`comprobarValoracionesExistentes`), botón **Valorar trayecto**, estado *"Ya has valorado este trayecto"* y modal de envío de reseña. |
| `frontend/src/app/components/perfil-component/perfil-component.ts` / `.html` | Carga de opiniones para conductores (`cargarOpiniones`), badge de valoración media en cabecera, pestaña `Opiniones`, cálculo defensivo de métricas (`computed()`) y listado de reseñas recibidas. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos (`models/valoracion.ts`)

```typescript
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

- **Serialización de etiquetas (`tags`):** se envían como cadena separada por comas (`"Puntual,Majo"`) o `null` si no se selecciona ninguna; en lectura se transforman a arreglo mediante `parseTags(tags)`.
- **Agregados opcionales:** en `ResumenResenasConductor`, `conductorPerfilId`, `puntuacionMedia`, `totalResenas` y `desgloseEstrellas` son opcionales para tolerar respuestas parciales del backend.

### 2. Flujo de Envío desde `/mi-actividad` (`MiActividadComponent`)

```mermaid
sequenceDiagram
  actor P as Pasajero
  participant MA as MiActividadComponent
  participant SV as ServiceValoraciones
  participant API as Backend API
  participant T as ToastService

  MA->>MA: cargarReservas() completa
  MA->>SV: getResenasConductor(conductorId) (por cada conductor de reserva Confirmada + Finalizado)
  API-->>MA: ResumenResenasConductor
  MA->>MA: Guarda trayectoId ya reseñados por currentUser en trayectosValorados
  P->>MA: Pulsa "Valorar trayecto" -> abrirModalValoracion(reserva)
  P->>MA: Elige 1..5 estrellas, tags opcionales y comentario (<= 500)
  P->>MA: Pulsa "Enviar valoración" -> enviarValoracion()
  MA->>SV: crearValoracion({ trayectoId, puntuacion, comentario, tags })
  SV->>API: POST /api/valoraciones (Bearer JWT)
  alt 200 / 201 OK
    API-->>SV: Resena creada
    MA->>MA: Añade trayectoId a trayectosValorados y cierra modal
    MA->>T: ToastService.success('Valoración enviada')
  else 400 / Error HTTP
    API-->>SV: HttpErrorResponse
    MA->>MA: errorValoracion -> alerta inline role="alert"
  end
```

- **Elegibilidad (`puedeValorar(reserva)`):** solo se habilita cuando `reserva.estado === 'Confirmada'`, `reserva.estadoTrayecto === 'Finalizado'` y `!trayectosValorados().has(reserva.trayectoId)`.
- **Comprobación silenciosa de duplicados (`comprobarValoracionesExistentes`):** tras `cargarReservas()`, agrupa los `conductorIdUsuario` únicos de reservas elegibles, consulta `getResenasConductor(conductorId)` en paralelo (`Promise.all`) y registra en `trayectosValorados` los `trayectoId` donde `resena.pasajeroUsuarioId === usuarioId`. Si una consulta falla, se ignora sin bloquear la vista.
- **Modal de valoración (`modalValoracionAbierto`):**
  - Selector de `1` a `5` estrellas con texto dinámico (`getTextoPuntuacion`: *Muy mejorable*, *Podría mejorar*, *Bien*, *Muy bien*, *Excelente*).
  - Etiquetas rápidas predefinidas: `etiquetasDisponibles = ['Puntual', 'Majo', 'Buen coche']` *(la etiqueta `'Puntual'` contabiliza para la medalla `PUNTUALIDAD_SUIZA`)*.
  - Comentario opcional en `<textarea maxlength="500">` con contador en vivo `{{ comentarioValoracion().length }}/500`.

### 3. Visualización de Media y Comentarios en `/perfil` (`PerfilComponent`)

```mermaid
flowchart TD
  A["PerfilComponent: cargarPerfil() o guardarPerfil()"] --> B{"¿esConductor && usuario.idUsuario?"}
  B -- "No" --> C["resumenResenas = null · solo pestaña Mi perfil"]
  B -- "Sí" --> D["cargarOpiniones(idUsuario) -> GET /api/conductores/{id}/resenas"]
  D --> E{"Estado de respuesta"}
  E -- "Cargando" --> F["Skeleton en pestaña Opiniones"]
  E -- "Error" --> G["Error inline + Reintentar"]
  E -- "OK" --> H["Badge cabecera ★ media (total) + pestaña Opiniones [N]"]
  H --> I["Tarjeta resumen (media, 5★, barras 5★..1★) + listado Lo que dicen tus pasajeros"]
```

- **Disparo de carga:** `cargarOpiniones(conductorId)` se ejecuta al cargar un perfil completado de conductor (`cargarPerfil()`) y al guardar un perfil con `esConductor === true` (`guardarPerfil()`). Si el usuario desactiva `esConductor` al editar, limpia `resumenResenas` a `null` y vuelve a `'perfil'`.
- **Acceso rápido en cabecera y pestañas:** cuando `esConductor() && totalResenasCount() > 0`, la cabecera muestra el botón pill `★ {{ puntuacionMediaValor() | number:'1.1-1' }} ({{ totalResenasCount() }})` que cambia directamente a la pestaña `'opiniones'`. La barra de pestañas (`Mi perfil` | `Opiniones`) solo es visible para conductores con perfil completado (`!isLoading() && !loadError() && perfilCompletado() && esConductor()`).
- **Cálculo defensivo mediante `computed()`:**
  - `totalResenasCount`: `res.totalResenas ?? res.resenas.length`.
  - `puntuacionMediaValor`: usa `res.puntuacionMedia` si es `number`; en caso contrario calcula el promedio aritmético sobre `res.resenas`.
  - `desgloseEstrellasMap`: usa `res.desgloseEstrellas` si existe; en caso contrario agrupa `Math.round(item.puntuacion)` entre `5` y `1`.
  - `obtenerPorcentajeEstrellas(estrella)`: `Math.round((cantidad / total) * 100)` para el ancho `[style.width.%]` de cada barra `5★..1★`.
- **Tarjetas de reseña (*Lo que dicen tus pasajeros*):** muestran foto o inicial de `pasajeroNombre`, fecha formateada con `date:'dd/MM/yyyy'`, estrellas (`1..5`), chip de ruta (`origenTrayecto → destinoTrayecto` si existe alguno), `comentario` (`max-w-[70ch]`) y chips de `parseTags(resena.tags)`.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `api/valoraciones` | `Bearer JWT` *(vía interceptor)* | **In:** `CrearValoracion { trayectoId, puntuacion, comentario, tags }`<br>**Out:** `Resena` | En `400 Bad Request` muestra mensaje específico (*"No se pudo registrar la valoración. Comprueba que el viaje esté finalizado o que no lo hayas valorado antes."*). En otros errores usa `extractApiErrorMessage()` y lo muestra en `errorValoracion` dentro del modal. |
| `GET` | `api/conductores/{conductorUsuarioId}/resenas` | `Bearer JWT` *(vía interceptor)* | **Out:** `ResumenResenasConductor` | En `/mi-actividad` falla en silencio (`comprobarValoracionesExistentes`). En `/perfil` muestra tarjeta de error con botón *Reintentar* dentro de la pestaña `Opiniones` sin ocultar `Mi perfil`. |

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Validaciones en `MiActividadComponent.enviarValoracion()`:**
  - `puntuacion`: obligatoria entre `1` y `5` (el botón **Enviar valoración** permanece deshabilitado mientras `puntuacionSeleccionada() === 0`).
  - `comentario`: opcional; si está vacío tras `trim()` se envía `null`. Máximo `500` caracteres (`errorValoracion` + `maxlength="500"`).
  - `tags`: lista separada por comas de las etiquetas activas, o `null` si no hay ninguna seleccionada.
  - **Bloqueo durante envío (`enviandoValoracion()`):** impide reentradas, deshabilita botones de cierre/envío e ignora clics en backdrop o `Escape`.
- **Prevención de revaloración en `/mi-actividad`:**
  - Al completarse `crearValoracion()`, el `trayectoId` se inserta en `trayectosValorados`, reemplazando inmediatamente el botón **Valorar trayecto** por el aviso *"Ya has valorado este trayecto."*
- **Estados en `/perfil` (pestaña `Opiniones`):**
  - **Cargando (`isLoadingOpiniones()`):** skeleton de 2 bloques.
  - **Error (`opinionesError()`):** aviso inline en `rose-50/60` con botón *Reintentar*.
  - **Vacío (`res.resenas.length === 0` o `resumenResenas() === null`):** tarjeta neutra *"Aún no tienes opiniones"*.
- **Singular / plural en resumen de `/perfil`:** muestra `"Basada en 1 opinión"` o `"Basada en N opiniones"`.

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-13: Cálculo Defensivo en Cliente de Agregados de Reputación (`computed()`)
- **Contexto:** El contrato `ResumenResenasConductor` contempla campos agregados opcionales (`puntuacionMedia`, `totalResenas`, `desgloseEstrellas`) además de `resenas: Resena[]`. Si un endpoint o mock devuelve únicamente `resenas`, la tarjeta de reputación mostraría ceros incoherentes.
- **Decisión:** Implementar `totalResenasCount`, `puntuacionMediaValor` y `desgloseEstrellasMap` como `computed()` que priorizan los valores del servidor y los recalculan localmente a partir de `resenas` cuando faltan.
- **Consecuencias:** Garantiza coherencia visual entre la puntuación media, las barras `5★..1★` y el listado de reseñas sin acoplar el renderizado a la presencia obligatoria de campos calculados en backend.

### ADR-14: Detección de Viajes Ya Valorados desde `/mi-actividad` sin Ampliar `MiReservaDto`
- **Contexto:** `MiReservaDto` no expone si el pasajero autenticado ya registró una valoración para ese `trayectoId`. Mostrar **Valorar trayecto** en viajes ya evaluados provocaría intentos fallidos `400` al pulsar enviar.
- **Decisión:** Cruzar en segundo plano `getResenasConductor(conductorId)` con el `idUsuario` de `ServiceAuth` para los conductores únicos de reservas confirmadas en trayectos finalizados, almacenando los `trayectoId` evaluados en `trayectosValorados` (`Set<number>`).
- **Consecuencias:** Mantiene intacto el contrato de `GET api/reservas/mis-reservas` y persiste el estado *"Ya has valorado este trayecto"* tras recargar la página, con degradación silenciosa si falla alguna consulta auxiliar.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Elegibilidad para valorar en `/mi-actividad`** | Revisar una reserva `Confirmada` en un trayecto `Finalizado` frente a un viaje `Activo` o en `EnEspera`. | Solo la reserva confirmada de trayecto finalizado muestra la franja con el botón **Valorar trayecto**. |
| **Validación de puntuación y comentario** | Abrir el modal de valoración sin elegir estrellas; probar luego límite de `500` caracteres. | El botón **Enviar valoración** está deshabilitado con `0` estrellas y el contador refleja `X/500`. |
| **Envío exitoso con etiqueta `'Puntual'`** | Seleccionar `5★`, marcar `'Puntual'`, escribir comentario opcional y pulsar **Enviar valoración**. | Ejecuta `POST api/valoraciones` con `tags: "Puntual"`, cierra el modal, muestra `ToastService.success` y cambia el bloque a *"Ya has valorado este trayecto."* |
| **Persistencia tras recarga (`F5`)** | Recargar `/mi-actividad` e ir a *Histórico*. | `comprobarValoracionesExistentes()` detecta la reseña previa y mantiene *"Ya has valorado este trayecto."* |
| **Error `400` al valorar** | Forzar respuesta `400` desde `POST api/valoraciones`. | El modal permanece abierto mostrando el mensaje específico en `role="alert"`. |
| **Visualización en `/perfil` como conductor** | Entrar a `/perfil` como conductor con reseñas y pulsar el pill `★ X.X (N)` o la pestaña **Opiniones**. | Muestra media global, estrellas, desglose `5★..1★` con barras proporcionales y tarjetas con ruta, comentario y chips de tags. |
| **Perfil sin opiniones o no conductor** | Abrir `/perfil` como pasajero (`esConductor = false`) y luego como conductor sin reseñas. | Como pasajero oculta la pestaña `Opiniones`; como conductor sin reseñas muestra *"Aún no tienes opiniones"*. |
