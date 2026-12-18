# FE-H02: Buscador Principal de Trayectos con Filtros

## 1. Identificación de la tarea

| Tarea | Ruta | Componente |
|---|---|---|
| FE-H02 | `/trayectos` (pública) | `TrayectosComponent` |

La pantalla permite encontrar un viaje por su recorrido, fecha y disponibilidad. Desde «Ver trayecto» se accede a la información completa y a las acciones de reserva. [Detalle, reserva y lista de espera](./DETALLE_RESERVA_Y_LISTA_DE_ESPERA.md)

## 2. Búsqueda y filtros

Al pulsar «Buscar trayectos», el componente escribe los filtros en los parámetros de consulta de la URL y vuelve a la primera página. Abrir esa dirección recupera la selección. Si ya es la URL actual, repite la petición. Al iniciar una consulta cancela la suscripción a la anterior.

| Parámetro | Valor en la interfaz | Efecto en la consulta |
|---|---|---|
| `origen`, `destino` | Texto libre | Se recortan los espacios exteriores. La API busca coincidencias parciales. |
| `fecha` | Fecha del selector | Filtra por el día de la fecha de salida almacenada en UTC. Cerca de medianoche puede diferir del día mostrado en hora local. |
| `tipoTrayecto` | `Puntual`, `Recurrente` | Filtra la frecuencia del viaje. |
| `modalidad` | `SoloIda`, `SoloVuelta`, `IdaYVuelta` | Filtra el sentido del recorrido. |
| `turno` | `Manana`, `Tarde` | Compara el turno registrado. Un viaje puntual publicado sin turno queda fuera si se elige uno. |
| `eventoId` | Identificador numérico | Solo se envía un entero positivo válido. |
| `soloConPlazas` | Casilla marcada por defecto | Con la casilla marcada se buscan viajes activos con plazas libres. Al desmarcarla también pueden aparecer viajes completos. |

La API limita la búsqueda a salidas futuras y ordena por fecha de salida. «Limpiar filtros» borra los campos, activa de nuevo la casilla de disponibilidad y reinicia la búsqueda. Por tanto, para buscar un coche completo y entrar en su cola hay que desmarcar la casilla incluso después de limpiar.

## 3. Servicio y paginación

| Operación | Petición | Respuesta utilizada |
|---|---|---|
| `TrayectosService.buscarTrayectos()` | `GET /api/trayectos`, con filtros en la query, `pagina` desde 1 y `tamanoPagina=10` | `ResultadoPaginado<TrayectoResumen>`. La vista usa `elementos`, `totalRegistros`, `paginaActual` y `totalPaginas`. |

La llamada pública utiliza `SKIP_TOKEN`. En la URL de navegación se omiten los campos vacíos, la página inicial y la disponibilidad por defecto. Por ejemplo, `/trayectos?origen=Vallecas&soloConPlazas=false` incluye coches completos en la búsqueda por origen. «Anterior» y «Siguiente» aparecen si hay más de una página.

## 4. Resultados y estados de pantalla

Cada tarjeta muestra origen, destino, salida, tipo, modalidad, estado y plazas libres sobre totales. Usa la foto del conductor cuando hay imagen y la inicial de su nombre en caso contrario. Si falta el dato del vehículo, muestra «No especificado». Turno, días y evento asociado aparecen cuando están informados. La reputación del conductor tiene su propia ficha. [Valoraciones y opiniones](./VALORACIONES_Y_OPINIONES.md)

- **Carga.** La vista muestra un mensaje y deshabilita el botón de búsqueda.
- **Error.** Se vacían las tarjetas y se ofrece «Reintentar» para consultar la página actual.
- **Búsqueda sin coincidencias.** «No encontramos trayectos» invita a cambiar los filtros. «Ver todos los trayectos» ejecuta la misma limpieza descrita en el apartado 2.

### Actualización de plazas

La aplicación inicia la conexión SignalR únicamente con sesión. Un visitante puede consultar la lista pública, pero necesita repetir la búsqueda para obtener cambios de disponibilidad.

El componente solicita a `ServiceSignalR` unirse a los grupos de los trayectos visibles y abandona los que salen de la página. Al recibir `onPlazasActualizadas`, actualiza plazas y estado en la tarjeta correspondiente. Una cancelación, o la pérdida de la última plaza con el filtro de disponibilidad activo, anima y retira la tarjeta. Con el filtro desmarcado, el coche que se llena puede seguir visible. Al retirar una tarjeta se ajustan el total y la paginación local. El listado puede quedar con menos de diez elementos hasta la siguiente consulta.

## 5. Discrepancias con la tarjeta

- La distinción entre viajes de clase y de evento se articula mediante filtros de tipo y evento. Faltan las dos pestañas del kanban. Un viaje puntual puede carecer de evento asociado.
- El horario se filtra por turno de mañana o tarde. No existe un campo de hora exacta o franja personalizada.
- El resumen y la tarjeta carecen de precio. La estimación económica pertenece a publicación y detalle. La búsqueda sí cubre avatar, vehículo, salida, plazas y mensaje vacío.

## 6. Estructura de archivos

```text
frontend/src/app/
├── components/trayectos-component/
│   ├── trayectos-component.ts
│   ├── trayectos-component.html
│   └── trayectos-component.css
├── models/trayecto.ts
└── services/
    ├── trayectos.ts
    └── service.signalr.ts
```

**Comprobación:** revisión estática del componente, del servicio Angular y de `BuscarTrayectosAsync` en `TrayectoService.cs`. No se ejecutó una búsqueda contra la API desplegada.
