# 🚨 FE-H08: Alertas S.O.S. y Rescate de Compañeros

## 📌 Resumen de la Tarea

- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada
- **Objetivo:** Permitir a cualquier alumno autenticado lanzar una alerta de rescate urgente hacia Tajamar desde el modal global `<app-alerta-sos-modal>` (disponible en el menú principal y en `/alertas`) y ofrecer en `/alertas` un tablero editorial claro donde los conductores vean alertas activas compatibles con sus trayectos y puedan confirmar el rescate en un clic.

### Archivos Principales

| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/alertas-sos.ts` | Interfaces `AlertaTrayectoCompatible`, `AlertaSos`, `CrearAlertaSosRequest` y `CrearAlertaSosResponse`. |
| `frontend/src/app/models/rescate-sos.ts` | Interfaces `RescateSosRequest` y `RescateSosResponse` (`reservaId`, `trayectoId`). |
| `frontend/src/app/services/service.alertas.ts` | Cliente HTTP (`providedIn: 'root'`) sobre `api/alertas` para `getAlertasActivas()`, `crearAlerta()` y `rescatarAlerta()`. |
| `frontend/src/app/components/alerta-sos-modal-component/alerta-sos-modal-component.ts` / `.html` / `.css` / `.spec.ts` | Modal reutilizable (`app-alerta-sos-modal`) para solicitar rescate S.O.S. con atajos temporales (`+30 min`, `+45 min`, `+1 h`), validación local, envío en UTC ISO y cierre accesible. |
| `frontend/src/app/components/alertas-sos-component/alertas-sos-component.ts` / `.html` / `.css` / `.spec.ts` | Tablero `/alertas` (`app-alertas-sos-component`) que cruza alertas activas con `getMisViajes()`, escucha eventos SignalR (`onPlazasActualizadas`, `onTrayectoCancelado`) y ejecuta el rescate sobre trayectos compatibles. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos y Contratos (`models/alertas-sos.ts` y `models/rescate-sos.ts`)

```typescript
// models/alertas-sos.ts
export interface AlertaTrayectoCompatible {
  id: number;
}

export interface AlertaSos {
  id: number;
  alumnoId: number;
  zona: string;
  horaLimite: string;
  trayectos: AlertaTrayectoCompatible[];
}

export interface CrearAlertaSosRequest {
  zona: string;
  horaLimite: string;
}

export interface CrearAlertaSosResponse {
  id: number;
  zona: string;
  horaLimite: string;
}

// models/rescate-sos.ts
export interface RescateSosRequest {
  trayectoId: number;
}

export interface RescateSosResponse {
  reservaId: number;
  trayectoId: number;
}
```

### 2. Modal Global de Solicitud de Rescate (`AlertaSosModalComponent`)

Declarado con selector `app-alerta-sos-modal` (`standalone: false`), permite lanzar una alerta S.O.S. sin abandonar la pantalla actual (instanciado tanto en la barra global como dentro de `/alertas`):

- **Entradas y salidas:** `@Input() visible = false`, `@Output() cerrar = new EventEmitter<void>()` y `@Output() alertaCreada = new EventEmitter<CrearAlertaSosResponse>()`.
- **Inicialización al abrir (`ngOnChanges`):** cuando `visible` pasa a `true`, limpia `error`, calcula `minDateTime` en formato local `YYYY-MM-DDTHH:mm` (`toLocalDateTimeInput(new Date())`) y, si `horaLimite()` está vacío, preselecciona `+45 min` mediante `aplicarAtajoMinutos(45)`.
- **Atajos rápidos de tiempo:** `atajosMinutos = [30, 45, 60]` (`+30 min`, `+45 min`, `+1 h`), recalculando `minDateTime` y `horaLimite` en cada pulsación.
- **Envío (`publicarAlerta()`):** valida `zona` no vacía y `horaLimite` válida y posterior al instante actual, envía `POST api/alertas/sos` con `horaLimite: fechaLimite.toISOString()`, limpia los campos, lanza `ToastService.success(..., 'Alerta S.O.S. enviada')`, emite `alertaCreada` y emite `cerrar`.

```mermaid
sequenceDiagram
  actor P as Compañero (Pasajero)
  participant M as AlertaSosModalComponent
  participant SA as ServiceAlertas
  participant API as POST /api/alertas/sos
  participant T as ToastService

  P->>M: Abre modal (visible = true)
  M->>M: Limpia error, fija minDateTime y aplica +45 min si horaLimite está vacío
  P->>M: Indica zona y ajusta hora límite (+30m / +45m / +1h o manual)
  P->>M: Pulsa "Publicar alerta S.O.S."
  M->>M: Valida zona no vacía y fechaLimite > ahora
  M->>SA: crearAlerta({ zona, horaLimite: ISO UTC })
  SA->>API: POST con Bearer JWT
  alt 200 / 201 OK
    API-->>SA: CrearAlertaSosResponse { id, zona, horaLimite }
    M->>T: ToastService.success('Alerta S.O.S. enviada')
    M-->>P: Emite alertaCreada + cerrar
  else Error HTTP / Validación
    API-->>SA: HttpErrorResponse
    M->>M: extractApiErrorMessage() -> alerta inline role="alert"
  end
```

### 3. Tablero `/alertas` y Ayuda con Trayectos Compatibles (`AlertasSosComponent`)

`AlertasSosComponent` (`standalone: false`) centraliza las alertas activas que encajan con los viajes del conductor:

- **Carga paralela resiliente (`cargarAlertas(mostrarLoader = true)`):**
  - Invoca en paralelo `ServiceAlertas.getAlertasActivas()` y `ServiceTrayectos.getMisViajes().catch(() => [])`.
  - Indexa los viajes propios en `viajesPorId` (`computed()` → `Map<number, TrayectoResumenDto>`) para enriquecer cada `AlertaTrayectoCompatible` (`{ id }`) mediante `getTrayectoDetalle(id)` con `origen → destino`, `fechaHoraSalida` y `plazasDisponibles`.
  - Si `getMisViajes()` falla o no contiene el viaje, el componente no bloquea la tarjeta y muestra el fallback `Trayecto #{{ t.id }}` — *"Con plazas disponibles hacia Tajamar"*.
- **Actualización reactiva en vivo (SignalR):**
  - `ngOnInit()` se suscribe (con `takeUntilDestroyed`) a `ServiceSignalR.onPlazasActualizadas` y `ServiceSignalR.onTrayectoCancelado` para ejecutar `cargarAlertas(false)` en segundo plano sin mostrar el skeleton.
- **Estética y estados de UI:**
  - Cabecera editorial clara (`bg-white text-black`, `max-w-5xl`) con indicador pulsante rojo *"Asistencia urgente entre compañeros"*, botón `Actualizar` y botón rojo `Solicitar rescate` (abre `<app-alerta-sos-modal>` enlazado con `(alertaCreada)="cargarAlertas(false)"`).
  - Estados dedicados: skeleton de 2 tarjetas (`cargando()`), tarjeta de error con *Reintentar* (`error()`), estado vacío con acciones `Publicar trayecto` (`/publicar`) y `Necesito un rescate`, y listado de tarjetas por `AlertaSos`.
  - Cada tarjeta muestra franja superior `rose-50/60` (`S.O.S. #id` + `Hora límite`), conector vertical (`• Zona de recogida` en `#c81e1e` → `■ Tajamar` en negro) y la lista `Tus trayectos compatibles (N)` con botón **`Confirmar rescate`**.

```mermaid
flowchart TD
  A["Visita /alertas"] --> B["Promise.all(getAlertasActivas, getMisViajes con fallback [])"]
  B --> C{"Estado de carga"}
  C -- "Cargando" --> D["Skeleton de 2 tarjetas"]
  C -- "Error" --> E["Tarjeta error + Reintentar"]
  C -- "alertas().length == 0" --> F["Estado vacío + CTA /publicar o Solicitar rescate"]
  C -- "Con alertas" --> G["Tarjetas S.O.S. + cruce viajesPorId"]
  G --> H["Pulsa Confirmar rescate (alertaId, trayectoId)"]
  H --> I["POST /api/alertas/{alertaId}/rescatar { trayectoId }"]
  I -- "Éxito" --> J["ToastService.success('Rescate confirmado') + cargarAlertas(false)"]
  I -- "Error (ej. ya atendida)" --> K["ToastService.error('Rescate no disponible') + cargarAlertas(false)"]
```

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/alertas/activas` | `Bearer JWT` | **Out:** `AlertaSos[]` (`{ id, alumnoId, zona, horaLimite, trayectos: [{ id }] }`) | Fija `error` si es carga inicial o la lista está vacía, y lanza `ToastService.error(..., 'Error al cargar alertas')`. |
| `POST` | `api/alertas/sos` | `Bearer JWT` | **In:** `CrearAlertaSosRequest { zona, horaLimite }`<br>**Out:** `CrearAlertaSosResponse { id, zona, horaLimite }` | Extrae mensaje con `extractApiErrorMessage()` y lo muestra en alerta inline dentro del modal sin cerrarlo. |
| `POST` | `api/alertas/{alertaId}/rescatar` | `Bearer JWT` | **In:** `RescateSosRequest { trayectoId }`<br>**Out:** `RescateSosResponse { reservaId, trayectoId }` | Muestra `ToastService.error(..., 'Rescate no disponible')` (fallback si otro conductor ya atendió la alerta) y recarga `cargarAlertas(false)`. |

*(Auxiliar de enriquecimiento en `/alertas`: `ServiceTrayectos.getMisViajes()` con captura silenciosa a `[]` para evitar bloquear el tablero si falla).*

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI

- **Validaciones de `AlertaSosModalComponent`:**
  - `zona`: obligatoria tras `trim()`, longitud máxima HTML `maxlength="200"`.
  - `horaLimite`: obligatoria, `datetime-local` con mínimo dinámico `minDateTime()`, validada en cliente como fecha válida y estrictamente posterior a `new Date()`.
  - **Bloqueo durante envío (`cargando()`):** deshabilita inputs, atajos rápidos, botones de cierre y envío, e ignora `Escape` o clics en el backdrop hasta finalizar la petición.
- **Control de concurrencia en `AlertasSosComponent.rescatarAlerta()`:**
  - El signal `rescateEnCurso` almacena la clave `${alertaId}-${trayectoId}` mientras dura el `POST`; si `rescateEnCurso() !== null`, bloquea cualquier otro botón **Confirmar rescate** de la página y muestra `"Confirmando..."` en el botón pulsado.
  - Al finalizar (tanto en éxito como en error), ejecuta `cargarAlertas(false)` para retirar de inmediato la alerta atendida o sin plazas.
- **Sincronización entre modal local y tablero `/alertas`:**
  - Cuando `<app-alerta-sos-modal>` se abre desde `/alertas`, el evento `(alertaCreada)` ejecuta `cargarAlertas(false)`.
- **Tests unitarios (Vitest):**
  - `alerta-sos-modal-component.spec.ts` (`1` test): verifica la creación de `AlertaSosModalComponent`.
  - `alertas-sos-component.spec.ts` (`1` test): verifica la creación de `AlertasSosComponent` declarando también `AlertaSosModalComponent`, con `ReactiveFormsModule`, `provideHttpClient()` y `provideRouter([])`.

---

## 🏛️ Registro de Decisiones de Arquitectura (ADRs)

### ADR-11: Enriquecimiento en Cliente de Trayectos Compatibles mediante `viajesPorId`
- **Contexto:** `GET /api/alertas/activas` devuelve únicamente `{ id }` en `alerta.trayectos` (`AlertaTrayectoCompatible[]`), sin origen, destino, fecha de salida ni plazas libres.
- **Decisión:** Cargar `ServiceTrayectos.getMisViajes()` una sola vez en paralelo con `getAlertasActivas()` y construir el mapa reactivo `viajesPorId` (`computed()`), ofreciendo un texto alternativo genérico (`Trayecto #id`) si la consulta auxiliar falla.
- **Consecuencias:** Evita peticiones N+1 por cada tarjeta de alerta y mantiene el tablero operativo aunque falle la carga de detalles de viajes.

### ADR-12: Bloqueo Global de Rescate Concurrente y Refresco Inmediato
- **Contexto:** Varios conductores compatibles pueden visualizar la misma alerta S.O.S. simultáneamente y pulsar **Confirmar rescate** casi al mismo tiempo, o un conductor puede hacer doble clic sobre distintos trayectos compatibles.
- **Decisión:** Bloquear todos los botones de rescate mediante `rescateEnCurso` mientras exista una petición en curso y refrescar la lista con `cargarAlertas(false)` tanto en éxito como en error.
- **Consecuencias:** Previene envíos duplicados desde el cliente y asegura que la UI refleje al instante cuando una alerta ya fue rescatada por otro compañero.

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado Esperado |
| :--- | :--- | :--- |
| **Validación de campos en modal S.O.S.** | Abrir el modal e intentar publicar con `zona` vacía o con `horaLimite` pasada. | No llama a `POST api/alertas/sos`; muestra el mensaje de error inline (`role="alert"`). |
| **Atajos rápidos y bloqueo al enviar** | Pulsar `+30 min`, `+45 min` o `+1 h`, rellenar zona y enviar. | Actualiza `horaLimite` en formato local, bloquea cierre por `Escape`/backdrop mientras `cargando()` es `true` y al completar muestra `ToastService.success`. |
| **Tablero `/alertas` con trayecto compatible** | Tener un viaje activo hacia Tajamar antes de la `horaLimite` de una alerta activa y entrar en `/alertas`. | Muestra la tarjeta `S.O.S. #id` con zona de recogida → `Tajamar` y el detalle del trayecto compatible (`origen → destino`, salida y plazas libres). |
| **Confirmar rescate con éxito** | Pulsar **Confirmar rescate** sobre un trayecto compatible con plazas libres. | Muestra `"Confirmando..."`, deshabilita otros botones mientras dura la petición, lanza toast `Rescate confirmado` con `trayectoId` y `reservaId`, y refresca el tablero. |
| **Rescate ya atendido (condición de carrera)** | Simular que otro conductor rescata la alerta antes y pulsar **Confirmar rescate**. | Muestra `ToastService.error` (`Rescate no disponible`) y ejecuta `cargarAlertas(false)` actualizando la lista. |
| **Refresco automático por SignalR** | Con `/alertas` abierto, provocar `PlazasActualizadas` o `TrayectoCancelado` desde otra pestaña. | El tablero ejecuta `cargarAlertas(false)` en segundo plano sin mostrar el skeleton. |
| **Tests del módulo** | Ejecutar `npx ng test --watch=false` en `frontend/`. | Pasan `alerta-sos-modal-component.spec.ts` (`1`) y `alertas-sos-component.spec.ts` (`1`) en Vitest. |
