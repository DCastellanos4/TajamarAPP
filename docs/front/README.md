# 🎨📚 Documentación Frontend - T-Llevo
En esta carpeta se recoge la documentación técnica de los componentes, vistas y servicios desarrollados en el frontend de **T-Llevo**, aplicación desarrollada con Angular.

# 🌐 Acceso a la aplicación
Despliegue de pruebas:
https://too-shorts-winter-action.trycloudflare.com/

Este enlace corresponde al entorno de pruebas actual de T-Llevo. Puede dejar de estar disponible o cambiar si se reinicia el túnel de Cloudflare.

## 📑 Índice de documentación
### Funcionalidades desarrolladas por Mónica
- **[FE-M03 / FE-M04 - Catálogo, detalle y asistencia a eventos](./EVENTOS_CATALOGO_Y_DETALLE.md)**: catálogo de eventos, búsqueda, filtros, vista detallada, inscripción y cancelación de asistencia, y sección de trayectos disponibles para cada evento.

- **[FE-M05 - Mi Actividad](./MI_ACTIVIDAD.md)**: panel personal de reservas y viajes publicados, gestión de plazas, seguimiento de trayectos, notificaciones en tiempo real e integración de valoraciones.

- **[FE-M06 - Alertas S.O.S. y Rescate Express](./ALERTAS_SOS.md)**: publicación de alertas de ayuda, consulta de solicitudes compatibles, confirmación de rescates e integración con las notificaciones en tiempo real.

- **[FE-M07 - Valoraciones y Opiniones](./VALORACIONES_Y_OPINIONES.md)**: modal interactivo de valoración de trayectos, selección de etiquetas, pestaña de opiniones del perfil y reputación de los conductores en el buscador.

### Funcionalidades desarrolladas por Harry
- **[FE-H01 - Componentes compartidos](./COMPONENTES_COMPARTIDOS.md)**: navegación responsive, modal de confirmación reutilizable, presentación de plazas y estados de carga de cada vista.

- **[FE-H02 - Buscador de trayectos](./BUSCADOR_DE_TRAYECTOS.md)**: filtros de búsqueda, tarjetas de resultados, paginación y actualización de plazas en tiempo real con sesión iniciada.

- **[FE-H03 - Publicación de trayectos](./PUBLICACION_DE_TRAYECTOS.md)**: publicación y edición de viajes puntuales y recurrentes, asociación opcional de viajes puntuales a eventos, validaciones y estimación de coste.

- **[FE-H04 / FE-H05 - Detalle, reserva y lista de espera](./DETALLE_RESERVA_Y_LISTA_DE_ESPERA.md)**: consulta del trayecto, reserva y cancelación de plaza, opciones de Bizum para pasajeros con reserva confirmada, posición en la lista de espera y asignación de plazas por orden de llegada.

### Integraciones de equipo
- **[Correcciones e integraciones del testeo final](./CORRECCIONES_TESTEO_FINAL.md)**: cambios de frontend y backend en trayectos, alertas S.O.S., notificaciones y valoraciones, con el detalle de las aportaciones del equipo.

## 📖 Organización y alcance
La documentación se organiza por funcionalidades para facilitar la consulta del desarrollo realizado, su mantenimiento y la identificación de las tareas correspondientes.

Los documentos identifican las funcionalidades implementadas, sus componentes y servicios, las conexiones con la API y las integraciones necesarias con otros módulos del proyecto.

Las tareas FE-M03, FE-M04, FE-M05, FE-M06 y FE-M07 corresponden al trabajo frontend de Mónica, incluyendo las colaboraciones e integraciones de otros miembros del equipo que se detallan en cada documento.

Las tareas FE-H01, FE-H02, FE-H03, FE-H04 y FE-H05 corresponden al trabajo frontend de Harry. Sus fichas recogen las funcionalidades implementadas y las diferencias respecto a las tarjetas originales.

Las funcionalidades de otros desarrolladores se mantienen en el índice general sin atribuir su implementación a Mónica.