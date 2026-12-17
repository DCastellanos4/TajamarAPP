# Mi Actividad y Mis Viajes
## 1. Descripción general

El módulo **Mi Actividad** permite al usuario consultar y gestionar los trayectos en los que participa como pasajero y los viajes que ha publicado como conductor.

He organizado la información en dos apartados principales:

- **Mis reservas:** muestra los trayectos en los que el usuario participa como pasajero, permitiendo consultar su estado, contactar con el conductor y gestionar la reserva.
- **Mis trayectos:** muestra los viajes publicados por el usuario como conductor, incluyendo sus plazas disponibles y la información de los pasajeros.

La pantalla también integra la gestión de reservas, la consulta de pasajeros, las notificaciones en tiempo real mediante SignalR y la posibilidad de valorar un trayecto una vez finalizado.

## 2. Acceso y organización de la pantalla
La pantalla está implementada en `MiActividadComponent` y se accede mediante la ruta:

`/mi-actividad`

La navegación se organiza mediante dos pestañas:

- **Mis reservas:** permite consultar los trayectos en los que el usuario tiene una reserva.
- **Mis trayectos:** permite consultar los trayectos que ha publicado como conductor.

Cada pestaña muestra un contador con el número de elementos recuperados.

### Navegación entre pestañas
La pestaña activa se puede establecer mediante el parámetro de consulta `tab` de la URL:

- `/mi-actividad?tab=reservas`
- `/mi-actividad?tab=viajes`

De esta forma, otros apartados de la aplicación pueden dirigir al usuario directamente a la sección correspondiente.

La pantalla contempla estados de carga, error y ausencia de resultados para cada apartado.

## 3. Apartado Mis reservas
Este apartado recoge los trayectos en los que el usuario participa como pasajero.

La información se obtiene mediante `ReservasService`, que recupera las reservas asociadas al usuario actual.

### Información mostrada
Cada reserva se presenta en una tarjeta con la información disponible:

- Estado de la reserva.
- Origen y destino del trayecto.
- Fecha y hora de salida.
- Información sobre las plazas.
- Evento asociado, cuando corresponde.
- Datos del conductor.
- Información del vehículo.
- Acceso al detalle del trayecto.
- Información de contacto mediante WhatsApp.

Cuando la reserva corresponde a un trayecto relacionado con un evento, también se muestra el título del evento.

### Reservas activas e historial
La información se organiza en dos grupos:

- **Activas:** incluye las reservas con estado `Confirmada`, `EnEspera` o `Promocionado`, siempre que el trayecto no esté finalizado ni cancelado.
- **Historial:** recoge las reservas que ya no cumplen las condiciones para aparecer entre las activas.

Esta separación permite distinguir los trayectos pendientes de los que ya han terminado o han sido cancelados.

### Gestión de reservas
Desde cada tarjeta se pueden realizar las acciones disponibles según el estado de la reserva.

Entre ellas se encuentran:

- **Cancelar reserva:** permite solicitar la cancelación de una plaza confirmada.
- **Salir de la cola:** permite abandonar la lista de espera cuando el usuario se encuentra en ella.
- **Ver trayecto:** permite acceder a la información detallada del viaje.
- **Contactar:** facilita la comunicación con el conductor mediante WhatsApp.

Las operaciones de cancelación y salida de la cola utilizan un modal de confirmación para evitar acciones accidentales.

Durante las peticiones se controla el estado de carga y se informa al usuario del resultado de la operación.

## 4. Apartado Mis trayectos
Este apartado muestra los trayectos publicados por el usuario como conductor.

La información se obtiene mediante el método `getMisViajes()` de `TrayectosService`.

### Información mostrada
Cada tarjeta de trayecto presenta, según los datos disponibles:

- Estado del trayecto.
- Origen y destino.
- Fecha y hora de salida.
- Plazas disponibles.
- Modalidad del trayecto.
- Información del vehículo.
- Indicador S.O.S. cuando el trayecto está relacionado con un rescate.
- Acceso al detalle del trayecto.

Los trayectos también se organizan entre activos e históricos, teniendo en cuenta sus estados `Finalizado` y `Cancelado`.

### Acciones disponibles
Cuando el trayecto lo permite, el conductor dispone de las siguientes acciones:

- **Editar trayecto:** permite acceder a la edición de un viaje activo.
- **Ver pasajeros:** despliega la información de las personas que participan en el trayecto.
- **Cancelar trayecto:** permite solicitar su cancelación mediante un modal de confirmación.
- **Ver trayecto:** permite consultar su información detallada.

### Consulta de pasajeros
Al desplegar la información de pasajeros se realiza la consulta correspondiente al trayecto seleccionado.

El panel muestra:

- Plazas ocupadas y disponibles.
- Pasajeros confirmados.
- Información de contacto de los pasajeros.
- Personas que se encuentran en lista de espera, cuando existen.

La información de los pasajeros se mantiene en una caché asociada al trayecto para evitar repetir consultas innecesarias al abrir y cerrar el panel.

También se controlan los estados de carga y error durante la recuperación de los datos.

## 5. Actualización de información mediante SignalR
He integrado la actualización en tiempo real de la actividad mediante `ServiceSignalR`.

Este servicio permite recibir cambios relacionados con las reservas y los trayectos sin depender únicamente de una recarga manual de la pantalla.

### Eventos recibidos
`MiActividadComponent` utiliza los siguientes eventos:

| Evento | Funcionalidad |
|---|---|
| `onPlazasActualizadas` | Actualiza la información de plazas disponibles del trayecto. |
| `onNuevaReserva` | Permite reaccionar a la creación de una nueva reserva. |
| `onPromocionCola` | Informa de la promoción de un pasajero desde la lista de espera. |
| `onTrayectoCancelado` | Permite actualizar la información cuando se cancela un trayecto. |

El componente también gestiona sus suscripciones a los trayectos activos propios y a los trayectos en los que participa como pasajero.

Cuando se reciben notificaciones relacionadas con la actividad del usuario, se actualiza la información correspondiente para mantener la pantalla sincronizada.

### Conexión del servicio

`ServiceSignalR` se integra en la aplicación y gestiona la conexión con el Hub de notificaciones.

Entre sus características se encuentran:

- Autenticación mediante el token JWT de la sesión.
- Inicio de conexión cuando el usuario está autenticado.
- Desconexión al cerrar la sesión.
- Reconexión automática cuando se interrumpe la comunicación.
- Recuperación de las suscripciones a trayectos después de una reconexión.

Esta integración también se utiliza en otros apartados del frontend, por lo que la gestión de la conexión se mantiene centralizada.

## 6. Integración con el sistema de valoraciones
La pantalla Mi Actividad también permite valorar los trayectos una vez completados.

Esta funcionalidad está integrada en el apartado de reservas y utiliza `ValoracionesService`.

### Condiciones para valorar
El botón **Valorar trayecto** solamente aparece cuando se cumplen las siguientes condiciones:

- La reserva tiene estado `Confirmada`.
- El trayecto tiene estado `Finalizado`.
- El pasajero todavía no ha valorado ese trayecto.

Para comprobar si ya existe una valoración, se consultan las reseñas de los conductores implicados y se verifica si existe una correspondiente al usuario y al trayecto.

De esta forma, se evita ofrecer nuevamente la posibilidad de valorar un viaje que ya ha sido puntuado.

### Modal de valoración
Al seleccionar la acción se abre un modal interactivo que permite introducir la valoración.

Incluye:

- Selección de una puntuación de 1 a 5 estrellas.
- Etiquetas opcionales: `Puntual`, `Majo` y `Buen coche`.
- Comentario opcional de hasta 500 caracteres.

La puntuación es obligatoria y las etiquetas se pueden seleccionar o deseleccionar individualmente.

### Envío de la valoración
Al confirmar la operación, se utiliza `ValoracionesService` para enviar la información al backend.

Si la operación finaliza correctamente:

1. Se marca el trayecto como valorado.
2. Se muestra un mensaje de agradecimiento.
3. Se cierra el modal.
4. La interfaz deja de ofrecer la posibilidad de valorar nuevamente ese trayecto.

Si se produce un error, se muestra un mensaje informativo al usuario.

## 7. Contacto mediante WhatsApp
La pantalla facilita la comunicación entre los usuarios mediante enlaces de WhatsApp.

En las reservas se ofrece acceso al contacto del conductor y, en los trayectos publicados, se facilita el contacto con los pasajeros cuando se dispone de sus datos.

Esta funcionalidad permite coordinar los detalles del viaje sin tener que salir de la aplicación para buscar manualmente los datos de contacto.

## 8. Servicios y comunicación con la API
La información de la pantalla se obtiene mediante los servicios del frontend, que centralizan las peticiones HTTP al backend.

### TrayectosService
Se utiliza para consultar los viajes publicados por el usuario y gestionar las operaciones relacionadas con sus trayectos.

Entre los métodos utilizados en este módulo se encuentran:

| Método | Operación |
|---|---|
| `getMisViajes()` | Recupera los trayectos publicados por el usuario. |
| `getPasajerosTrayecto()` | Recupera la información de los pasajeros de un trayecto. |
| `eliminarTrayecto()` | Solicita la cancelación de un trayecto. |

También se utiliza la funcionalidad de consulta de detalle y edición cuando el conductor accede a esas acciones.

### ReservasService
Se utiliza para consultar y gestionar las reservas del usuario.

| Método | Operación |
|---|---|
| `getMisReservas()` | Recupera las reservas del usuario. |
| `cancelarReserva()` | Solicita la cancelación de una reserva. |
| `salirDeCola()` | Solicita la salida de una lista de espera. |

### ValoracionesService

Se utiliza para consultar valoraciones anteriores y enviar nuevas reseñas.

| Método | Operación |
|---|---|
| `crearValoracion()` | Envía una nueva valoración al backend. |
| Consulta de reseñas | Permite comprobar las valoraciones existentes para evitar duplicidades. |

### ServiceSignalR
Se encarga de la comunicación en tiempo real y de la recepción de los cambios relacionados con reservas y trayectos.

## 9. Estados y tratamiento de errores
La pantalla contempla diferentes situaciones para informar al usuario del estado de sus operaciones.

Entre ellas:

- **Carga:** se muestra mientras se recupera la información del backend.
- **Error:** informa de los problemas al consultar reservas, trayectos o pasajeros.
- **Listado vacío:** indica cuándo no existen reservas o trayectos que mostrar.
- **Confirmación:** informa del resultado de las operaciones realizadas.
- **Acción en curso:** evita repetir solicitudes mientras se está procesando una operación.

Los estados de reservas y trayectos se muestran de forma diferenciada para facilitar su identificación.

## 10. Diseño y adaptación a dispositivos
La interfaz mantiene la línea visual del resto de la aplicación T-Llevo.

Se utilizan tarjetas para presentar las reservas y los trayectos, diferenciando visualmente los estados y las acciones disponibles.

### Paleta de colores
La interfaz utiliza los siguientes colores:

| Color | Código | Uso |
|---|---|---|
| Fondo oscuro | `#0E1728` | Fondos de paneles y zonas interiores. |
| Superficie principal | `#252D45` | Tarjetas y modales. |
| Superficie secundaria | `#34445F` | Elementos y controles secundarios. |
| Fondo de controles | `#1B263B` | Botones secundarios y controles. |
| Acento principal | `#AECFD0` | Detalles destacados y foco. |
| Acento secundario | `#A3C1E2` | Información secundaria. |
| Botones principales | `#49658F` | Acciones principales. |
| Hover | `#5D7CA8` | Estados de interacción. |
| Texto principal | `#E5EEF5` | Información principal. |
| Estado correcto | `#294A48` | Estados satisfactorios. |
| Estado de error | `#594044` | Errores y cancelaciones. |
| Estado de espera | `#594D35` | Estados pendientes y elementos de valoración. |
| Estrellas | `#F2C45D` | Puntuaciones y valoraciones. |

### Diseño responsive
La distribución se adapta a diferentes tamaños de pantalla.

En dispositivos pequeños:

- Las tarjetas se organizan en una sola columna.
- Se ajustan los espacios y tamaños de los elementos.
- Los controles se adaptan al ancho disponible.
- Se mantiene la legibilidad de la información y el acceso a las acciones.

También se contemplan estados de foco visibles y la preferencia del usuario por reducir las animaciones.

## 11. Alcance del apartado Mis Eventos
El requisito original de FE-M05 contemplaba tres apartados:

- Mis Reservas.
- Mis Eventos.
- Mis Viajes Publicados.

En la implementación actual, la pantalla dispone de dos pestañas: **Mis reservas** y **Mis trayectos**.

Los eventos relacionados con una reserva pueden aparecer identificados mediante `reserva.eventoTitulo`, pero no existe una pestaña independiente que reúna todos los eventos a los que se ha inscrito el usuario.

En la revisión de la integración con `EventosService` y del backend se comprobó que existen operaciones para consultar eventos, obtener su detalle, registrar asistencia y cancelar la inscripción, pero no una operación específica para recuperar el listado de eventos del usuario.

Por tanto, el apartado independiente **Mis Eventos** no forma parte de la implementación actual y queda identificado como una diferencia respecto al requisito original.

## 12. Estructura de archivos
Los principales archivos relacionados con esta funcionalidad se encuentran organizados de la siguiente manera:

```text
frontend/src/app/
├── components/
│   └── mi-actividad-component/
│       ├── mi-actividad-component.ts
│       ├── mi-actividad-component.html
│       └── mi-actividad-component.css
│
└── services/
    ├── service.signalr.ts
    ├── valoraciones.ts
    └── ...
```

La pantalla utiliza también los modelos y servicios generales de reservas, trayectos y valoraciones de la aplicación.

## 13. Pruebas y comprobaciones
Durante la revisión de esta funcionalidad se comprobaron los siguientes aspectos:

- Recuperación de las reservas del usuario.
- Recuperación de los trayectos publicados.
- Separación entre elementos activos e históricos.
- Presentación de los estados de las reservas.
- Presentación de los estados de los trayectos.
- Consulta y despliegue de pasajeros.
- Visualización de plazas ocupadas y disponibles.
- Acciones de cancelación de reservas y trayectos.
- Salida de la lista de espera.
- Acceso a los enlaces de contacto.
- Recepción de cambios mediante SignalR.
- Integración del modal de valoración.
- Selección de estrellas y etiquetas.
- Envío de valoraciones.
- Comprobación de que un trayecto ya valorado no vuelve a ofrecer esa acción.
- Adaptación de la interfaz a diferentes tamaños de pantalla.

También se realizó una compilación del frontend mediante `npx ng build`, completada correctamente.

## 14. Consideraciones técnicas
- El componente utiliza el sistema de módulos de Angular (`standalone: false`).
- La comunicación HTTP se realiza mediante los servicios del frontend y `HttpClient`.
- Los servicios devuelven `Observable` para gestionar las respuestas asíncronas.
- `MiActividadComponent` utiliza `ChangeDetectorRef` para actualizar la interfaz después de determinadas operaciones.
- La pestaña activa se puede establecer mediante parámetros de consulta de Angular Router.
- Las reservas y los trayectos se gestionan de forma independiente.
- La información de pasajeros se mantiene en caché por trayecto para evitar consultas repetidas.
- SignalR permite recibir cambios relacionados con las reservas y los trayectos.
- La valoración está condicionada por el estado de la reserva, el estado del trayecto y la existencia de una valoración anterior.
- Las validaciones de elegibilidad y duplicidad de las valoraciones también se realizan en el backend.

---

**Módulo:** Mi Actividad y Mis Viajes  
**Tarea frontend:** FE-M05  
**Tecnología:** Angular, TypeScript, RxJS, HttpClient y SignalR  
**Componente principal:** `MiActividadComponent`