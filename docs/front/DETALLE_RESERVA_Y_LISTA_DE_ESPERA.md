# FE-H04 y FE-H05: Detalle del trayecto, reserva de plaza y lista de espera

## 1. Identificación de las tareas

| Tarea | Flujo en `/trayectos/:id` |
|---|---|
| FE-H04 | Consultar el viaje y confirmar o cancelar una reserva. |
| FE-H05 | Entrar en la cola de un viaje completo, consultar la posición, recibir una plaza o salir de la lista. |

## 2. Carga del detalle y acciones disponibles

«Ver trayecto» abre `TrayectoDetalleComponent`. La consulta del detalle es pública. La pantalla muestra origen, destino, salida, tipo, modalidad y plazas libres sobre totales. Añade días, turno y enlace al evento cuando están informados. Del conductor muestra nombre y apellidos, biografía si existe y datos del coche si hay modelo. Las opiniones se consultan por separado y su carga puede reintentarse. [Buscador de trayectos](./BUSCADOR_DE_TRAYECTOS.md) · [Valoraciones y opiniones](./VALORACIONES_Y_OPINIONES.md)

Un identificador que no sea un entero positivo o una respuesta HTTP 404 llevan al estado «Trayecto no encontrado». Otros errores de carga permiten reintentar. Cuando hay sesión, la vista consulta las reservas del usuario y busca una del trayecto actual, dando prioridad a `Confirmada` sobre `EnEspera`.

Las acciones de pasajero de la tabla requieren que el viaje esté `Activo` o `Completo` y que la salida sea futura. El componente evalúa la hora en una señal calculada sin temporizador. Si el detalle queda abierto, el mero paso de la hora de salida puede dejar visibles acciones hasta que se actualicen los datos.

| Situación | Acción visible |
|---|---|
| Propietario del viaje | Acciones de conductor, entre ellas «Ver pasajeros». |
| Viaje fuera de los estados `Activo` y `Completo`, o con la salida ya alcanzada | El detalle omite las acciones de reserva y cola para pasajeros. |
| Visitante sin sesión en un viaje reservable | «Iniciar sesión para reservar», con la dirección del detalle en `returnUrl`. |
| Fallo al consultar la reserva del usuario | Mensaje y botón «Comprobar reserva» antes de ofrecer una operación. |
| Pasajero con reserva confirmada | «Reserva confirmada» y «Cancelar reserva». |
| Pasajero en espera | «Posición en cola · X» y «Salir de la cola». |
| Pasajero sin entrada activa | «Reservar plaza» si quedan plazas. Con el coche lleno aparece «Entrar en lista de espera». |

## 3. FE-H04 · Reserva y confirmación

«Reservar plaza» abre `ConfirmModalComponent` con el itinerario y la salida. El usuario puede volver o pulsar «Reservar». Mientras se procesa la acción se bloquea una segunda confirmación. Tras el alta, el toast «Plaza reservada» comunica el resultado y la vista vuelve a consultar tanto el viaje como la reserva. Si el pasajero decide cancelarla, un segundo diálogo advierte que liberará su plaza. [Componentes compartidos](./COMPONENTES_COMPARTIDOS.md)

Las plazas pueden agotarse mientras el modal está abierto. Ante `PLAZAS_AGOTADAS` la vista cierra el diálogo, muestra un aviso y refresca los datos. El pasajero puede entonces elegir la cola si corresponde. Una reserva duplicada también provoca una nueva consulta. La inscripción en espera requiere confirmación propia.

### Estimación de coste y opciones de Bizum

El detalle pasa `t.estimacionCoste`, el estado y las plazas totales a `CosteBizumComponent`. Si hay estimación, muestra la aportación por persona, cuántas personas comparten el gasto contando al conductor, distancia, coste total, ahorro frente al taxi y CO₂ ahorrado. Si aún no hay pasajeros, puede mostrar también cuánto aportaría cada persona con el coche lleno, siempre que el reparto reduzca el importe en más de 0,005 €. Sin estimación, el panel lo indica.

Las opciones de Bizum requieren **sesión iniciada, reserva confirmada, usuario distinto del propietario, estimación disponible y trayecto sin cancelar**. El bloque de Bizum tiene su propia condición de visibilidad, independiente de la hora de salida. Una entrada en espera no habilita estas opciones. Si falta el teléfono, aparece un aviso. Con teléfono, «Pagar con Bizum» abre un diálogo para copiar teléfono, importe y concepto. El pasajero realiza el envío en su aplicación bancaria. Si cambia el importe en al menos 0,005 € con el diálogo abierto, muestra un aviso. Si recibe una cancelación del trayecto con el diálogo abierto, el componente lo cierra y avisa al usuario.

## 4. FE-H05 · Entrada, posición y salida de la cola

1. **Entrada.** Con el coche lleno, «Entrar en lista de espera» abre un modal que explica que las plazas liberadas se asignan por orden de llegada. Al confirmar, la API devuelve la posición de alta. El toast la muestra como «posición #X».
2. **Consulta del turno.** Tras el alta se vuelve a consultar la participación del pasajero. La posición que permanece en pantalla procede de `MiReserva.posicionCola`, mientras el estado sea `EnEspera`.
3. **Promoción.** Al cancelar una reserva confirmada de un viaje que todavía admite reservas, el servidor puede asignar la plaza a la primera persona en espera. Crea la reserva confirmada y marca la entrada como `Promocionado`. Al recibir el aviso de promoción para este viaje, el detalle vuelve a consultar el estado personal y las plazas.
4. **Salida voluntaria.** «Salir de la cola» abre un modal que advierte de la pérdida de posición. Al confirmar, se envía el identificador de la entrada en cola, se muestra el mensaje de respuesta y se actualiza el detalle. El servidor reajusta las posiciones posteriores.

## 5. Servicios y contratos de la API

| Operación en Angular | Método y endpoint | Entrada o respuesta relevante |
|---|---|---|
| `TrayectosService.getTrayectoPorId(id)` | `GET /api/trayectos/{id}` | Devuelve `TrayectoDetalleDto`, con conductor, estado, plazas y estimación opcional. |
| `ReservasService.getMisReservas()` | `GET /api/reservas/mis-reservas` | Devuelve `MiReserva[]`. La vista filtra por `trayectoId` y estado. |
| `reservarPlaza(trayectoId)` | `POST /api/trayectos/{id}/reservar` | Cuerpo `{}`. HTTP 201 con `ReservaCreadaDto`: `id`, `trayectoId`, `estado` igual a `Confirmada`. |
| `unirseACola(trayectoId)` | `POST /api/trayectos/{id}/cola` | Cuerpo `{}`. HTTP 201 con `ColaCreadaDto`: `trayectoId`, `posicion`, `estado` igual a `EnEspera`. |
| `cancelarReserva(idReserva)` | `DELETE /api/reservas/{idReserva}` | Usa `MiReserva.idReserva`. Éxito sin cuerpo, HTTP 204. |
| `salirDeCola(idCola)` | `DELETE /api/reservas/cola/{idCola}` | Usa `MiReserva.idCola`. HTTP 200 con `mensaje` al salir. |

El alta en cola puede recibir HTTP 409 si ya hay plazas, si el usuario ya participa o si el viaje se ha cerrado. Ante un error de entrada en cola, el componente muestra el error y refresca el estado para que la siguiente acción corresponda a la disponibilidad actual.

## 6. Actualización mediante SignalR

La consulta pública funciona sin sesión. `App` inicia la conexión SignalR al autenticarse y la detiene al cerrar sesión. El componente solicita a `ServiceSignalR` unirse al grupo del trayecto y salir del anterior al cambiar de identificador. También abandona el grupo al destruirse. Solo procesa los avisos que corresponden al viaje abierto.

| Evento | Efecto en el detalle |
|---|---|
| `PlazasActualizadas` | Refresca el detalle y resalta las plazas. Si el aviso indica cancelación, cierra el modal de acción y muestra el estado cancelado con cero plazas. |
| `PromocionCola` | Vuelve a consultar detalle y reservas del usuario promovido. |
| `TrayectoCancelado` | Cierra el modal, marca la cancelación y vuelve a consultar viaje y participación. |

La actualización de plazas por sí sola no vuelve a pedir la posición personal. Por tanto, que otro pasajero abandone la cola no garantiza que el número visible cambie en ese instante.

## 7. Discrepancias con las tarjetas

- **FE-H04.** La confirmación visual sí existe. Falta el enlace directo del pasajero a «Mis Viajes» tras reservar. «Ver pasajeros» conduce a Mi Actividad desde las acciones del propietario. El perfil del conductor se presenta dentro del detalle, sin enlace a una ficha pública independiente. [Mi Actividad](./MI_ACTIVIDAD.md)
- **FE-H05.** Los rótulos reales son «Entrar en lista de espera» y «Posición en cola · X». El turno se dibuja en la propia plantilla. La salida desde el detalle requiere una entrada `EnEspera` y un viaje futuro en estado `Activo` o `Completo`, lo que limita el criterio «en cualquier momento».

## 8. Estructura de archivos

```text
frontend/src/app/
├── components/
│   ├── trayecto-detalle-component/
│   ├── confirm-modal-component/
│   └── coste-bizum-component/
├── models/
│   ├── trayecto.ts
│   └── reserva.ts
└── services/
    ├── trayectos.ts
    ├── reserva.ts
    └── service.signalr.ts
```

**Comprobación:** revisión estática del detalle y de sus servicios, contrastada con `TrayectosController.cs`, `Reservations.cs`, `ReservasController.cs` y `ReservaService.cs`. No se ejecutó una reserva ni una promoción de prueba.
