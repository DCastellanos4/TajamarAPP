# FE-H01: Design System Base y Componentes Compartidos

## 1. Identificación de la tarea

| Tarea | Objetivo | Cobertura |
|---|---|---|
| FE-H01 | Ofrecer navegación, confirmaciones e indicaciones de estado comunes | Menú responsive y modal reutilizable implementados. Presentación de plazas y carga específica de cada vista. |

## 2. Navegación principal

La plantilla raíz monta `app-menu-component` y el contenedor de toasts junto al `router-outlet`. El menú permanece accesible al cambiar de vista. La marca T-Llevo enlaza con la portada.

| Acceso visible | Ruta | Comportamiento |
|---|---|---|
| Eventos | `/eventos` | Abre el catálogo. |
| Trayectos | `/trayectos` | Abre el buscador público. |
| Publicar | `/publicar` | Entra en el flujo de publicación protegido por `AuthGuard`. |
| Mi perfil | `/perfil` | Se encuentra en el desplegable del usuario autenticado. |

El menú toma la sesión, el usuario y el estado del perfil de `ServiceAuth`. Sin sesión muestra el acceso al login. Con la sesión iniciada y el perfil incompleto aparece además un aviso con enlace al perfil. La navegación también da acceso a Mi Actividad y, con sesión, a S.O.S. El flujo de alertas tiene documentación propia. [Alertas S.O.S.](./ALERTAS_SOS.md)

### Navegación móvil

En pantallas de hasta 600 px de ancho, el botón «Menú» alterna la lista principal. `aria-controls` lo vincula con la lista y `aria-expanded` refleja si está abierta. Seleccionar una entrada o terminar una navegación cierra la lista. Escape la cierra y devuelve el foco al botón.

## 3. Modal de confirmación

`ConfirmModalComponent` envuelve un elemento HTML `dialog`. La vista que solicita confirmación conserva la acción pendiente, controla la apertura y realiza la petición al servidor. El mismo componente sirve para reservar o abandonar la cola en el detalle y para confirmar acciones en Mi Actividad. [Detalle, reserva y lista de espera](./DETALLE_RESERVA_Y_LISTA_DE_ESPERA.md) · [Mi Actividad](./MI_ACTIVIDAD.md)

| Contrato | Uso |
|---|---|
| `open`, `title`, `description` | Abrir o cerrar el diálogo e identificar la operación. El título y la descripción están asociados al diálogo mediante atributos ARIA. |
| `highlightTitle`, `highlightSubtitle`, `infoItems` | Mostrar contexto opcional, por ejemplo, itinerario y fecha del viaje. |
| `variant` | Elegir el estilo de confirmación entre `info`, `warning` y `danger`. |
| `confirmText`, `cancelText`, `loadingText` | Adaptar los botones a la acción y comunicar que está en curso. |
| `isLoading`, `errorMessage` | Deshabilitar los botones durante la operación y presentar un error con `role="alert"` cuando lo suministra la vista. |
| `confirmed`, `cancelled` | Emitir la decisión sin datos adicionales. Cancelar también es posible con Escape o pulsando el fondo mientras el modal admite interacción. |

## 4. Disponibilidad y estados de carga

El buscador muestra plazas disponibles sobre plazas totales y una insignia de estado con tratamiento específico para `Completo`. El detalle anuncia las plazas libres mediante `aria-live="polite"` y resalta las actualizaciones. Ambos conservan la cifra visible. [Buscador de trayectos](./BUSCADOR_DE_TRAYECTOS.md)

La indicación de carga depende de la operación. El buscador muestra «Cargando trayectos...», el detalle muestra «Cargando trayecto…» y el modal sustituye la etiqueta de confirmación por el texto de procesamiento.

## 5. Discrepancias con la tarjeta

- Los destinos de «Buscar Viaje» y «Publicar Viaje» aparecen como «Trayectos» y «Publicar». «Mi perfil» está dentro del menú de usuario.
- Falta el componente reutilizable `BadgePlazas` con los tres umbrales solicitados: disponibilidad en verde, última plaza en naranja y coche lleno en rojo.
- La reutilización está presente en las confirmaciones. Los spinners y esqueletos existentes pertenecen a sus pantallas y no constituyen un componente transversal de carga.

## 6. Estructura de archivos

```text
frontend/src/app/
├── app.html
├── app-routing-module.ts
├── components/
│   ├── menu-component/
│   ├── confirm-modal-component/
│   ├── trayectos-component/
│   └── trayecto-detalle-component/
└── services/service.auth.ts
```

**Comprobación:** inspección de plantillas, estilos, rutas y componentes del repositorio. La adaptación visual se describe a partir del código, sin prueba en navegador.
