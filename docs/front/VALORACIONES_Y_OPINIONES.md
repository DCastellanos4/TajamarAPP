# Valoraciones, Opiniones y Reputación de Conductores

## 1. Descripción general
El módulo de Valoraciones y Opiniones permite que los pasajeros compartan su experiencia después de completar un trayecto y que los conductores consulten la reputación obtenida.

La funcionalidad contempla tres partes principales:

- **Valorar un trayecto:** los pasajeros pueden puntuar de 1 a 5 estrellas un viaje completado en el que hayan tenido una reserva confirmada.
- **Consultar opiniones:** los conductores disponen de una pestaña en su perfil donde pueden consultar su puntuación media, el desglose de estrellas y las reseñas recibidas.
- **Mostrar la reputación:** los resultados de búsqueda de trayectos incorporan una insignia visual de valoración cuando existen reseñas disponibles para el conductor.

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

Mientras se envía la petición, se controla el estado de carga y se evita realizar envíos simultáneos.

Si la operación termina correctamente:

1. Se marca el trayecto como valorado.
2. Se muestra un mensaje de agradecimiento.
3. Se cierra el modal.

Si se produce un error, se muestra un mensaje informativo. También se contempla el caso de que el backend rechace una valoración por incumplir sus requisitos o por existir una valoración anterior.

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

La interfaz utiliza los datos de puntuación media y número total de reseñas asociados al trayecto:

- `conductorPuntuacionMedia`
- `conductorTotalResenas`

Cuando existen reseñas, se muestra la insignia dorada de valoración junto a la información del conductor.

**Dependencia del backend:** la presentación visual está preparada en el frontend, pero para mostrar la reputación real el endpoint de consulta de trayectos debe proporcionar correctamente los datos agregados de valoraciones del conductor.

Durante las pruebas de integración se observó que el endpoint de trayectos todavía devolvía puntuación media nula y total de reseñas igual a cero, aunque el endpoint específico de reseñas sí devolvía valoraciones existentes.

Por tanto, queda pendiente coordinar con el equipo de backend la incorporación de estos datos al DTO de los trayectos.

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

## 7. Estructura de archivos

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

## 8. Pruebas realizadas
Durante la comprobación de la funcionalidad se realizaron las siguientes pruebas:

- Compilación del frontend mediante `npx ng build`, completada correctamente.
- Apertura y cierre del modal de valoración sin enviar datos.
- Selección y cambio de puntuación mediante estrellas.
- Selección y deselección de etiquetas.
- Introducción de comentarios.
- Comprobación visual del estado de valoración completada.
- Comprobación de la presentación del modal en pantallas pequeñas mediante las herramientas responsive del navegador.
- Consulta de reseñas mediante el endpoint del backend.
- Comprobación de la presentación de la pestaña Opiniones y del desglose de puntuaciones.

La integración de la insignia de reputación en los resultados de búsqueda queda condicionada a que el backend proporcione los datos agregados de valoración en el endpoint de trayectos.

## 9. Consideraciones técnicas
- Los componentes utilizan el sistema de módulos de Angular (`standalone: false`).
- La comunicación HTTP se realiza mediante `HttpClient`.
- `ValoracionesService` devuelve `Observable` para gestionar las respuestas asíncronas.
- `MiActividadComponent` utiliza `ChangeDetectorRef` para actualizar la interfaz después de las respuestas del servicio.
- `PerfilComponent` utiliza `ChangeDetectorRef` para actualizar los estados de carga, error y resultados.
- El modal de valoración utiliza el estado del componente para gestionar su apertura, cierre y envío.
- La selección de etiquetas se almacena como un array y se transforma en una cadena separada por comas antes de enviar la petición.
- El backend mantiene las validaciones de elegibilidad y duplicidad de las valoraciones.
- La puntuación y el número de reseñas mostrados en la búsqueda dependen de los datos proporcionados por el backend.

---

**Módulo:** Valoraciones, Opiniones y Reputación de Conductores  
**Tecnología:** Angular, TypeScript, RxJS y HttpClient  
**Componentes principales:** `MiActividadComponent` y `PerfilComponent`
