# Correcciones e integraciones del testeo final --- T-Llevo
## Objetivo y alcance

Este documento recoge las correcciones e integraciones identificadas
durante la revisión final de T-Llevo. Se diferencian los cambios de
frontend y backend y se respeta la autoría reflejada en el historial de
Git.

Se incluyen cambios relacionados con el testeo y la integración de
funcionalidades. No se atribuyen desarrollos a una persona cuando la
evidencia disponible no permite confirmarlo.

## 1. Finalización manual de trayectos
**Autor de la implementación de backend: David**\
**Commits:** `ba87e34` y `4f1f2b2` (contienen la misma implementación;
no se contabilizan como dos desarrollos distintos).

Se incorporó en backend el endpoint autenticado:

`POST /api/trayectos/{id}/finalizar`

La operación permite al conductor finalizar su propio trayecto. La
implementación contempla: - Comprobación de autenticación. -
Comprobación de que el trayecto existe. - Comprobación de que pertenece
al usuario autenticado. - Validación del estado del trayecto antes de
finalizarlo. - Actualización del estado a `Finalizado`. - Emisión de una
notificación de actualización de plazas/estado.

**Integración en frontend:** en la vista «Mi actividad», dentro de la
actividad del usuario como conductor, se muestra la opción **Finalizar**
junto a las acciones para editar y cancelar el trayecto. Esta opción
permite finalizar el trayecto desde la propia aplicación, sin tener que
hacerlo manualmente desde backend.

Una vez que el trayecto queda finalizado, el estado permite continuar
con el flujo de valoración correspondiente.

## 2. Alertas S.O.S. y notificaciones
**Autor de los cambios revisados: David**\
**Commits:** `ba87e34` / `4f1f2b2` y `68a41e6`.

Se amplió el flujo de alertas S.O.S. y las notificaciones asociadas: -
Notificaciones relacionadas con alertas por zona. - Comunicación en
tiempo real mediante SignalR. - Ajuste de la hora mostrada en los
mensajes de alerta para utilizar la zona horaria `Europe/Madrid`
(`68a41e6`).

Los commits `ba87e34` y `4f1f2b2` contienen la misma implementación de
notificaciones SOS y finalización manual. En el segundo, David figura
como autor y `monicacgomez` como committer; la autoría del desarrollo se
atribuye a David.

## 3. Actualizaciones de plazas y notificaciones al editar o cancelar trayectos
**Autor: David**\
**Commit:** `821cb9d` (13 de diciembre de 2026).

Se incorporó la emisión de actualizaciones `PlazasActualizadas` al
editar o cancelar trayectos, para mantener sincronizada la información
comunicada mediante SignalR. El commit también incluye un ajuste de
acceso a los rankings sin token.

## 4. Cancelación en cascada y búsqueda de trayectos
**Autor: David**\
**Commit:** `5a73e65`, integrado mediante la PR #46 (`d16e879`, 4 de
diciembre de 2026).

En `TrayectoService.cs` se identificaron estos cambios: - Al cancelar un
trayecto, se cancelan también las reservas confirmadas asociadas. - Se
cancelan las entradas activas de la lista de espera. - Se notifica
mediante SignalR a los pasajeros con reserva y a los usuarios afectados
de la lista de espera. - La búsqueda filtra trayectos con fecha de
salida futura y contempla los estados `Activo` y `Completo` según el
filtro de plazas solicitado.

La misma PR incluyó además correcciones de autenticación y roles,
cambios en reservas y la migración de la tabla de valoraciones.

## 5. Integración de valoraciones y reseñas en frontend
**Autor de la integración frontend revisada: Harry**\
**Commits:** `6a5fe9d` y `e01a3e5` (16 de diciembre de 2026).

Se identificaron las siguientes aportaciones: - Integración de
valoraciones en «Mi actividad», junto con el servicio y los modelos
necesarios. - Integración de valoraciones y reseñas en el perfil. -
Cambios en la vista de detalle del trayecto para incorporar el flujo de
valoración.

El flujo de valoración utiliza el estado `Finalizado` del trayecto para
determinar cuándo corresponde permitir la valoración.

**Sobre la incidencia de valoraciones observada durante las pruebas:**
la revisión del historial disponible no ha permitido identificar un
commit posterior de David que corresponda inequívocamente a una
reparación específica de la visualización de valoraciones. Por ello, no
se atribuye esa corrección a David en este documento.

## 6. Ajustes de publicación y elementos visuales
En la revisión del historial frontend también se identificaron cambios
de otros miembros del equipo:

-   **Harry --- `ad4f139`:** rediseño de la pantalla «Publicar» para
    presentar las opciones de publicación de trayectos y eventos;
    ajustes relacionados con la disponibilidad de opciones en el
    catálogo de eventos.
-   **David --- `0b78e25`:** redirección de estudiantes en «Publicar» y
    otros ajustes de integración.
-   **David --- `a60c600` y `db71306`:** incorporación de los logotipos
    oficiales de Tajamar y favicon, y ajustes de encaje/transparencia de
    los logotipos en navbar y login.

Estos cambios se registran como aportaciones de sus respectivos autores
y no como trabajo propio de la documentación FE-M03 a FE-M07.

## 7. Alcance de la comprobación
Las conclusiones de este documento se basan en la inspección del
historial de Git, de los archivos de frontend y backend y de la
comprobación funcional indicada para la opción «Finalizar» en «Mi
actividad» como conductor.

No se afirma que se hayan ejecutado pruebas automatizadas o una nueva
batería completa de pruebas funcionales como parte de esta comprobación.

No se incluye la limpieza de registros de demostración, al no
considerarse relevante para el documento de correcciones funcionales.

## 8. Resumen de autoría

  -----------------------------------------------------------------------
  Responsable                         Cambios identificados
  ----------------------------------- -----------------------------------
  David                               Endpoint de finalización manual y
                                      su integración de backend;
                                      notificaciones SOS; hora
                                      `Europe/Madrid`; actualizaciones de
                                      plazas; cancelación en cascada;
                                      ajustes de búsqueda; logotipos y
                                      redirección de estudiantes.

  Harry                               Integración frontend de
                                      valoraciones y reseñas; cambios en
                                      «Mi actividad», perfil y detalle
                                      del trayecto; rediseño de
                                      «Publicar» y documentación de sus
                                      módulos.

  Mónica                              Revisión funcional y documental de
                                      las correcciones. El commit
                                      `4f1f2b2` muestra a Mónica como
                                      committer, pero David figura como
                                      autor de la implementación.
  -----------------------------------------------------------------------