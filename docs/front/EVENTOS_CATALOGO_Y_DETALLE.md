# Catálogo, detalle y asistencia a eventos Tajamar

## 1. Objetivo
Este módulo permite consultar los eventos organizados en Tajamar, acceder a su información detallada, inscribirse o cancelar la asistencia y consultar los trayectos compartidos que tienen plazas disponibles para acudir a cada evento.

La funcionalidad se divide en dos partes:

- **FE-M03 – Catálogo y Vista Detallada de Eventos Tajamar.**
- **FE-M04 – Integración de Asistencia a Eventos y Bloque «Coches Disponibles».**

## 2. Tecnologías utilizadas
- Angular y TypeScript.
- HTML y CSS para la interfaz.
- `HttpClient` para las peticiones HTTP.
- RxJS y `Observable` para gestionar las respuestas del backend.
- Angular Router para la navegación.
- Microsoft SQL Server como base de datos del proyecto, gestionada desde el backend.

## 3. Estructura del módulo
Los principales archivos relacionados con esta funcionalidad son:

```text
frontend/src/app/
├── components/
│   ├── eventos-component/
│   │   ├── eventos-component.ts
│   │   ├── eventos-component.html
│   │   └── eventos-component.css
│   │
│   ├── evento-detalle-component/
│   │   ├── evento-detalle-component.ts
│   │   ├── evento-detalle-component.html
│   │   └── evento-detalle-component.css
│   │
│   └── crear-trayectos-component/
│       ├── crear-trayectos-component.ts
│       ├── crear-trayectos-component.html
│       └── crear-trayectos-component.css
│
├── models/
│   ├── evento.ts
│   ├── evento-detalle.ts
│   └── trayecto.ts
│
└── services/
    ├── eventos.ts
    └── trayectos.ts
```

La integración con los trayectos utiliza también los archivos generales del módulo de movilidad:

```text
frontend/src/app/
├── models/
│   └── trayecto.ts
│
└── services/
    └── trayectos.ts
```

## 4. Catálogo de eventos (FE-M03)
El catálogo se encuentra en la ruta:

`/eventos`

Su objetivo es mostrar los eventos disponibles para la comunidad Tajamar.

### Información mostrada
Cada tarjeta de evento presenta:

- Imagen del evento, cuando está disponible.
- Fecha y hora de inicio.
- Nombre del evento.
- Lugar de celebración.
- Número total de asistentes.
- Indicador de evento activo cuando corresponde.

Al seleccionar una tarjeta, el usuario accede a la vista detallada del evento.

### Estados de la vista
El componente contempla distintos estados:

- Carga de los eventos.
- Error al recuperar la información.
- Catálogo sin eventos.
- Ausencia de resultados al aplicar filtros.
- Catálogo con eventos disponibles.

## 5. Búsqueda y filtros
El catálogo incorpora dos filtros:

- **Búsqueda por nombre:** permite localizar eventos mediante su nombre.
- **Filtro por fecha:** permite seleccionar una fecha concreta.

Los filtros se aplican sobre los eventos recuperados del backend, sin realizar una nueva petición por cada cambio.

La búsqueda por nombre:

- Ignora diferencias entre mayúsculas y minúsculas.
- Elimina espacios sobrantes al principio y al final del texto.

El filtro de fecha compara el año, mes y día de inicio del evento.

Ambos filtros se combinan: un evento debe cumplir las dos condiciones seleccionadas para aparecer en los resultados.

También existe una opción para limpiar los filtros y recuperar la visualización completa del catálogo.

## 6. Vista detallada del evento (FE-M03)
La vista detallada utiliza la ruta:

`/eventos/:id`

El identificador del evento se obtiene de los parámetros de la ruta.

Si el identificador no es válido, se muestra un mensaje de error y no se solicita el detalle al backend.

### Información mostrada
La vista incluye:

- Imagen del evento o elemento alternativo cuando no hay imagen.
- Nombre.
- Fecha y hora de inicio.
- Lugar.
- Organizador, cuando existe.
- Descripción, cuando está disponible.
- Número total de asistentes.
- Estado del evento.
- Enlace para volver al catálogo.

El componente contempla estados de carga y error durante la recuperación de los datos.

## 7. Inscripción y cancelación de asistencia (FE-M04)
Desde el detalle del evento, los usuarios pueden gestionar su asistencia.

### Condiciones para inscribirse
La inscripción está disponible cuando:

- El usuario ha iniciado sesión.
- El evento está activo.
- La fecha de inicio del evento es posterior al momento actual.
- El usuario todavía no está inscrito.

Si el usuario no ha iniciado sesión, se muestra un mensaje con acceso al apartado de login.

Si el evento no admite nuevas inscripciones, se informa al usuario.

### Inscripción
La operación se realiza mediante:

`POST /api/eventos/{id}/asistir`

Cuando la operación finaliza correctamente:

- El evento pasa a figurar como inscrito para el usuario.
- Se incrementa el contador de asistentes.
- Se muestra un mensaje de confirmación.

### Cancelación
Cuando el usuario ya está inscrito, puede cancelar su asistencia mediante:

`DELETE /api/eventos/{id}/asistir`

Cuando la operación finaliza correctamente:

- El evento deja de figurar como inscrito.
- Se reduce el contador de asistentes, sin permitir que sea inferior a cero.
- Se muestra un mensaje de confirmación.

### Control de errores
El componente contempla:

- Indicador de operación en curso para evitar acciones duplicadas.
- Mensajes de error al inscribirse o cancelar.
- Tratamiento específico del código HTTP `409` durante la inscripción.
- Recarga del detalle del evento cuando se produce un conflicto, para sincronizar la información con el backend.

## 8. Bloque «Coches que van a este evento» (FE-M04)
En la vista detallada se incorpora un apartado de movilidad compartida:

**Coches que van a este evento**

Este bloque permite consultar trayectos asociados al evento que todavía disponen de plazas.

### Información de cada trayecto
Las tarjetas muestran, según los datos disponibles:

- Nombre e imagen del conductor.
- Valoración media del conductor, cuando existe.
- Número de valoraciones.
- Vehículo.
- Origen.
- Destino.
- Fecha y hora de salida.
- Plazas disponibles y plazas totales.

### Estados del bloque
Se contemplan los siguientes estados:

- Carga de los trayectos.
- Error al recuperar los coches disponibles.
- Ausencia de trayectos disponibles.
- Listado de trayectos encontrados.

### Recuperación de trayectos
El componente utiliza el método `getTrayectosDeEvento()` del servicio `TrayectosService`.

La petición recupera los trayectos asociados al identificador del evento y solicita únicamente aquellos que tienen plazas disponibles.

Se utiliza paginación con los siguientes parámetros:

- `eventoId`: identificador del evento.
- `soloConPlazas`: `true`.
- `pagina`: `1`.
- `tamanoPagina`: `50`.

## 9. Publicación de un trayecto asociado a un evento (FE-M04)
Desde el bloque de coches disponibles se ofrece la posibilidad de publicar un trayecto para acudir al evento.

El enlace conduce al formulario de creación de trayectos:

`/crear-trayecto`

Cuando el usuario ha iniciado sesión, se envía el identificador del evento mediante el parámetro de consulta:

`eventoId`

De esta forma, el formulario puede recibir la referencia del evento al que se quiere asociar el trayecto.

Si el usuario no ha iniciado sesión, se le ofrece acceso al login.

El servicio de trayectos incorpora el campo `eventoId` en la información enviada al backend al crear un trayecto. Este campo puede ser `null` cuando el trayecto no está asociado a un evento.

## 10. Servicios utilizados

### EventosService
Archivo:

`frontend/src/app/services/eventos.ts`

Servicio encargado de comunicarse con la API de eventos.

URL base:

`environment.apiPropia + 'api/eventos'`

Métodos disponibles:

| Método | Operación |
|---|---|
| `getEventos()` | Recupera el catálogo de eventos. |
| `getEventoPorId(id)` | Recupera el detalle de un evento. |
| `asistirEvento(id)` | Registra la asistencia del usuario. |
| `cancelarAsistencia(id)` | Cancela la asistencia del usuario. |

### TrayectosService
Archivo:

`frontend/src/app/services/trayectos.ts`

Para la integración con eventos se utiliza:

| Método | Operación |
|---|---|
| `getTrayectosDeEvento(eventoId)` | Recupera los trayectos con plazas disponibles asociados a un evento. |
| `crearTrayecto(datos)` | Envía al backend la información de un nuevo trayecto, incluido el identificador del evento cuando corresponda. |

## 11. Modelos de datos

### Evento
Archivo:

`frontend/src/app/models/evento.ts`

```typescript
export interface Evento {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  activo: boolean;
  totalAsistentes: number;
}
```

Representa la información necesaria para mostrar cada evento en el catálogo.

### EventoDetalle
Archivo:

`frontend/src/app/models/evento-detalle.ts`

```typescript
export interface EventoDetalle {
  id: number;
  nombre: string;
  inicio: string;
  lugar: string;
  imagen: string | null;
  activo: boolean;
  descripcion: string | null;
  organizador: {
    id: number;
    nombre: string;
  } | null;
  totalAsistentes: number;
  inscrito: boolean;
}
```

Incluye la información básica del evento y añade la descripción, los datos del organizador y el estado de inscripción del usuario actual.

## 12. Endpoints utilizados

| Método HTTP | Endpoint | Funcionalidad |
|---|---|---|
| GET | `/api/eventos` | Obtener el catálogo de eventos. |
| GET | `/api/eventos/{id}` | Obtener el detalle de un evento. |
| POST | `/api/eventos/{id}/asistir` | Inscribirse en un evento. |
| DELETE | `/api/eventos/{id}/asistir` | Cancelar la asistencia. |
| GET | `/api/trayectos` | Buscar trayectos, aplicando los filtros correspondientes. |
| POST | `/api/trayectos` | Crear un trayecto, asociado o no a un evento. |

## 13. Detección de cambios
Los componentes del catálogo y del detalle utilizan `ChangeDetectorRef` y `markForCheck()` después de actualizar los datos recibidos del backend.

Esto permite actualizar la interfaz tras las operaciones asíncronas, incluyendo la carga de eventos, la recuperación de trayectos y la gestión de asistencia.

## 14. Resumen funcional
Las funcionalidades documentadas en este módulo son:

| Funcionalidad | Tarea |
|---|---|
| Catálogo de eventos | FE-M03 |
| Tarjetas informativas | FE-M03 |
| Búsqueda por nombre | FE-M03 |
| Filtro por fecha | FE-M03 |
| Vista detallada | FE-M03 |
| Información del organizador y asistentes | FE-M03 |
| Inscripción a eventos | FE-M04 |
| Cancelación de asistencia | FE-M04 |
| Consulta de coches con plazas disponibles | FE-M04 |
| Acceso a la publicación de trayectos asociados | FE-M04 |

Este módulo conecta la consulta de eventos con la movilidad compartida, permitiendo que los usuarios conozcan las actividades de Tajamar y consulten opciones de transporte para acudir a ellas.
