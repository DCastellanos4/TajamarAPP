# FE-M06 · Alertas S.O.S. y Rescate Express
**Proyecto:** T-Llevo  
**Tarea:** FE-M06 — Botón S.O.S. y Modal de Rescate Express  
**Estado:** Done  
**Tecnologías:** Angular, TypeScript, RxJS, HttpClient y SignalR.

## 1. Descripción general
El módulo de Alertas S.O.S. permite que un alumno solicite ayuda para encontrar un trayecto compatible que le permita llegar a Tajamar.

La funcionalidad contempla dos acciones principales:

- **Publicar una alerta S.O.S.:** el alumno indica la zona desde la que necesita ayuda y una fecha y hora límite.
- **Ayudar a otro alumno:** los conductores pueden consultar las alertas compatibles con sus trayectos y confirmar un rescate utilizando uno de ellos.

La confirmación del rescate se integra con el sistema de reservas del backend. El frontend envía la solicitud y recibe la información de la reserva creada.

La tarea original contemplaba un botón flotante S.O.S. y un aviso de rescate en Home. La implementación actual sitúa el acceso S.O.S. en la barra de navegación y dispone de una pantalla específica de consulta en `/alertas-sos`. No se documenta un botón flotante independiente ni un banner de rescate en Home como funcionalidades implementadas.

## 2. Acceso e integración en la navegación
El acceso a la funcionalidad está integrado en `MenuComponent`, dentro de la barra superior de navegación.

### Botón S.O.S.
El botón permite abrir el modal de publicación de alertas.

Características:

- Solo se muestra cuando existe una sesión iniciada.
- Está situado en la navegación principal, junto a las acciones del usuario.
- Utiliza una presentación visual destacada en color rojo.
- Al pulsarlo ejecuta `abrirModalSos()`.

La apertura y el cierre se controlan mediante la propiedad `mostrarModalSos`.

- `abrirModalSos()`: abre el modal.
- `cerrarModalSos()`: cierra el modal.

El componente `AlertaSosModal` recibe la visibilidad mediante su entrada `visible` y comunica el cierre mediante el evento `cerrar`.

**Nota sobre el requisito:** aunque FE-M06 se denomina «Botón Flotante S.O.S.», la implementación verificada lo integra en la barra de navegación y no como un elemento flotante independiente.

### Navegación móvil y accesibilidad
En la evolución de `MenuComponent` se incorporaron mejoras para la navegación en dispositivos pequeños:

- Botón de apertura y cierre del menú móvil.
- Estado de apertura gestionado mediante una señal Angular.
- Atributo `aria-expanded` para comunicar el estado del menú.
- Atributo `aria-controls` para identificar la navegación controlada.
- Cierre automático al seleccionar un enlace.
- Cierre al producirse un cambio de ruta.
- Cierre mediante la tecla Escape.
- Recuperación del foco en el botón de apertura después de cerrar el menú con Escape.
- Cierre del menú antes de abrir el modal S.O.S.

También se incorporó un aviso para los usuarios autenticados cuyo perfil no está completo, informándoles de que deben completarlo para publicar o reservar viajes.

## 3. Modal de publicación de alertas
El componente `AlertaSosModal` permite crear una nueva solicitud de ayuda.

### Campos del formulario
| Campo | Tipo | Descripción |
|---|---|---|
| Zona | Texto | Zona desde la que el alumno necesita ayuda. Máximo 200 caracteres. |
| Hora límite | Fecha y hora | Fecha y hora hasta la que necesita que le rescaten. |

### Validaciones
Antes de enviar la solicitud se comprueba que:

- La zona no esté vacía después de eliminar los espacios iniciales y finales.
- Se haya indicado una hora límite.
- La fecha y hora sean válidas.
- La hora límite sea posterior al momento actual.

Si alguna validación falla, se muestra un mensaje de error y no se envía la petición.

### Publicación
Cuando los datos son válidos:

1. Se activa el estado de carga.
2. Se envían la zona y la hora límite a `AlertasService`.
3. La fecha se transforma al formato ISO mediante `toISOString()`.
4. Si la operación termina correctamente, se limpian los campos.
5. Se emite el evento `alertaCreada`.
6. Se solicita el cierre del modal mediante el evento `cerrar`.

Durante la publicación, los campos y el botón de envío quedan deshabilitados. También se impide cerrar el modal mientras la petición está en curso.

Si el backend devuelve un error, se muestra su mensaje cuando está disponible o un mensaje alternativo.

## 4. Consulta de alertas S.O.S.
La pantalla de consulta está implementada en `AlertasSosComponent` y se accede mediante la opción **Ayudar** del menú, en la ruta `/alertas-sos`.

Al inicializarse el componente se ejecuta `cargarAlertas()`.

### Información mostrada
Cada alerta se presenta en una tarjeta que contiene:

- Identificador de la solicitud.
- Zona de recogida.
- Fecha y hora límite.
- Estado visual de la alerta.
- Lista de trayectos compatibles.

Cada trayecto compatible muestra su identificador y la indicación de que dispone de plazas.

La disponibilidad y compatibilidad de los trayectos dependen del filtrado que realiza el backend. La aplicación no presenta como rescatables solicitudes que no cumplan las condiciones de compatibilidad proporcionadas por la API.

### Estados de la pantalla
La interfaz contempla diferentes estados:

- **Carga:** muestra «Cargando alertas S.O.S.».
- **Error:** informa de los problemas al consultar las alertas.
- **Listado vacío:** indica que no hay alertas compatibles disponibles.
- **Resultados:** muestra las tarjetas de las alertas recibidas.
- **Éxito:** muestra el mensaje de confirmación cuando se completa un rescate.

La pantalla dispone de un botón **Actualizar alertas**, que vuelve a ejecutar `cargarAlertas()`.

### Presentación y diseño
La pantalla utiliza una cuadrícula adaptable mediante CSS Grid.

Características visuales:

- Tarjetas con bordes redondeados y sombras.
- Identificación visual de las solicitudes S.O.S.
- Indicador de estado activo.
- Presentación destacada de la zona y la hora límite.
- Botones de rescate y actualización.
- Diseño responsive para pantallas pequeñas.

En dispositivos de hasta 600 píxeles de ancho, las tarjetas reducen su espaciado y los botones de rescate ocupan todo el ancho disponible.

## 5. Confirmación de rescates
Cada trayecto compatible dispone de un botón **Rescatar alerta**.

Al pulsarlo se ejecuta:

`rescatarAlerta(alerta.id, trayecto.id)`

El componente envía al servicio el identificador de la alerta y el identificador del trayecto seleccionado.

Durante la operación:

- Se muestra el texto «Rescatando...».
- Se deshabilitan los botones de rescate para evitar operaciones simultáneas.
- Se limpia el estado anterior de mensajes.

Cuando el backend confirma la operación:

1. Se recibe una respuesta de tipo `RescateSos`.
2. Se muestra un mensaje de rescate confirmado con el identificador de la reserva creada.
3. Se vuelve a cargar el listado de alertas.

### Gestión de conflictos HTTP 409
En la revisión posterior del componente se incorporó un tratamiento específico para las respuestas HTTP 409.

Cuando se recibe este código:

- Se vuelve a solicitar el listado de alertas mediante `cargarAlertas(false)`.
- Se actualiza la información disponible para reflejar el estado actual.
- Se muestra el mensaje de error proporcionado por el backend, cuando existe.

La gestión de mensajes contempla los campos `mensaje` y `title`, además de un mensaje alternativo cuando ninguno está disponible.

Esto permite gestionar situaciones en las que una alerta o un rescate ya no pueden completarse en las condiciones anteriores.

## 6. Servicio y comunicación con la API
La comunicación con el backend está centralizada en `AlertasService`, que utiliza `HttpClient`.

La URL base se construye a partir de:

`environment.apiPropia + 'api/alertas'`

### Endpoints utilizados
| Operación | Método HTTP | Endpoint |
|---|---|---|
| Consultar alertas activas | GET | `/api/alertas/activas` |
| Publicar alerta S.O.S. | POST | `/api/alertas/sos` |
| Confirmar rescate | POST | `/api/alertas/{id}/rescatar` |

### Datos enviados al publicar una alerta
La petición contiene:

- `zona`: zona indicada por el alumno.
- `horaLimite`: fecha y hora en formato ISO.

### Datos enviados al confirmar un rescate
La petición incluye:

- `trayectoId`: identificador del trayecto seleccionado.

### Respuestas
La consulta devuelve una colección de objetos `AlertaSos`.

La publicación utiliza el tipo `AlertaSosCreada` como respuesta.

La confirmación del rescate devuelve un objeto `RescateSos`, con el identificador de la reserva creada y el trayecto utilizado.

La separación entre `AlertaSos` y `AlertaSosCreada` permite representar de forma diferenciada los datos de una alerta consultada y los devueltos al crearla.

## 7. Modelos de datos
### AlertaSos
Archivo: `models/alertas/alerta-sos.ts`

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador de la alerta. |
| `alumnoId` | number | Identificador del alumno que publica la alerta. |
| `zona` | string | Zona de recogida indicada. |
| `horaLimite` | string | Fecha y hora límite de la solicitud. |
| `trayectos` | `TrayectoCompatible[]` | Trayectos compatibles recibidos. |

### AlertaSosCreada
Representa la respuesta específica de la API al publicar una alerta.

Se utiliza en el método `crearAlerta()` de `AlertasService`.

### TrayectoCompatible
Representa un trayecto compatible con una alerta.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador del trayecto. |

### RescateSos
Archivo: `models/alertas/rescate-sos.ts`

| Propiedad | Tipo | Descripción |
|---|---|---|
| `reservaId` | number | Identificador de la reserva creada. |
| `trayectoId` | number | Identificador del trayecto utilizado. |

## 8. Notificaciones S.O.S. en tiempo real mediante SignalR

La integración permite recibir avisos de nuevas alertas sin necesidad de actualizar manualmente la aplicación.

### Servicio activo: ServiceSignalR
La conexión utilizada por los componentes está centralizada en `ServiceSignalR`, ubicado en:

`services/service.signalr.ts`

El servicio se inicializa desde `app.ts`, observando el estado de autenticación de `ServiceAuth`:

- Cuando el usuario está autenticado, se inicia la conexión.
- Cuando deja de estar autenticado, se detiene la conexión.

La conexión utiliza el Hub:

`/hubs/notificaciones`

Características:

- Autenticación mediante el token JWT almacenado en `sessionStorage`.
- Configuración de `accessTokenFactory`.
- Soporte para WebSockets, Server-Sent Events y Long Polling.
- Reconexión automática con intervalos progresivos.
- Control del estado de conexión.
- Recuperación de las suscripciones a grupos activos después de una reconexión.

### Evento NuevaAlertaSos
`ServiceSignalR` registra el evento `NuevaAlertaSos`.

Cuando recibe una nueva alerta:

- Actualiza la señal `alertaSos`.
- Emite el evento mediante `onNuevaAlertaSos`.
- Muestra una notificación visual de tipo S.O.S.
- Incluye un aviso sonoro.
- Permite navegar al apartado `/alertas-sos`.

`AlertasSosComponent` se suscribe a `onNuevaAlertaSos` y actualiza el listado cuando recibe el evento.

De esta forma, la pantalla puede reflejar nuevas solicitudes sin depender exclusivamente del botón manual de actualización.

### Otros eventos gestionados por ServiceSignalR
El servicio central también gestiona eventos de otras funcionalidades de la aplicación:

- `NuevaReserva`.
- `PromocionCola`.
- `TrayectoCancelado`.
- `PlazasActualizadas`.
- `NuevaAlertaSos`.

Estos eventos forman parte de la integración general de SignalR del frontend. En esta documentación se describe su relación con FE-M06, sin atribuir a esta tarea el desarrollo de todos los flujos de notificaciones.

### NotificacionesService
También existe el archivo `services/notificaciones.ts`, que contiene una implementación de conexión SignalR y recepción de `NuevaAlertaSos`.

Sin embargo, en la revisión del código no se encontraron componentes que inyectasen este servicio. La conexión activa utilizada por los componentes se gestiona mediante `ServiceSignalR`.

Por tanto, se documenta `NotificacionesService` como implementación existente, pero no como el servicio central actualmente utilizado por la aplicación.

## 9. Fechas y zonas horarias
Para que las alertas S.O.S. puedan reconocer correctamente los trayectos compatibles, es necesario que las fechas de salida y las horas límite se comparen utilizando una referencia horaria común.

Durante las pruebas de integración se detectó una diferencia entre el tratamiento de las fechas de las alertas y el de los trayectos:

- Las alertas S.O.S. almacenaban su hora límite en UTC.
- Las fechas de salida de algunos trayectos se guardaban sin realizar la conversión correspondiente desde la hora local de Madrid.

Esta diferencia provocaba que trayectos que deberían ser compatibles quedasen excluidos de las búsquedas.

### Corrección aplicada en backend
Se incorporó una normalización de `FechaHoraSalida` a UTC en `TrayectoService`, tanto al crear como al editar trayectos.

La conversión contempla:

- Fechas que ya están expresadas en UTC.
- Fechas con zona horaria local.
- Fechas sin información de zona horaria, que se interpretan como hora de `Europe/Madrid`.

Además, en `TajamarAppContext` se configuró la lectura de `FechaHoraSalida` para identificar como UTC las fechas almacenadas en SQL Server.

De esta forma, la comparación entre las horas límite de las alertas y las fechas de salida de los trayectos utiliza una referencia coherente.

**Responsabilidad:** esta corrección pertenece al backend y fue desarrollada por David. Se incorporó a la rama frontend mediante el commit `ff268b5`.

## 10. Pruebas de funcionamiento
Se realizaron pruebas de integración utilizando la API y SQL Server ejecutados mediante Docker.

### Publicación y consulta de alertas
- Se comprobó la publicación de una alerta S.O.S. indicando una zona de recogida y una hora límite.
- Se verificó que la alerta aparecía en la pantalla de consulta.
- Se comprobó la presentación de su estado, zona y fecha límite.

### Compatibilidad de trayectos
Se reprodujo el caso que había permitido detectar el problema de conversión horaria:

| Dato | Valor de prueba |
|---|---|
| Zona de recogida | Vallecas |
| Destino | Tajamar |
| Fecha del trayecto | 16/12/2026 |
| Hora de salida | 08:15 |
| Hora límite de la alerta | 08:38 |

Tras incorporar la corrección de UTC y reconstruir la API mediante Docker, se publicó un nuevo trayecto de prueba.

**Resultado:** el sistema reconoció el trayecto como compatible y lo mostró en la alerta de Vallecas.

### Confirmación del rescate
Se pulsó el botón **Rescatar alerta** sobre el trayecto compatible.

La API devolvió el mensaje:

`¡Rescate confirmado! Se ha creado la reserva 1.`

Se comprobó también:

- La desaparición de la alerta de la lista de solicitudes activas.
- La actualización de la información en «Mi actividad».
- La identificación del trayecto como rescate S.O.S.
- La actualización de las plazas disponibles.

### Notificaciones en tiempo real
Se realizó una prueba con dos sesiones de usuario independientes:

| Participante | Rol | Acción |
|---|---|---|
| David | Conductor | Mantener abierta la aplicación con un trayecto compatible. |
| Mónica | Alumna solicitante | Publicar una nueva alerta S.O.S. desde Atocha. |

**Resultado comprobado:**

- El conductor recibió una notificación sin necesidad de entrar previamente en el apartado «Ayudar».
- Se recibió el evento `NuevaAlertaSos`.
- Se mostró el aviso S.O.S. correspondiente.
- El aviso permitió acceder al apartado de alertas.

### Resultado de las pruebas
Las pruebas realizadas permitieron comprobar:

- Publicación de alertas.
- Consulta de solicitudes activas.
- Identificación de trayectos compatibles.
- Comparación correcta de fechas tras la normalización a UTC.
- Confirmación de rescates.
- Creación de reservas.
- Actualización de la información relacionada con el rescate.
- Recepción de nuevas alertas mediante SignalR.

## 11. Estructura de archivos

```text
frontend/src/app/
├── components/
│   ├── alerta-sos-modal/
│   │   ├── alerta-sos-modal.ts
│   │   ├── alerta-sos-modal.html
│   │   └── alerta-sos-modal.css
│   │
│   ├── alertas-sos-component/
│   │   ├── alertas-sos-component.ts
│   │   ├── alertas-sos-component.html
│   │   └── alertas-sos-component.css
│   │
│   └── menu-component/
│       ├── menu-component.ts
│       ├── menu-component.html
│       └── menu-component.css
│
├── models/
│   └── alertas/
│       ├── alerta-sos.ts
│       └── rescate-sos.ts
│
└── services/
    ├── alertas.ts
    ├── service.signalr.ts
    └── notificaciones.ts
```

Otros archivos relacionados:

- `app.ts`: inicialización y ciclo de vida de la conexión SignalR.
- `service.auth.ts`: estado de autenticación utilizado para controlar la conexión.
- `environment.development.ts` / `environment.ts`: configuración de la URL de la API según el entorno.

## 12. Consideraciones técnicas
- Los componentes utilizan el sistema de módulos de Angular (`standalone: false`).
- La comunicación HTTP se realiza mediante `HttpClient`.
- Los servicios devuelven `Observable` para gestionar las respuestas asíncronas.
- Se utiliza `ChangeDetectorRef` en `AlertasSosComponent` para actualizar la vista durante los cambios de estado.
- El modal utiliza `@Input` y `@Output` para comunicarse con el menú.
- El formulario utiliza `ngModel` y `ngSubmit`.
- La conexión SignalR se centraliza en `ServiceSignalR`.
- La autenticación se integra mediante JWT.
- La disponibilidad de las alertas y la compatibilidad de los trayectos dependen de la información proporcionada por el backend.
- La creación efectiva de la reserva corresponde al backend, no al componente Angular.

## 13. Responsabilidades y evolución
FE-M06 forma parte del trabajo frontend de Mónica, con integración de servicios y cambios compartidos con otros integrantes del equipo.

### Mónica — Frontend
Trabajo frontend relacionado con FE-M06:

- Integración inicial de la publicación y consulta de alertas S.O.S.
- Desarrollo e integración del modal de publicación.
- Integración de la pantalla de alertas y confirmación de rescates.
- Integración de la recepción de notificaciones S.O.S. en tiempo real.
- Integración de `ServiceSignalR` con el ciclo de autenticación de la aplicación y los componentes correspondientes.

### Harry — Frontend
En el commit `3cd64fd` (`wip(frontend): implementacion de las funcionalidades faltantes (revision pendiente)`, 17/12/2026) se incorporaron cambios sobre el módulo:

- Gestión de respuestas HTTP 409 al confirmar rescates.
- Recarga del listado después de recibir un conflicto.
- Compatibilidad con distintos formatos de mensaje de error.
- Mejoras de navegación móvil y accesibilidad en `MenuComponent`.
- Aviso de perfil incompleto.
- Integración del acceso de publicación con la ruta `/publicar`.
- Uso del modelo `AlertaSosCreada` en la respuesta de creación de alertas.

Estas modificaciones se documentan como evolución compartida, sin atribuirlas a la implementación inicial de Mónica.

### David — Backend
Trabajo backend relacionado con la integración:

- Corrección de la normalización horaria de los trayectos a UTC.
- Integración de la información de fechas necesaria para comparar trayectos y alertas.
- Funcionamiento de los endpoints de alertas y rescate junto con la creación de reservas.

La creación y persistencia de la reserva al confirmar el rescate corresponden al backend.

### Relación con otras tareas
FE-M06 utiliza la infraestructura de notificaciones SignalR del proyecto, relacionada también con FE-H06 y BE-D08.

La integración de la conexión general y sus eventos no convierte el desarrollo completo de SignalR en parte exclusiva de FE-M06.

## 14. Información del módulo
| Dato | Valor |
|---|---|
| Módulo | Alertas S.O.S. y Rescate Express |
| Tarea | FE-M06 |
| Estado | Done |
| Tecnología | Angular, TypeScript, RxJS y HttpClient |
| Comunicación en tiempo real | SignalR |
| Ruta de consulta | `/alertas-sos` |
| Servicio de alertas | `AlertasService` |
| Servicio de notificaciones activo | `ServiceSignalR` |
| Persistencia | SQL Server mediante backend .NET |
| Entorno de pruebas | Docker Compose |