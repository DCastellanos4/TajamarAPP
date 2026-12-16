# Alertas S.O.S. y Modal de Rescate Express

## 1. Descripción general
El módulo de Alertas S.O.S. permite a los alumnos solicitar ayuda para encontrar un trayecto compatible que les permita llegar a Tajamar.

La funcionalidad contempla dos acciones principales:

- **Publicar una alerta S.O.S.:** el alumno indica la zona desde la que necesita ayuda y una fecha y hora límite.
- **Ayudar a otro alumno:** los conductores pueden consultar las alertas compatibles con sus trayectos y confirmar un rescate utilizando uno de ellos.

Cuando se confirma un rescate, el sistema recibe la información de la reserva creada por el backend.

## 2. Acceso e integración en la navegación
El acceso a la funcionalidad está integrado en `MenuComponent`, dentro de la barra superior de navegación.

### Botón S.O.S.
El botón permite abrir el modal de publicación de alertas.

Características:

- Solo se muestra cuando existe una sesión iniciada.
- Está situado en la barra superior, junto a las acciones del usuario.
- Utiliza una presentación visual destacada en color rojo.
- Al pulsarlo ejecuta el método `abrirModalSos()`.

### Control del modal
La apertura y el cierre se gestionan mediante la propiedad:

`mostrarModalSos`

Inicialmente tiene el valor `false`.

Los métodos responsables son:

- `abrirModalSos()`: cambia el valor a `true`.
- `cerrarModalSos()`: cambia el valor a `false`.

El componente `AlertaSosModal` recibe esta propiedad mediante su entrada `visible` y comunica el cierre mediante el evento `cerrar`.

**Nota:** aunque la tarea se identifica como botón flotante S.O.S., la implementación actual sitúa el botón dentro de la barra de navegación, no como un elemento flotante independiente.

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
2. Se envían la zona y la hora límite al servicio `AlertasService`.
3. La fecha se transforma al formato ISO mediante `toISOString()`.
4. Si la operación termina correctamente, se limpian los campos.
5. Se emite el evento `alertaCreada`.
6. Se solicita el cierre del modal mediante el evento `cerrar`.

Durante la publicación, los campos y el botón de envío quedan deshabilitados. También se impide cerrar el modal mientras la petición está en curso.

Si el backend devuelve un error, se muestra su mensaje cuando está disponible o un mensaje alternativo.

## 4. Consulta de alertas S.O.S.
La pantalla de consulta está implementada en `AlertasSosComponent` y se accede mediante la opción **Ayudar** del menú, en la ruta `/alertas-sos`.

Al inicializarse el componente, se ejecuta `cargarAlertas()`.

### Información mostrada
Cada alerta se presenta en una tarjeta que contiene:

- Identificador de la solicitud.
- Zona de recogida.
- Fecha y hora límite.
- Estado visual de la alerta.
- Lista de trayectos compatibles.

Cada trayecto compatible muestra su identificador y la indicación de que dispone de plazas.

### Estados de la pantalla
La interfaz contempla diferentes estados:

- **Carga:** muestra el texto «Cargando alertas S.O.S.».
- **Error:** informa de los problemas al consultar las alertas.
- **Listado vacío:** indica que no hay alertas compatibles disponibles.
- **Resultados:** muestra las tarjetas de las alertas recibidas.
- **Éxito:** muestra el mensaje de confirmación cuando se completa un rescate.

La pantalla también dispone de un botón **Actualizar alertas**, que vuelve a ejecutar `cargarAlertas()`.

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
- Se deshabilitan los botones de rescate para evitar nuevas operaciones simultáneas.
- Se limpia el estado anterior de mensajes.

Cuando el backend confirma la operación:

1. Se recibe la respuesta de tipo `RescateSos`.
2. Se muestra un mensaje de rescate confirmado con el identificador de la reserva creada.
3. Se vuelve a cargar el listado de alertas.

Si se produce un error, se muestra el mensaje recibido del backend o uno alternativo.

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
La petición de creación contiene:

- `zona`: zona indicada por el alumno.
- `horaLimite`: fecha y hora en formato ISO.

### Datos enviados al confirmar un rescate
La petición incluye:

- `trayectoId`: identificador del trayecto seleccionado.

### Respuestas
La consulta devuelve una colección de objetos `AlertaSos`.

La publicación devuelve una alerta creada de tipo `AlertaSos`.

La confirmación del rescate devuelve un objeto `RescateSos`, con el identificador de la reserva creada y el trayecto utilizado.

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

## 8. Estructura de archivos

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
│       └── menu-component.html
│
├── models/
│   └── alertas/
│       ├── alerta-sos.ts
│       └── rescate-sos.ts
│
└── services/
    └── alertas.ts
```

## 9. Consideraciones técnicas
- Los componentes utilizan el sistema de módulos de Angular (`standalone: false`).
- La comunicación HTTP se realiza mediante `HttpClient`.
- El servicio devuelve `Observable` para gestionar las respuestas asíncronas.
- Se utiliza `ChangeDetectorRef` en `AlertasSosComponent` para actualizar la vista durante los cambios de estado.
- El modal utiliza `@Input` y `@Output` para comunicarse con el menú.
- El formulario utiliza `ngModel` y `ngSubmit`.
- La interfaz contempla estados de carga y error para informar al usuario del resultado de las operaciones.
- La disponibilidad de las alertas y la compatibilidad de los trayectos dependen de la información proporcionada por el backend.

## 10. Gestión de fechas y zonas horarias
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

**Importante:** esta corrección pertenece al backend y se incorporó a la rama frontend mediante el commit `ff268b5`, procedente de la corrección desarrollada por David.

## 11. Pruebas de funcionamiento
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

### Resultado final
Las pruebas confirmaron el funcionamiento integrado del módulo:

- Publicación de alertas.
- Consulta de solicitudes activas.
- Identificación de trayectos compatibles.
- Comparación correcta de fechas tras la normalización a UTC.
- Confirmación de rescates.
- Creación de reservas.
- Actualización de la información relacionada con el rescate.

## 12. Información del módulo
**Módulo:** Alertas S.O.S. y Rescate Express  
**Tecnología:** Angular, TypeScript, RxJS y HttpClient  
**Ruta de consulta:** `/alertas-sos`
**Servicio frontend:** `AlertasService`
**Persistencia:** SQL Server mediante backend .NET
**Entorno de pruebas:** Docker Compose

## 13. Notificaciones S.O.S. en tiempo real mediante SignalR

Se ha incorporado la recepción de notificaciones S.O.S. en tiempo real para los conductores que tienen trayectos compatibles con una solicitud de rescate.

### Comunicación mediante SignalR

La conexión se gestiona desde `NotificacionesService`, utilizando la biblioteca `@microsoft/signalr`.

Características:

- Conexión al Hub `/hubs/notificaciones`.
- Autenticación mediante el token JWT almacenado en `sessionStorage`.
- Conexión y desconexión según el estado de autenticación del usuario.
- Reconexión automática si se interrumpe la conexión.
- Recepción de los eventos `RecibirNotificacion` y `NuevaAlertaSos`.

El servicio mantiene la última alerta recibida mediante la señal `alertaSos`, que permite actualizar la interfaz sin necesidad de recargar la página.

### Aviso visual en la navegación

`MenuComponent` recibe la señal `alertaSos` de `NotificacionesService` y muestra automáticamente una tarjeta de aviso debajo de la barra de navegación.

La tarjeta presenta:

- Identificación de la nueva solicitud mediante la etiqueta S.O.S.
- Nombre del alumno que necesita ayuda.
- Zona de recogida.
- Hora límite, mostrada en la hora local del navegador.
- Botón **Ver solicitud**, que lleva a `/alertas-sos`.
- Botón de cierre para descartar el aviso.

El aviso solo se muestra cuando existe una sesión iniciada y se ha recibido una nueva alerta.

Al pulsar **Ver solicitud**, se cierra el aviso y se navega al listado de alertas S.O.S.

### Prueba de integración en tiempo real

Se realizó una prueba con dos sesiones de usuario independientes:

| Participante | Rol | Acción |
|---|---|---|
| David | Conductor | Mantener abierta la aplicación con un trayecto compatible. |
| Mónica | Alumna solicitante | Publicar una nueva alerta S.O.S. desde Atocha. |

**Resultado comprobado:**

1. El conductor recibió la notificación sin necesidad de entrar previamente en el apartado «Ayudar».
2. SignalR recibió correctamente los eventos `RecibirNotificacion` y `NuevaAlertaSos`.
3. La tarjeta apareció automáticamente debajo de la navegación.
4. Se mostró el nombre de la alumna, la zona Atocha y la hora límite 20:45.
5. El botón **Ver solicitud** abrió correctamente el apartado de alertas S.O.S.

**Resultado final:** recepción y presentación visual de nuevas alertas S.O.S. en tiempo real verificadas mediante una prueba funcional con dos usuarios.

### Archivos frontend incorporados

- `services/notificaciones.ts`: conexión SignalR y recepción de eventos.
- `app.ts`: inicialización del servicio de notificaciones.
- `components/menu-component/menu-component.ts`: acceso a la señal y gestión de las acciones del aviso.
- `components/menu-component/menu-component.html`: tarjeta visual de notificación.