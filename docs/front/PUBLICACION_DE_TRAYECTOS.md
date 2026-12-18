# FE-H03: Formulario interactivo para publicar un trayecto

## 1. Identificación de la tarea

| Tarea | Componente del formulario | Resultado del alta |
|---|---|---|
| FE-H03 | `CrearTrayectosComponent` | El conductor publica un viaje puntual o recurrente con una fecha de salida y un número de plazas. |

## 2. Acceso y comprobación del conductor

Desde el menú, «Publicar» abre `/publicar`. Para los roles `GESTOREVENTOS` y `ADMINISTRADOR`, reconocidos por `ServiceAuth.puedeCrearEventos()`, `PublicarComponent` ofrece «Trayecto» y «Evento». «Trayecto» es la selección por defecto salvo que se indique `?tipo=evento` y monta el mismo formulario de alta mediante `<app-crear-trayectos-component [embedded]="true" />`. En este modo el formulario omite su cabecera y el botón «Volver». Si el usuario carece del permiso para crear eventos, el contenedor lo redirige a `/trayectos/nuevo`. Tanto esa ruta como `/crear-trayecto` abren directamente el formulario.

Las rutas están protegidas por `AuthGuard`, que comprueba la sesión y el perfil completado. Al cargar el formulario, `ServicePerfil.getMiPerfil()` consulta `GET /api/perfil/me`. Para habilitar la publicación deben cumplirse `perfilCompletado` y `perfilApp.esConductor`. Mientras se comprueba el perfil, o si falla la comprobación, el envío permanece deshabilitado. La API también verifica el perfil de conductor y la capacidad del coche.

## 3. Datos del viaje y validaciones

| Campo de `CrearTrayectoDto` | Valor enviado y regla del formulario |
|---|---|
| `origen`, `destino` | Ambos son obligatorios tras recortar espacios y admiten hasta 150 caracteres cada uno. El destino inicial es `Tajamar`. |
| `fechaHoraSalida` | Fecha y hora válidas, posteriores al momento de enviar. El minuto actual que se propone inicialmente no supera la validación. El conductor puede elegir una salida futura o usar la fecha sugerida por un evento. En el alta se envía la hora local con segundos, sin sufijo de zona. El backend interpreta una hora sin zona como hora de Madrid. |
| `plazasTotales` | Desde 1 hasta `Math.min(9, perfil.perfilApp?.plazasCoche ?? 0)`. El valor inicial es 1. |
| `tipoTrayecto` | `Puntual` por defecto o `Recurrente`. |
| `modalidad` | `SoloIda` por defecto, `SoloVuelta` o `IdaYVuelta`. |
| `diasSemana`, `turno` | El recurrente requiere al menos un día entre L, M, X, J, V, S y D. Se envían sus códigos separados por comas y el turno `Manana` o `Tarde`. En un puntual ambos campos son `null`. |
| `eventoId` | Opcional para un puntual. Si se selecciona, debe pertenecer a la lista cargada. En un recurrente se envía `null`. |

### Asociación a un evento

`EventoSelectorComponent` ofrece un selector propio. `EventosService.getEventosDisponibles()` obtiene los eventos, conserva los activos cuyo inicio aún no ha pasado y los ordena por fecha. El parámetro de consulta `eventoId` permite llegar desde el detalle de un evento con una selección previa. Si ese evento ya no está disponible, el formulario avisa y permite publicar un viaje general. [Catálogo y detalle de eventos](./EVENTOS_CATALOGO_Y_DETALLE.md)

Al seleccionar un evento, el formulario propone su lugar y su hora de inicio. Completa los campos que el conductor todavía no ha modificado y permite aplicar la sugerencia a los que ya ha editado. Cambiar a recurrente quita la asociación.

## 4. Estimación de coste

Con `origen` y `destino` informados y `plazasTotales` de al menos 1, el formulario solicita `GET /api/trayectos/calcular-coste` mediante `TrayectosService.calcularCoste()`. El número de plazas viaja en el parámetro `plazas`. Al recalcular, cancela la suscripción anterior y borra la estimación previa.

La estimación del formulario supone que se ocupan todas las plazas ofrecidas. La API divide el coste total entre `plazasTotales + 1`, incluido el conductor, y redondea a dos decimales. En el detalle utiliza las plazas ocupadas más el conductor. Por eso el importe por persona puede variar al reservar.

La respuesta `EstimacionCosteDto` se guarda en `estimacionCoste`. La sección muestra distancia, coste total, coste por plaza, ahorro frente al taxi y CO₂ ahorrado. Si llega `conceptoBizum`, muestra el concepto y ajusta su fecha final en formato día/mes a la salida seleccionada cuando corresponde. La estimación tiene sus propios estados de carga y error. Obtenerla no es requisito para publicar ni forma parte del cuerpo de alta.

## 5. Envío, resultado y edición

`publicarTrayecto()` valida el perfil y los campos y evita un segundo envío mientras se está guardando. Para un alta llama a `TrayectosService.crearTrayecto(datos)`, que envía `POST /api/trayectos` con `CrearTrayectoDto`. La API devuelve HTTP 201 con `TrayectoDetalleDto`. El componente asigna el mensaje «¡Tu viaje se ha publicado correctamente!» y navega inmediatamente a `/eventos/:id` si hay evento asociado o a `/trayectos` en los demás casos. Si la petición falla, conserva el formulario y muestra el error.

### Modo edición

La ruta `/trayectos/:id/editar` reutiliza el componente. Carga perfil y detalle del viaje, comprueba que `viaje.conductor.idUsuario` coincide con el usuario actual y admite los estados `Activo` y `Completo`. Solo tras esas comprobaciones muestra el formulario precargado. El tipo de viaje queda bloqueado y el selector de evento se oculta. El envío exige una salida futura también en edición. La API rechaza reducir la capacidad por debajo de las plazas ya reservadas.

«Guardar cambios» llama a `TrayectosService.editarTrayecto(id, datos)` mediante `PUT /api/trayectos/{id}`. En esta operación la fecha se serializa con `toISOString()` y se omiten el tipo y el evento. Al guardar se vuelve a `/trayectos/:id`. El acceso desde el panel del conductor está descrito en [Mi Actividad](./MI_ACTIVIDAD.md).

## 6. Discrepancias con la tarjeta

- **Acceso.** Un pasajero con sesión y perfil completado puede abrir la pantalla de alta y ver los campos. La comprobación de conductor bloquea la publicación.
- **Calendario y evento.** El recurrente permite seleccionar de lunes a domingo. El puntual admite viajes sin evento y usa un selector propio para asociarlo.
- **Confirmación.** El alta asigna un mensaje local seguido de navegación inmediata. Falta el toast de éxito solicitado.

## 7. Estructura de archivos

```text
frontend/src/app/
├── app-routing-module.ts
├── components/
│   ├── publicar-component/
│   ├── crear-trayectos-component/
│   └── evento-selector-component/
├── guards/auth-guard.ts
├── models/trayecto.ts
├── services/
│   ├── eventos.ts
│   ├── perfil.ts
│   └── trayectos.ts
└── utils/trayecto.helpers.ts
```

**Comprobación:** revisión estática de rutas, plantillas, servicios y contratos de la API. No se creó ni editó un viaje de prueba.
