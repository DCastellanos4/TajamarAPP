# Catálogo, detalle y asistencia a eventos

## 1. Objetivo del módulo
Este módulo del frontend permite consultar los eventos de Tajamar, acceder a su información detallada, gestionar la asistencia y consultar los trayectos compartidos asociados a cada evento.

Se han desarrollado dos vistas principales:
- **Catálogo de eventos:** muestra los eventos disponibles mediante tarjetas.
- **Detalle del evento:** permite consultar la información ampliada, apuntarse o cancelar la asistencia y consultar los coches que se desplazan al evento.

Además, se ha integrado un formulario para publicar trayectos puntuales asociados a un evento.

La información se obtiene directamente del backend mediante peticiones HTTP a la API.

## 2. Tecnologías utilizadas
- **Angular:** desarrollo de los componentes y las vistas.
- **TypeScript:** lógica de los componentes y definición de los modelos.
- **HTML:** estructura de las vistas.
- **CSS:** presentación visual de las páginas.
- **HttpClient:** comunicación con la API del backend.
- **RxJS:** gestión de las respuestas de las peticiones HTTP.
- **Angular Router:** navegación entre el catálogo, el detalle y el formulario de trayectos.
- **FormsModule:** vinculación de los campos de búsqueda y fecha mediante `ngModel`.
- **HttpParams:** construcción de los parámetros de consulta para filtrar trayectos.

## 3. Estructura de archivos
Los archivos desarrollados para este módulo se encuentran organizados de la siguiente manera:

```text
frontend/
└── src/
    └── app/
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
        ├── services/
        │   ├── eventos.ts
        │   └── trayectos.ts
        │
        ├── app-routing-module.ts
        └── app-module.ts
```

## 4. Catálogo de eventos
El catálogo está implementado en `eventos-component`.

### Lógica del componente
El archivo `eventos-component.ts` contiene la lógica encargada de obtener y mostrar los eventos.

Al inicializarse el componente (`ngOnInit`), se llama al método `getEventos()` del servicio `EventosService`.

Se utilizan las siguientes propiedades:
- `eventos`: almacena la lista de eventos recibida del backend.
- `cargando`: indica si la información todavía se está cargando.
- `error`: almacena el mensaje de error si falla la petición.
- `busqueda`: contiene el texto introducido en el buscador.
- `fechaSeleccionada`: contiene la fecha elegida para filtrar los eventos.

Cuando la petición se completa correctamente, los datos recibidos se guardan en `eventos` y finaliza el estado de carga.

Si se produce un error, se muestra un mensaje indicando que no se han podido cargar los eventos.

También se utiliza `ChangeDetectorRef` y `markForCheck()` para solicitar la actualización de la vista después de recibir la respuesta.

### Presentación de los eventos
Cada evento se representa mediante una tarjeta que muestra:
- Imagen del evento, si está disponible.
- Fecha y hora.
- Nombre del evento.
- Lugar de celebración.
- Número total de asistentes.
- Indicador de próximo evento cuando está activo.

Si el evento no tiene imagen, se muestra un elemento visual alternativo.

Las tarjetas se generan dinámicamente mediante `*ngFor`, recorriendo la lista de eventos filtrados.

### Estados de la vista
El catálogo contempla diferentes situaciones:
- **Cargando:** muestra el mensaje «Cargando eventos...».
- **Error:** informa de que no se han podido cargar los eventos.
- **Sin eventos:** indica que todavía no hay eventos disponibles.
- **Sin resultados:** informa de que ningún evento coincide con los filtros seleccionados.
- **Con resultados:** muestra las tarjetas correspondientes.

## 5. Búsqueda y filtros
La búsqueda y el filtro por fecha se encuentran en la vista del catálogo.

Se han implementado dos campos:
- Un campo de texto para buscar por el nombre del evento.
- Un selector de fecha para filtrar por el día de celebración.

Ambos campos utilizan `[(ngModel)]` para mantener sus valores sincronizados con las propiedades del componente.

La lógica se encuentra en el getter `eventosFiltrados`, que recorre los eventos y comprueba dos condiciones:
1. **Coincidencia por nombre:** convierte el nombre del evento y el texto de búsqueda a minúsculas y comprueba si el nombre contiene el texto introducido.
2. **Coincidencia por fecha:** compara la fecha del evento con la fecha seleccionada.

Cuando se utilizan ambos filtros, el evento debe cumplir las dos condiciones para aparecer en los resultados.

También se ha añadido el botón «Limpiar filtros», que restablece los dos campos y permite volver a consultar el catálogo completo.

## 6. Vista detallada de un evento
La vista detallada está implementada en `evento-detalle-component`.

Cada evento dispone de una ruta propia, utilizando su identificador.

Por ejemplo:
`/eventos/7`

### Obtención del identificador
En `evento-detalle-component.ts` se utiliza `ActivatedRoute` para recuperar el parámetro `id` de la URL.

El identificador se convierte a número y se comprueba que sea válido antes de realizar la petición.

Si el identificador no es válido, se muestra un mensaje de error y no se consulta la API.

### Obtención de los datos
Cuando el identificador es válido, se llama al método `getEventoPorId(id)` del servicio `EventosService`.

La respuesta se almacena en la propiedad `evento`, que contiene la información detallada.

También se contemplan los estados de carga y error.

### Información mostrada
La vista presenta:
- Imagen, si está disponible.
- Nombre del evento.
- Fecha y hora.
- Lugar de celebración.
- Nombre del organizador, cuando existe.
- Número total de asistentes.
- Descripción del evento.
- Indicador de evento activo, cuando corresponde.

Si no hay imagen, se muestra un elemento visual alternativo.

Si no existe descripción, se presenta un mensaje indicando que todavía no hay información disponible.

También se incluye un enlace para volver al catálogo de eventos.

## 7. Integración de la asistencia a eventos
La gestión de asistencia se encuentra integrada en la vista detallada del evento.

### Inscripción
El usuario puede apuntarse a un evento mediante el botón «Apuntarme al evento».

Al pulsarlo, el componente llama al método `asistirEvento(id)` del servicio `EventosService`, que realiza una petición POST al backend.

Cuando la operación se completa correctamente:
- El estado de inscripción cambia a `true`.
- El contador de asistentes se incrementa.
- Se actualiza el mensaje y el estado visual del botón.

### Cancelación de asistencia
Cuando el usuario ya está inscrito, se muestra la opción «Cancelar asistencia».

Al pulsarla, se llama al método `cancelarAsistencia(id)`, que realiza una petición DELETE al backend.

Cuando la operación se completa correctamente:
- El estado de inscripción cambia a `false`.
- El contador de asistentes disminuye.
- El botón vuelve a permitir apuntarse al evento.

El contador no puede reducirse por debajo de cero.

### Autenticación y persistencia
Las operaciones de inscripción y cancelación requieren autenticación.

El interceptor `authInterceptor` adjunta el token JWT almacenado en `sessionStorage` a las peticiones HTTP mediante la cabecera `Authorization: Bearer`.

El detalle del evento devuelve el estado `inscrito`, que permite conocer si el usuario actual ya está apuntado.

De esta forma, al recargar la página se recupera el estado real de inscripción desde el backend, en lugar de depender únicamente del estado temporal del componente.

También se contemplan los errores de las peticiones, incluidos los conflictos cuando el usuario ya está inscrito o no puede realizar la operación.

## 8. Sección de coches disponibles para un evento
En la vista detallada se ha incorporado un bloque denominado «Coches que van a este evento».

Su objetivo es mostrar los trayectos puntuales asociados al evento que todavía disponen de plazas.

### Obtención de trayectos
La comunicación se realiza mediante el servicio `TrayectosService`, que consulta el endpoint:
`GET /api/trayectos`

Se utilizan los siguientes parámetros:
- `eventoId`: identificador del evento seleccionado.
- `soloConPlazas`: se establece en `true` para mostrar únicamente trayectos con plazas disponibles.
- `pagina`: número de página solicitado.
- `tamanoPagina`: cantidad máxima de resultados solicitados.

La respuesta contiene un objeto paginado con la colección `elementos`.

### Información de cada trayecto
Las tarjetas de coches disponibles muestran información como:
- Nombre del conductor.
- Imagen del conductor, cuando está disponible.
- Vehículo.
- Origen.
- Destino.
- Fecha y hora de salida.
- Plazas disponibles y plazas totales.

Si no hay trayectos disponibles para el evento, se muestra el estado correspondiente.

## 9. Publicación de un trayecto asociado a un evento
Desde el detalle del evento se incluye la opción «¿Vas en coche a este evento? Publica tu viaje».

Esta opción permite acceder al formulario de creación de trayectos con el identificador del evento incorporado en la URL mediante el parámetro de consulta `eventoId`.

El componente `CrearTrayectosComponent` recupera ese parámetro y lo utiliza al construir la petición de creación.

### Datos del formulario
El formulario permite introducir:
- Origen.
- Destino.
- Fecha y hora de salida.
- Número de plazas disponibles.
- Modalidad del trayecto.

Para esta integración se utiliza un trayecto puntual asociado al evento.

El destino se inicializa con Tajamar y el formulario contempla valores iniciales para facilitar la publicación.

### Validaciones
Antes de enviar la petición se comprueba que:
- El origen esté informado.
- La fecha y hora estén indicadas.
- La salida sea posterior al momento actual.
- El número de plazas esté dentro del rango permitido.

### Envío al backend
Al publicar el viaje, se llama al método `crearTrayecto(datos)` del servicio `TrayectosService`.

La petición se realiza mediante:
`POST /api/trayectos`

El cuerpo incluye los datos del trayecto y el `eventoId` correspondiente.

La publicación requiere autenticación y un perfil de conductor activo en el backend. El servidor también comprueba que el número de plazas ofrecidas no supere la capacidad registrada para el vehículo del conductor.

Cuando la operación se completa correctamente, se muestra la confirmación correspondiente y se vuelve a la vista adecuada.

Si se produce un error, se muestra un mensaje para informar al usuario.

## 10. Servicios de conexión con la API

### EventosService
La comunicación con los endpoints de eventos está centralizada en:
`frontend/src/app/services/eventos.ts`

El servicio utiliza `HttpClient` y construye la dirección base a partir de `environment.apiPropia` y la ruta `api/eventos`.

| Método | Petición | Función |
|---|---|---|
| `getEventos()` | GET `/api/eventos` | Obtener la lista de eventos. |
| `getEventoPorId(id)` | GET `/api/eventos/{id}` | Obtener el detalle de un evento. |
| `asistirEvento(id)` | POST `/api/eventos/{id}/asistir` | Registrar la asistencia del usuario. |
| `cancelarAsistencia(id)` | DELETE `/api/eventos/{id}/asistir` | Cancelar la asistencia del usuario. |

Los métodos devuelven observables tipados:
- `Observable<Evento[]>` para el catálogo.
- `Observable<EventoDetalle>` para el detalle.
- `Observable<void>` para las operaciones de asistencia.

### TrayectosService
La comunicación con los endpoints de trayectos está centralizada en:
`frontend/src/app/services/trayectos.ts`

La dirección base se construye a partir de `environment.apiPropia` y la ruta `api/trayectos`.

| Método | Petición | Función |
|---|---|---|
| `getTrayectosDeEvento(eventoId)` | GET `/api/trayectos` | Consultar los trayectos con plazas disponibles asociados a un evento. |
| `crearTrayecto(datos)` | POST `/api/trayectos` | Publicar un trayecto asociado a un evento o independiente. |

El método `getTrayectosDeEvento(eventoId)` construye los parámetros de consulta mediante `HttpParams`.

El método `crearTrayecto(datos)` envía al backend los datos del trayecto mediante una petición POST.

## 11. Modelos de datos
Para trabajar con la información recibida del backend se han creado tres interfaces TypeScript.

### Evento (`models/evento.ts`)
Representa los datos necesarios para mostrar cada tarjeta del catálogo.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | `number` | Identificador del evento. |
| `nombre` | `string` | Nombre del evento. |
| `inicio` | `string` | Fecha y hora de inicio. |
| `lugar` | `string` | Lugar de celebración. |
| `imagen` | `string \| null` | Dirección de la imagen, si existe. |
| `activo` | `boolean` | Indica si el evento está activo. |
| `totalAsistentes` | `number` | Número total de asistentes. |

### EventoDetalle (`models/evento-detalle.ts`)
Amplía la información necesaria para representar la vista detallada.

Incluye las propiedades del modelo `Evento` y añade:

| Propiedad | Tipo | Descripción |
|---|---|---|
| `descripcion` | `string \| null` | Descripción ampliada del evento. |
| `organizador` | Objeto o `null` | Identificador y nombre del organizador. |
| `inscrito` | `boolean` | Indica si el usuario actual está inscrito. |

El objeto `organizador` contiene:
- `id`: identificador del organizador.
- `nombre`: nombre del organizador.

### TrayectoResumen (`models/trayecto.ts`)
Representa la información de un trayecto que se muestra en las tarjetas de coches disponibles.

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | `number` | Identificador del trayecto. |
| `conductorNombre` | `string` | Nombre del conductor. |
| `conductorImagen` | `string \| null` | Imagen del conductor, si existe. |
| `coche` | `string \| null` | Información del vehículo. |
| `origen` | `string` | Lugar de salida. |
| `destino` | `string` | Lugar de llegada. |
| `fechaHoraSalida` | `string` | Fecha y hora de salida. |
| `plazasDisponibles` | `number` | Plazas que todavía se pueden reservar. |
| `plazasTotales` | `number` | Número total de plazas ofrecidas. |
| `tipoTrayecto` | `string` | Tipo de trayecto. |
| `modalidad` | `string` | Modalidad del viaje. |
| `turno` | `string \| null` | Turno, cuando corresponde. |
| `diasSemana` | `string \| null` | Días de la semana, cuando corresponde. |
| `estado` | `string` | Estado del trayecto. |
| `eventoId` | `number \| null` | Evento asociado, si existe. |
| `conductorPuntuacionMedia` | `number \| null` | Valoración media del conductor. |
| `conductorTotalResenas` | `number` | Número de reseñas del conductor. |

También se utiliza la interfaz genérica `ResultadoPaginado<T>`, que representa la respuesta paginada del backend mediante propiedades como `elementos`, `totalRegistros`, `paginaActual` y `totalPaginas`.

## 12. Rutas y navegación
Las rutas se encuentran registradas en `app-routing-module.ts`.

Para este módulo se utilizan las siguientes rutas:

| Ruta | Componente | Función |
|---|---|---|
| `/eventos` | `EventosComponent` | Mostrar el catálogo. |
| `/eventos/:id` | `EventoDetalleComponent` | Mostrar el detalle del evento seleccionado. |
| Ruta de creación de trayectos con `eventoId` | `CrearTrayectosComponent` | Abrir el formulario con el evento asociado. |

Al seleccionar una tarjeta del catálogo, se navega a la ruta correspondiente utilizando `routerLink` y el identificador del evento.

Desde el detalle se puede regresar al catálogo o acceder al formulario de creación de trayectos.

Las rutas de catálogo y detalle están registradas sin `AuthGuard` en la configuración actual. Las operaciones de asistencia y publicación de trayectos sí requieren autenticación en el backend.

Además, los componentes correspondientes están declarados en `app-module.ts`.

En este módulo también se utiliza `FormsModule` para los filtros y `provideHttpClient()` para habilitar las peticiones HTTP. El interceptor de autenticación se encarga de adjuntar el token JWT cuando está disponible.

## 13. Pruebas realizadas
Durante el desarrollo se han realizado comprobaciones funcionales de las distintas partes del módulo.

### Catálogo y detalle
- Consulta de eventos desde el backend.
- Visualización de las tarjetas del catálogo.
- Búsqueda por nombre.
- Filtrado por fecha.
- Limpieza de filtros.
- Navegación al detalle de un evento.
- Presentación de la información ampliada.

### Asistencia a eventos
- Inscripción a un evento.
- Actualización del botón después de apuntarse.
- Incremento del contador de asistentes.
- Persistencia de la inscripción después de recargar la página.
- Cancelación de la asistencia.
- Actualización del estado y del contador.

### Coches disponibles y publicación de trayectos
- Consulta de trayectos asociados a un evento.
- Filtrado para mostrar únicamente trayectos con plazas disponibles.
- Navegación al formulario de creación con el `eventoId`.
- Validación de los datos del formulario.
- Comprobación del requisito de perfil de conductor.
- Publicación correcta de un trayecto puntual asociado a un evento.
- Visualización del trayecto publicado en el bloque de coches disponibles, también después de recargar la página.

Las pruebas de publicación se realizaron con un perfil de conductor de prueba y un trayecto asociado a un evento. Una vez comprobado el funcionamiento, el trayecto de prueba se canceló y el perfil se restauró a su estado original de pasajera.

Por último, se ejecutó `npx ng build`, que completó correctamente la compilación de Angular. Se mostró únicamente un aviso por superar ligeramente el presupuesto de estilos CSS del componente de detalle del evento.

## 14. Estado actual del módulo
El módulo cuenta con las siguientes funcionalidades implementadas:

- Catálogo de eventos con tarjetas.
- Presentación de imágenes y alternativa visual cuando no existe imagen.
- Búsqueda por nombre.
- Filtro por fecha.
- Limpieza de los filtros.
- Navegación al detalle de cada evento.
- Consulta de información detallada.
- Presentación del organizador, la descripción y el número de asistentes.
- Gestión de estados de carga y error.
- Inscripción y cancelación de asistencia.
- Persistencia del estado de inscripción.
- Actualización del contador de asistentes.
- Bloque de coches disponibles asociados a cada evento.
- Consulta de trayectos con plazas disponibles.
- Navegación al formulario de publicación con el evento asociado.
- Validación y publicación de trayectos puntuales vinculados a eventos.

Los estilos actuales se encuentran en los archivos CSS de cada componente. Su apariencia podrá ajustarse durante la unificación visual del frontend con el resto del equipo.

Con estas funcionalidades quedan desarrolladas las tareas de catálogo y detalle de eventos  e integración de asistencia y coches disponibles.