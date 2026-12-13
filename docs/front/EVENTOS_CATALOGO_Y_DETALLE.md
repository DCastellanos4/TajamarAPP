# Catálogo y detalle de eventos

## 1. Objetivo del módulo
Este módulo del frontend permite consultar los eventos de Tajamar desde una interfaz sencilla e intuitiva.

Se han desarrollado dos vistas principales:
- **Catálogo de eventos:** muestra los eventos disponibles mediante tarjetas.
- **Detalle del evento:** permite consultar la información ampliada de un evento seleccionado.

La información se obtiene directamente del backend mediante peticiones HTTP a la API.

## 2. Tecnologías utilizadas
- **Angular:** desarrollo de los componentes y las vistas.
- **TypeScript:** lógica de los componentes y definición de los modelos.
- **HTML:** estructura de las vistas.
- **CSS:** presentación visual de las páginas.
- **HttpClient:** comunicación con la API del backend.
- **RxJS:** gestión de las respuestas de las peticiones HTTP.
- **Angular Router:** navegación entre el catálogo y el detalle.
- **FormsModule:** vinculación de los campos de búsqueda y fecha mediante `ngModel`.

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
        │   └── evento-detalle-component/
        │       ├── evento-detalle-component.ts
        │       ├── evento-detalle-component.html
        │       └── evento-detalle-component.css
        │
        ├── models/
        │   ├── evento.ts
        │   └── evento-detalle.ts
        │
        ├── services/
        │   └── eventos.ts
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
El archivo `eventos-component.html` contiene la estructura visual del catálogo.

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
/eventos/3

### Obtención del identificador
En `evento-detalle-component.ts` se utiliza `ActivatedRoute` para recuperar el parámetro `id` de la URL.

El identificador se convierte a número y se comprueba que sea válido antes de realizar la petición.

Si el identificador no es válido, se muestra un mensaje de error y no se consulta la API.

### Obtención de los datos
Cuando el identificador es válido, se llama al método `getEventoPorId(id)` del servicio `EventosService`.

La respuesta se almacena en la propiedad `evento`, que contiene la información detallada.

También se contemplan los estados de carga y error.

### Información mostrada
El archivo `evento-detalle-component.html` presenta la información del evento:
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

## 7. Servicio de conexión con la API
La comunicación con el backend está centralizada en:
`frontend/src/app/services/eventos.ts`

El servicio `EventosService` utiliza `HttpClient` para realizar las peticiones HTTP.

La dirección base se construye a partir de `environment.apiPropia` y la ruta `api/eventos`.

Se han implementado dos métodos:
| Método               | Petición                | Función                                               |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `getEventos()`       | GET `/api/eventos`      | Obtener la lista de eventos.                          |
| `getEventoPorId(id)` | GET `/api/eventos/{id}` | Obtener el detalle de un evento por su identificador. |

Ambos métodos devuelven observables tipados:
- `Observable<Evento[]>` para el catálogo.
- `Observable<EventoDetalle>` para el detalle.

De esta forma, los componentes no necesitan construir directamente las peticiones HTTP: delegan esa responsabilidad en el servicio.

## 8. Modelos de datos
Para trabajar con la información recibida del backend se han creado dos interfaces TypeScript.

### Evento (`models/evento.ts`)
Representa los datos necesarios para mostrar cada tarjeta del catálogo.

| Propiedad         | Tipo             | Descripción                        |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `id`              | `number`         | Identificador del evento.          |
| `nombre`          | `string`         | Nombre del evento.                 |
| `inicio`          | `string`         | Fecha y hora de inicio.            |
| `lugar`           | `string`         | Lugar de celebración.              |
| `imagen`          | `string \| null` | Dirección de la imagen, si existe. |
| `activo`          | `boolean`        | Indica si el evento está activo.   |
| `totalAsistentes` | `number`         | Número total de asistentes.        |

### EventoDetalle (`models/evento-detalle.ts`)
Amplía la información necesaria para representar la vista detallada.

Incluye las propiedades del modelo `Evento` y añade:
| Propiedad     | Tipo             | Descripción                             |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `descripcion` | `string \| null` | Descripción ampliada del evento.        |
| `organizador` | Objeto o `null`  | Identificador y nombre del organizador. |

El organizador contiene:
- `id`: identificador del organizador.
- `nombre`: nombre del organizador.

Ambos modelos permiten tipar las respuestas recibidas del backend y facilitan el trabajo con los datos en los componentes.

## 9. Rutas y navegación
Las rutas se encuentran registradas en `app-routing-module.ts`.

Para este módulo se han añadido dos rutas:
| Ruta           | Componente               | Función                                     |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/eventos`     | `EventosComponent`       | Mostrar el catálogo.                        |
| `/eventos/:id` | `EventoDetalleComponent` | Mostrar el detalle del evento seleccionado. |

Al seleccionar una tarjeta del catálogo, se navega a la ruta correspondiente utilizando `routerLink` y el identificador del evento.

La vista detallada permite regresar al catálogo mediante el enlace «Volver a eventos».

Las dos rutas están registradas sin `AuthGuard`, por lo que no requieren autenticación en la configuración actual.

Además, los componentes `EventosComponent` y `EventoDetalleComponent` están declarados en `app-module.ts`.

En este módulo también se utiliza `FormsModule` para los filtros y `provideHttpClient()` para habilitar las peticiones HTTP.

## 10. Estado actual del módulo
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
- Mensajes para listas vacías y búsquedas sin resultados.

Los estilos actuales se encuentran en los archivos CSS de cada componente. Su apariencia es provisional y podrá modificarse durante la unificación visual del frontend con el resto del equipo.

La integración de la asistencia a eventos y la sección de coches disponibles no forman parte de este módulo; se desarrollarán por separado.