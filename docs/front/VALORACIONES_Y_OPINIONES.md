# FE-M07: Valoraciones, Opiniones y Reputación de Conductores

## 1. Identificación de la tarea
**Tarea:** FE-M07 – Modal Interactivo de Valoración y Pestaña de Opiniones en Perfil.  
**Responsable frontend:** Mónica.  
**Estado:** Done.  
**Módulo:** Valoraciones, opiniones y reputación de conductores.  
**Tecnologías:** Angular, TypeScript, RxJS y HttpClient.

La funcionalidad permite que los pasajeros compartan su experiencia después de completar un trayecto y que los conductores consulten la reputación obtenida.

La implementación comprende tres partes principales:

- **Valorar un trayecto:** los pasajeros pueden puntuar de 1 a 5 estrellas un viaje completado en el que hayan tenido una reserva confirmada.
- **Consultar opiniones:** los conductores disponen de una pestaña en su perfil donde pueden consultar su puntuación media, el desglose de estrellas y las reseñas recibidas.
- **Mostrar la reputación:** los resultados de búsqueda de trayectos incorporan una insignia visual y los datos de valoración del conductor cuando existen reseñas disponibles.

## 2. Valoración de trayectos desde Mi Actividad
La funcionalidad está integrada en `MiActividadComponent`, dentro del apartado de reservas del usuario.

### Condiciones para valorar
El botón de valoración solamente está disponible cuando se cumplen estas condiciones:

- La reserva tiene estado `Confirmada`.
- El trayecto tiene estado `Finalizado`.
- El pasajero todavía no ha valorado ese trayecto.

La comprobación de valoraciones anteriores se realiza consultando las reseñas de los conductores implicados y verificando que pertenecen al usuario actual y al trayecto correspondiente.

Para evitar consultas repetidas, se obtiene primero la lista de identificadores de conductores sin duplicados.

### Botón de valoración
Cuando una reserva cumple los requisitos, aparece la acción **Valorar trayecto**.

Una vez enviada correctamente la valoración, el trayecto se incorpora al conjunto de trayectos valorados y la interfaz deja de ofrecer la posibilidad de valorarlo de nuevo.

La interfaz muestra un estado de valoración completada.

### Modal interactivo
El modal permite al pasajero introducir su valoración.

#### Puntuación
- Se pueden seleccionar entre 1 y 5 estrellas.
- La puntuación es obligatoria.
- No se permite enviar una valoración sin seleccionar estrellas.

#### Etiquetas
Se pueden seleccionar las siguientes etiquetas:

- Puntual.
- Majo.
- Buen coche.

Las etiquetas son opcionales y se pueden seleccionar o deseleccionar individualmente.

#### Comentario
El pasajero puede escribir un comentario opcional de hasta 500 caracteres.

#### Acciones del modal
- **Enviar valoración:** valida los datos y realiza la petición al servicio.
- **Cerrar:** permite abandonar el modal sin enviar la valoración.

Mientras se envía la petición, se controla el estado de carga y se evitan envíos simultáneos.

Si la operación termina correctamente:

1. Se marca el trayecto como valorado.
2. Se muestra un mensaje de agradecimiento.
3. Se cierra el modal.

Si se produce un error, se muestra un mensaje informativo. También se contempla el caso de que el backend rechace una valoración por incumplir sus requisitos o por existir una valoración anterior.

### Integración con Mi Actividad
La integración posterior incorpora mejoras en la gestión de la pantalla:

- Sincronización de la pestaña activa con los parámetros de navegación `?tab=reservas` y `?tab=viajes`.
- Actualización de la interfaz después de las respuestas de los servicios.
- Gestión de suscripciones y actualización de los datos de reservas y trayectos.
- Comprobación de valoraciones existentes para evitar ofrecer nuevamente la acción de valorar.
- Acceso al detalle del trayecto desde las reservas y los viajes publicados.
- Uso de un componente compartido de confirmación para las acciones de la pantalla.

Estas mejoras se documentan como evolución compartida de la integración frontend, sin atribuir todos sus cambios a la implementación inicial de FE-M07.

## 3. Pestaña Opiniones del perfil
La funcionalidad está implementada en `PerfilComponent`, dentro de la pantalla de perfil del usuario.

### Acceso a la pestaña
La navegación del perfil dispone de dos apartados:

- **Mi perfil:** muestra los datos personales y, cuando corresponde, la información del vehículo.
- **Opiniones:** muestra la reputación del conductor y las reseñas recibidas.

La pestaña Opiniones solamente aparece cuando el usuario tiene un perfil de conductor (`esConductor`).

Al cargar el perfil, si el usuario es conductor, se consultan sus reseñas utilizando el identificador de usuario.

### Resumen de reputación
La parte superior de la pestaña muestra:

- Puntuación media del conductor, con un decimal.
- Representación visual mediante estrellas.
- Número total de opiniones recibidas.

La puntuación media se representa también mediante estrellas redondeadas para su presentación visual.

### Desglose de estrellas
Se muestra una distribución de las valoraciones recibidas de 5 a 1 estrellas.

Cada fila incluye:

- Número de estrellas.
- Barra de progreso proporcional al porcentaje de valoraciones de esa puntuación.
- Cantidad de opiniones correspondiente.

El porcentaje se calcula dividiendo el número de valoraciones de cada puntuación entre el total de reseñas.

Si no existen opiniones, el porcentaje mostrado es cero.

### Listado de opiniones
Cada reseña se presenta en una tarjeta con la siguiente información, cuando está disponible:

- Fotografía o avatar del pasajero.
- Nombre del pasajero.
- Fecha de publicación.
- Puntuación en estrellas.
- Origen y destino del trayecto.
- Comentario escrito.
- Etiquetas seleccionadas.

Cuando el pasajero no ha añadido fotografía, se muestra un avatar con su inicial.

Cuando no existen reseñas, aparece un mensaje indicando que todavía no hay opiniones disponibles.

### Estados de la pestaña
La interfaz contempla:

- **Carga:** informa de que se están consultando las opiniones.
- **Error:** muestra un mensaje cuando no se pueden recuperar las reseñas.
- **Resultados:** presenta el resumen de reputación y las opiniones.
- **Listado vacío:** informa de que todavía no se han recibido valoraciones.

## 4. Insignia de reputación en la búsqueda de trayectos
Los resultados de búsqueda incorporan una presentación visual de la reputación del conductor.

La interfaz utiliza los datos asociados al trayecto:

- `conductorPuntuacionMedia`
- `conductorTotalResenas`

Cuando existen reseñas (`conductorTotalResenas > 0`), se muestra una insignia dorada de valoración junto al avatar del conductor.

También se presenta su puntuación media sobre 5 y el número total de reseñas.

Cuando el conductor todavía no tiene valoraciones, se muestra el mensaje:

**Conductor sin valoraciones todavía.**

### Integración con backend
La integración de estos datos ya está implementada en el backend.

En `TrayectoService` se consulta la información de valoraciones del conductor mediante `ObtenerRatingConductorAsync`.

El cálculo obtiene:

- Número total de valoraciones.
- Puntuación media, redondeada a un decimal.

Los resultados se incorporan a los DTO de trayectos:

- `TrayectoResumenDto`.
- `TrayectoDetalleDto`.

Los campos `ConductorPuntuacionMedia` y `ConductorTotalResenas` permiten que el frontend reciba los datos agregados y los presente en los resultados de búsqueda y en los detalles correspondientes.

Por tanto, la insignia y la puntuación ya cuentan con integración de datos reales; no se trata únicamente de una preparación visual pendiente.

**Responsabilidad backend:** esta parte depende del módulo BE-D09, desarrollado por David y Mario.

## 5. Servicio y comunicación con la API
La comunicación con el backend está centralizada en `ValoracionesService`, que utiliza `HttpClient`.

La URL base se obtiene de:

`environment.apiPropia`

### Endpoints utilizados

| Operación | Método HTTP | Endpoint |
|---|---|---|
| Crear una valoración | POST | `/api/valoraciones` |
| Consultar reseñas de un conductor | GET | `/api/conductores/{id}/resenas` |

### Crear una valoración
La petición POST requiere autenticación mediante Bearer Token.

El cuerpo enviado contiene:

| Propiedad | Tipo | Descripción |
|---|---|---|
| `trayectoId` | number | Identificador del trayecto valorado. |
| `puntuacion` | number | Puntuación de 1 a 5 estrellas. |
| `comentario` | string o null | Comentario opcional de hasta 500 caracteres. |
| `tags` | string o null | Etiquetas seleccionadas, separadas por comas. |

El backend comprueba que el usuario puede valorar el trayecto y que no existe una valoración anterior.

### Consultar reseñas
La consulta GET permite obtener el resumen de opiniones de un conductor.

El identificador aceptado por el endpoint puede corresponder al usuario de Tajamar o al perfil de la aplicación.

La respuesta incluye:

- Identificadores del conductor.
- Nombre y fotografía.
- Puntuación media.
- Número total de reseñas.
- Desglose de estrellas.
- Listado de reseñas recibidas.

La consulta de reseñas no requiere autenticación según la implementación actual del backend.

## 6. Modelos de datos
### CrearValoracion
Archivo: `models/valoracion.ts`

| Propiedad | Tipo | Descripción |
|---|---|---|
| `trayectoId` | number | Identificador del trayecto. |
| `puntuacion` | number | Puntuación asignada de 1 a 5. |
| `comentario` | string o null | Comentario opcional. |
| `tags` | string o null | Etiquetas seleccionadas. |

### Resena

Archivo: `models/valoracion.ts`

| Propiedad | Tipo | Descripción |
|---|---|---|
| `id` | number | Identificador de la reseña. |
| `trayectoId` | number | Identificador del trayecto valorado. |
| `conductorPerfilId` | number | Identificador del perfil del conductor. |
| `pasajeroUsuarioId` | number | Identificador del pasajero que realiza la valoración. |
| `pasajeroNombre` | string | Nombre del pasajero. |
| `pasajeroFoto` | string o null | Fotografía del pasajero. |
| `puntuacion` | number | Puntuación recibida. |
| `comentario` | string o null | Comentario de la reseña. |
| `tags` | string o null | Etiquetas asociadas. |
| `fechaCreacion` | string | Fecha de creación de la reseña. |
| `origenTrayecto` | string o null | Origen del trayecto. |
| `destinoTrayecto` | string o null | Destino del trayecto. |

### ResumenResenasConductor
Archivo: `models/resumen-resenas.ts`

| Propiedad | Tipo | Descripción |
|---|---|---|
| `conductorIdUsuario` | number | Identificador del usuario conductor. |
| `conductorPerfilId` | number | Identificador del perfil del conductor. |
| `conductorNombre` | string | Nombre del conductor. |
| `conductorFoto` | string o null | Fotografía del conductor. |
| `puntuacionMedia` | number | Puntuación media obtenida. |
| `totalResenas` | number | Número total de reseñas. |
| `desgloseEstrellas` | objeto | Cantidad de reseñas para cada puntuación. |
| `resenas` | `Resena[]` | Listado de opiniones recibidas. |

## 7. Diseño visual y paleta de colores
La interfaz de valoración utiliza la identidad visual oscura de T-Llevo, con superficies azul marino, acentos azulados y turquesa, texto claro y elementos dorados para las estrellas.

Los siguientes colores se han comprobado en `mi-actividad-component.css`:

| Uso | Color |
|---|---|
| Fondo principal y degradados | `#0E1728`, `#172236`, `#101A2B` |
| Paneles y modales | `#252D45` |
| Controles y superficies secundarias | `#1B263B`, `#34445F` |
| Acento principal y foco | `#AECFD0` |
| Información secundaria | `#A3C1E2` |
| Botones principales | `#49658F` |
| Bordes y estados hover | `#5D7CA8` |
| Texto principal | `#E5EEF5` |
| Texto secundario | `#D0DCE8`, `#B5C4D3` |
| Estrellas de valoración | `#F2C45D` |
| Fondo de valoración pendiente | `#594D35` |
| Estado correcto | `#294A48` |
| Estado de error o cancelación | `#594044` |
| Texto de éxito | `#C6E4DD` |
| Texto de error | `#F2D2D2`, `#FFB8B8` |

Esta tabla recoge los colores utilizados en el CSS comprobado de Mi Actividad, donde se integra el modal de valoración. No implica que todos los componentes utilicen cada color de la misma manera.

## 8. Estructura de archivos

```text
frontend/src/app/
├── components/
│   ├── mi-actividad-component/
│   │   ├── mi-actividad-component.ts
│   │   ├── mi-actividad-component.html
│   │   └── mi-actividad-component.css
│   │
│   ├── perfil-component/
│   │   ├── perfil-component.ts
│   │   ├── perfil-component.html
│   │   └── perfil-component.css
│   │
│   └── trayectos-component/
│       ├── trayectos-component.ts
│       ├── trayectos-component.html
│       └── trayectos-component.css
│
├── models/
│   ├── valoracion.ts
│   └── resumen-resenas.ts
│
└── services/
    └── valoraciones.ts
```

## 9. Pruebas y comprobaciones
Durante la comprobación de la funcionalidad se realizaron las siguientes pruebas:

- Compilación del frontend mediante `npx ng build`, completada correctamente en la comprobación registrada.
- Apertura y cierre del modal de valoración sin enviar datos.
- Selección y cambio de puntuación mediante estrellas.
- Selección y deselección de etiquetas.
- Introducción de comentarios.
- Comprobación visual del estado de valoración completada.
- Comprobación de la presentación del modal en pantallas pequeñas mediante las herramientas responsive del navegador.
- Consulta de reseñas mediante el endpoint del backend.
- Comprobación de la presentación de la pestaña Opiniones y del desglose de puntuaciones.
- Revisión de los campos de reputación en los DTO de trayectos.
- Comprobación en el código de la consulta backend de la media y el total de valoraciones y su incorporación a los DTO.

La revisión del código confirma la integración de los datos agregados de reputación. Esta comprobación de implementación no debe confundirse con una prueba automatizada completa de todos los escenarios de extremo a extremo.

## 10. Consideraciones técnicas
- Los componentes utilizan el sistema de módulos de Angular (`standalone: false`).
- La comunicación HTTP se realiza mediante `HttpClient`.
- `ValoracionesService` devuelve `Observable` para gestionar las respuestas asíncronas.
- `MiActividadComponent` utiliza `ChangeDetectorRef` para actualizar la interfaz después de las respuestas del servicio.
- Se emplea `takeUntilDestroyed` en las suscripciones correspondientes para facilitar su limpieza al destruir el componente.
- La navegación entre las pestañas de Mi Actividad se sincroniza con los parámetros de consulta de la URL.
- El modal de valoración utiliza el estado del componente para gestionar su apertura, cierre y envío.
- La selección de etiquetas se almacena como un array y se transforma en una cadena separada por comas antes de enviar la petición.
- El backend mantiene las validaciones de elegibilidad y duplicidad de las valoraciones.
- La puntuación y el número de reseñas mostrados en la búsqueda proceden de los datos agregados proporcionados por el backend.

## 11. Responsabilidades e integración compartida

La tarea frontend FE-M07 corresponde a Mónica. La evolución posterior incluye aportaciones de otros miembros del equipo.

### Desarrollo frontend
**Mónica – FE-M07**

- Implementación frontend de la valoración de trayectos.
- Integración inicial del modal de valoración.
- Integración de la pestaña Opiniones y la presentación de reputación.
- Integración general posterior con el resto del frontend.

Commits relacionados:

- `e78ff0c`: implementar valoraciones y opiniones de conductores.
- `82c8901`: Integración del frontend.

**Harry – Integraciones y mejoras compartidas**

- `6a5fe9d`: integración de valoraciones, SOS y diseño editorial en Mi Actividad.
- `e01a3e5`: integración de valoraciones y reseñas.
- `3cd64fd`: ajustes posteriores en Mi Actividad, Perfil y componentes de trayectos.

Entre los cambios identificados en `3cd64fd` se encuentran la sincronización de pestañas mediante parámetros de URL, mejoras de actualización de la interfaz, gestión de suscripciones, comprobación de reseñas y reutilización del modal de confirmación.

El mismo commit incluye otros cambios en Perfil relacionados con el catálogo de medallas. Estos pertenecen a la integración de ranking y no se atribuyen a FE-M07.

### Desarrollo backend
**David y Mario – BE-D09**

- Persistencia de valoraciones.
- Validación de las condiciones para valorar.
- Consulta pública de reseñas.
- Cálculo de la puntuación media y el total de reseñas.
- Incorporación de los datos agregados a los DTO de trayectos.

La implementación frontend y backend se complementan para ofrecer la funcionalidad completa de valoraciones y reputación.

---

**Tarea frontend:** FE-M07  
**Módulo:** Valoraciones, Opiniones y Reputación de Conductores  
**Responsable frontend:** Mónica  
**Integración frontend:** Mónica y Harry  
**Dependencia backend:** BE-D09, David y Mario  
**Tecnología:** Angular, TypeScript, RxJS y HttpClient  
**Marca de la aplicación:** T-Llevo