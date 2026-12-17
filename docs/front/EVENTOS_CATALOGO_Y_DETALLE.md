# FE-M03 y FE-M04: Catálogo, Detalle de Eventos e Integración de Asistencia
## 1. Identificación de las tareas

Este documento recoge la implementación frontend de las siguientes tareas del proyecto **T-Llevo**:

| Tarea | Nombre | Estado |
|---|---|---|
| FE-M03 | Catálogo y Vista Detallada de Eventos | Completada |
| FE-M04 | Integración de Asistencia a Eventos y bloque «Coches Disponibles» | Completada |

El desarrollo comprende la consulta y presentación de eventos, los filtros del catálogo, la visualización de información detallada, la gestión de asistencia y la integración de trayectos asociados a cada evento.

La documentación describe el funcionamiento comprobado en la rama `frontend`, incluyendo las modificaciones incorporadas posteriormente por otros integrantes del equipo.

## 2. FE-M03: Catálogo de eventos
### 2.1. Acceso y estructura

El catálogo se encuentra en la ruta:

`/eventos`

La pantalla permite consultar los eventos disponibles en la comunidad Tajamar desde T-Llevo.

Su interfaz incluye:

- Cabecera identificativa de la comunidad.
- Título «Próximos eventos».
- Acceso a la publicación de eventos para los usuarios autorizados.
- Buscador.
- Filtro por fecha.
- Listado de tarjetas de eventos.
- Estados de carga, error y ausencia de resultados.

### 2.2. Tarjetas de eventos
Cada tarjeta presenta la información principal del evento:

- Imagen representativa.
- Fecha y hora de inicio.
- Nombre del evento.
- Lugar de celebración.
- Número total de asistentes.
- Estado del evento.
- Acceso a los detalles.

Las tarjetas permiten acceder a la vista detallada mediante la ruta:

`/eventos/:id`

Cuando la imagen no está disponible o se produce un error al cargarla, se utiliza una alternativa visual.

El estado se representa mediante las etiquetas «Próximo evento» o «Finalizado», según el valor de `activo`.

### 2.3. Búsqueda y filtros
El catálogo incorpora dos mecanismos de filtrado:

**Búsqueda por texto**

Permite buscar coincidencias en el nombre y el lugar del evento.

La búsqueda:
- Ignora diferencias entre mayúsculas y minúsculas.
- Elimina espacios sobrantes al principio y al final.
- Permite combinarse con el filtro de fecha.

**Filtro por fecha**

Permite seleccionar una fecha concreta y mostrar los eventos cuya fecha de inicio coincide con ella.

La comparación se realiza utilizando la fecha local y el formato `YYYY-MM-DD`.

**Limpieza de filtros**

El botón «Limpiar filtros» restablece los criterios de búsqueda y permite volver a consultar el catálogo completo.

Cuando no existen eventos o no hay coincidencias con los filtros seleccionados, se muestra un estado informativo con la posibilidad de retirar los filtros.

### 2.4. Publicación de eventos e integración de permisos
El catálogo contempla un botón de creación de eventos para usuarios autorizados.

La comprobación de permisos se realiza mediante:

`auth.puedeCrearEventos()`

El acceso desde el catálogo utiliza la ruta:

`/publicar?tipo=evento`

Esta navegación permite enlazar con el flujo general de publicación del proyecto. La implementación de dicho flujo general no forma parte del alcance de FE-M03.

### 2.5. Gestión de carga y errores
El componente contempla:

- Indicador de carga mientras se consultan los eventos.
- Mensaje de error cuando no se pueden recuperar los datos.
- Opción para volver a intentar la carga.
- Comprobación de que la respuesta recibida contiene una colección válida.
- Actualización de la vista mediante `ChangeDetectorRef`.

## 3. FE-M03: Vista detallada del evento
### 3.1. Acceso
La vista detallada utiliza la ruta:

`/eventos/:id`

El identificador se obtiene de los parámetros de navegación y se valida antes de realizar la consulta.

### 3.2. Información presentada
La ficha del evento muestra:

- Imagen principal.
- Nombre.
- Estado.
- Fecha y hora.
- Lugar.
- Organizador.
- Descripción.
- Número total de asistentes.

Cuando no existe una imagen, una descripción o un organizador disponible, se presentan alternativas informativas para mantener una visualización coherente.

La vista dispone también de un enlace para regresar al catálogo.

### 3.3. Estados de la pantalla
Se contemplan los siguientes estados:

- Cargando información.
- Evento cargado correctamente.
- Error al recuperar el evento.
- Reintento de carga.

La carga de los datos del evento y la consulta de los trayectos asociados se gestionan mediante estados independientes.

## 4. FE-M04: Integración de asistencia a eventos
### 4.1. Inscripción y cancelación
La vista detallada permite gestionar la asistencia al evento.

Según la situación del usuario, se muestran las acciones correspondientes:

- «Apuntarme al evento».
- «Cancelar asistencia».
- Acceso al inicio de sesión cuando el usuario no está autenticado.

La posibilidad de inscribirse depende de que el evento esté activo y su fecha de inicio sea futura.

Durante el envío de una operación:
- Se bloquea temporalmente el botón.
- Se muestra el estado «Procesando...».
- Se evita repetir la solicitud mientras está en curso.

### 4.2. Confirmación de las operaciones
La inscripción y la cancelación se realizan mediante las operaciones correspondientes de `EventosService`.

Después de una respuesta satisfactoria del backend, el componente actualiza su estado local:

- La inscripción establece `inscrito` a `true` e incrementa el contador local de asistentes.
- La cancelación establece `inscrito` a `false` y reduce el contador, sin permitir valores negativos.

El contador se actualiza en la interfaz después de la confirmación de la operación. La persistencia de la asistencia corresponde al backend.

### 4.3. Gestión de errores
Se contemplan mensajes específicos para informar al usuario:

- Confirmación de inscripción.
- Confirmación de cancelación.
- Conflicto cuando la operación no puede completarse, por ejemplo, por una inscripción duplicada.
- Errores durante la comunicación con el servidor.

Cuando se recibe un HTTP 409 durante la inscripción, se muestra un aviso y se vuelve a cargar la información del evento para sincronizar su estado con el backend.

## 5. FE-M04: Bloque «Coches que van a este evento»
### 5.1. Objetivo
La ficha del evento incorpora una sección denominada:

**«Coches que van a este evento»**

Su finalidad es facilitar que los asistentes encuentren trayectos relacionados con el evento y puedan consultar las plazas disponibles.

### 5.2. Información de las tarjetas
Cada trayecto puede mostrar:

- Fotografía o avatar del conductor.
- Nombre del conductor.
- Vehículo.
- Valoración media, cuando está disponible.
- Número total de opiniones.
- Origen y destino.
- Fecha y hora de salida.
- Plazas disponibles y capacidad total.

Las tarjetas incorporan un enlace «Ver trayecto» que conduce a:

`/trayectos/:id`

### 5.3. Consulta y estados
Los trayectos asociados se consultan mediante `TrayectosService`.

La carga dispone de estados independientes del detalle del evento:

- Cargando trayectos.
- Error al consultar los trayectos.
- Listado de trayectos disponibles.
- Mensaje cuando no hay coches asociados.

Cuando se produce un error, se ofrece la posibilidad de repetir la consulta.

### 5.4. Publicación de un trayecto asociado
La sección permite acceder al formulario de creación de trayectos con el evento previamente identificado.

La navegación utiliza:

`/crear-trayecto?eventoId=:id`

El identificador se envía mediante el parámetro `eventoId`, facilitando la asociación del trayecto con el evento seleccionado.

La creación general de trayectos pertenece a su propio flujo funcional; en FE-M04 se documenta únicamente la integración desde el evento.

Cuando el usuario no está autenticado, se le dirige al inicio de sesión.

## 6. Integración con valoraciones de conductores
Las tarjetas de trayectos pueden mostrar la reputación del conductor mediante los campos:

- `conductorPuntuacionMedia`
- `conductorTotalResenas`

Estos datos permiten presentar la puntuación media y el número de opiniones disponibles.

La información se obtiene de los DTO enriquecidos del backend, evitando que el frontend tenga que realizar una consulta individual de valoraciones por cada tarjeta.

Esta integración conecta FE-M04 con el sistema de valoraciones documentado en FE-M07.

**Responsabilidades:** la presentación de los datos en las tarjetas forma parte de la integración frontend. El cálculo y enriquecimiento de la información de reputación en los DTO corresponden al trabajo backend de David y Mario (BE-D09).

## 7. Servicios y modelos relacionados
### 7.1. EventosService
Servicio encargado de la comunicación con la API de eventos.

Participa en:
- Consulta del catálogo.
- Consulta de un evento por identificador.
- Inscripción de usuarios.
- Cancelación de asistencia.

### 7.2. TrayectosService
Servicio utilizado para consultar los trayectos asociados a un evento.

También interviene en la integración de navegación hacia la publicación de trayectos con el identificador del evento.

### 7.3. Modelo Evento
Archivo:

`src/app/models/evento.ts`

Representa los datos utilizados en el catálogo:

- `id`: identificador.
- `nombre`: nombre del evento.
- `inicio`: fecha y hora de inicio.
- `lugar`: ubicación.
- `imagen`: imagen o valor nulo.
- `activo`: estado del evento.
- `totalAsistentes`: número de asistentes.

El archivo también contiene `CrearEventoDto`, utilizado como estructura de datos para la creación de eventos. Su presencia en el modelo no implica que la implementación general de publicación forme parte de FE-M03 o FE-M04.

### 7.4. Modelo EventoDetalle
Archivo:

`src/app/models/evento-detalle.ts`

Amplía la información del evento con:

- `descripcion`.
- `organizador`, que puede ser nulo.
- `inscrito`, que indica si el usuario actual está apuntado.

Mantiene también los datos generales del evento y el contador de asistentes.

### 7.5. Otros servicios y dependencias
La implementación utiliza además:

- `ServiceAuth`: estado de autenticación y permisos.
- `ToastService`: mensajes informativos y de resultado.
- `ChangeDetectorRef`: actualización de la vista.
- `ActivatedRoute`: lectura del identificador del evento.
- `takeUntilDestroyed`: gestión del ciclo de vida de las suscripciones.

## 8. Comunicación con la API
Las operaciones de FE-M03 y FE-M04 se apoyan en la API del backend.

| Operación | Método y recurso |
|---|---|
| Consultar catálogo | `GET /api/eventos` |
| Consultar detalle | `GET /api/eventos/{id}` |
| Consultar trayectos | `GET /api/trayectos` con los parámetros correspondientes al evento |

La inscripción y la cancelación utilizan las operaciones de asistencia definidas por el contrato de la API de eventos.

La consulta de trayectos puede utilizar los parámetros de paginación y disponibilidad contemplados por el servicio de trayectos, entre ellos:

- `eventoId`
- `soloConPlazas`
- `pagina`
- `tamanoPagina`

La comunicación con la API se realiza a través de los servicios Angular, utilizando la configuración del entorno frontend.

## 9. Diseño visual y adaptación responsive
Los componentes de catálogo y detalle comparten una identidad visual oscura, con fondos azul marino, superficies azul grisáceo, acentos verde azulado y botones azules.

La paleta se ha comprobado directamente en los archivos CSS de ambos componentes.

### 9.1. Paleta visual
| Uso | Color |
|---|---|
| Fondo principal | `#0E1728` |
| Fondo secundario | `#172236` |
| Variación del fondo | `#101A2B` |
| Tarjetas y paneles | `#252D45` |
| Superficies interiores | `#1B263B` |
| Superficie secundaria | `#344967` |
| Botones principales | `#49658F` |
| Hover de botones | `#5D7CA8` |
| Acento principal | `#AECFD0` |
| Información secundaria | `#A3C1E2` |
| Texto principal | `#E5EEF5` |
| Texto secundario | `#D0DCE8` |
| Texto complementario | `#AAB9C9` |
| Confirmación | `#263F4B` |
| Error | `#49313A` |
| Valoración | `#F2CD75` |
| Fondo de valoración | `#443B2B` |

Los fondos incorporan degradados y transparencias para aportar profundidad visual. Las tarjetas utilizan bordes suaves, esquinas redondeadas y sombras.

### 9.2. Catálogo
El catálogo utiliza una cuadrícula adaptable:

`repeat(auto-fit, minmax(260px, 1fr))`

Las tarjetas ajustan su distribución al espacio disponible. Las imágenes tienen una altura definida y se utiliza una alternativa visual cuando no pueden mostrarse.

En pantallas pequeñas, los filtros se reorganizan y las tarjetas pasan a una disposición de una columna.

### 9.3. Detalle del evento
La ficha del evento presenta:
- Imagen principal de gran formato.
- Cabecera con información y acciones de asistencia.
- Datos del evento distribuidos en columnas.
- Panel de descripción.
- Sección independiente de trayectos asociados.
- Tarjetas de coches en dos columnas, que pasan a una columna en pantallas pequeñas.

### 9.4. Accesibilidad y movimiento
Los componentes contemplan:
- Estados informativos para carga y error.
- Foco visible en enlaces y botones.
- Textos alternativos y recursos visuales de sustitución.
- Adaptación a pantallas pequeñas.
- Respeto a la preferencia del sistema `prefers-reduced-motion`.

En el detalle se utilizan puntos de adaptación a 760 y 480 píxeles.

## 10. Estructura de archivos
Los principales archivos relacionados con estas tareas son:

```text
src/
└── app/
    ├── components/
    │   ├── eventos-component/
    │   │   ├── eventos-component.ts
    │   │   ├── eventos-component.html
    │   │   ├── eventos-component.css
    │   │   └── eventos-component.spec.ts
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
    └── services/
        ├── eventos.ts
        └── trayectos.ts
```

## 11. Integración de equipo y evolución de la implementación
La implementación ha evolucionado mediante distintos commits de la rama frontend.

Entre los cambios identificados en el historial se encuentran:

- `b946c56`: creación del catálogo de eventos.
- `3645bbf`: actualización de la vista de eventos tras la carga.
- `9c1defb`: ampliación del catálogo y detalle.
- `009afbe`: integración de catálogo, detalle e inscripción.
- `82c8901`: integración del frontend.
- `3cd64fd`: incorporación de ajustes posteriores en los componentes de eventos.

El commit `3cd64fd`, realizado por HarryGf el 17 de diciembre de 2026, incorpora tres cambios relevantes:

1. Enlace «Ver trayecto» en las tarjetas de coches asociados al evento, con navegación a `/trayectos/:id`.
2. Actualización de la navegación del botón de creación de eventos a `/publicar?tipo=evento`.
3. Uso de `auth.puedeCrearEventos()` para consultar los permisos de publicación.

Estos cambios se documentan como parte de la evolución de la implementación compartida, respetando la autoría reflejada en el historial de Git.

La integración con la reputación de los conductores depende, además, del trabajo backend de valoraciones realizado por David y Mario.

## 12. Pruebas y comprobaciones
Durante el desarrollo y la revisión de estos módulos se han comprobado los siguientes aspectos:

- Carga del catálogo de eventos.
- Visualización de tarjetas con sus datos principales.
- Búsqueda por nombre y lugar.
- Filtro por fecha.
- Limpieza de filtros.
- Navegación desde una tarjeta al detalle.
- Visualización de los datos del evento.
- Inscripción y cancelación de asistencia.
- Actualización del contador tras la respuesta del backend.
- Tratamiento de conflictos y errores de asistencia.
- Consulta de trayectos asociados.
- Visualización de plazas disponibles y datos del conductor.
- Navegación al detalle del trayecto.
- Acceso a la publicación de un trayecto con el evento precargado.
- Estados de carga, error y ausencia de resultados.
- Adaptación de las pantallas a distintos tamaños.

También se ha ejecutado la compilación Angular durante la revisión de la rama frontend. La compilación finalizó correctamente, aunque el proyecto mostró avisos de presupuesto de estilos y tamaño de bundle en otros componentes.

## 13. Alcance y responsabilidades
Este documento se limita a las tareas FE-M03 y FE-M04.

Incluye la integración necesaria con servicios, modelos y funcionalidades desarrolladas por otros miembros del equipo, pero no atribuye a estas tareas la implementación completa de dichos módulos.

Quedan fuera del alcance directo:

- La creación general de eventos.
- La creación general de trayectos.
- El desarrollo backend de eventos y reservas.
- El cálculo backend de las valoraciones de conductores.
- El sistema general de autenticación.
- Las funcionalidades de otras tareas frontend y backend.

La documentación de FE-M03 y FE-M04 refleja la implementación frontend comprobada en la rama `frontend` y las integraciones incorporadas durante la evolución del proyecto.

---

**Proyecto:** T-Llevo  
**Área:** Frontend Angular  
**Tareas documentadas:** FE-M03 y FE-M04  
**Estado:** Completadas