# 🏆 Ranking y Medallas - TajamarAPP

## 1. Descripción general
Este módulo incorpora un sistema de clasificación de usuarios y una vitrina de logros personales en RutaTech.

Incluye dos funcionalidades principales:

- **Ranking:** permite consultar las clasificaciones de conductores y pasajeros.
- **Medallas:** muestra los retos y logros de cada usuario en su perfil.

La integración se realiza desde el frontend Angular y utiliza los endpoints existentes del backend.

## 2. Ranking de usuarios

### 2.1. Componente
Ubicación:

`src/app/components/ranking-component/`

Archivos principales:

- `ranking-component.ts`
- `ranking-component.html`
- `ranking-component.css`

El componente permite consultar dos modalidades:

- Ranking de conductores.
- Ranking de pasajeros.

La interfaz incorpora:

- Selector para cambiar entre ambas clasificaciones.
- Podio con las primeras posiciones.
- Listado de usuarios clasificados.
- Identificación del usuario que ha iniciado sesión.
- Estados de carga, error y ausencia de resultados.

### 2.2. Navegación
La clasificación está disponible en la ruta:

`/ranking`

La ruta se encuentra registrada en `app-routing-module.ts`.

También se ha añadido un enlace de acceso desde el menú principal de RutaTech.

El cambio entre conductores y pasajeros se refleja en el parámetro de consulta de la URL:

- `?tipo=conductores`
- `?tipo=pasajeros`

Esto permite mantener la modalidad seleccionada en la navegación.

### 2.3. Servicio
Ubicación:

`src/app/services/ranking.ts`

El servicio `RankingService` centraliza las peticiones relacionadas con las clasificaciones y las medallas.

Métodos principales:

- `getRankingConductores()`: consulta la clasificación de conductores.
- `getRankingPasajeros()`: consulta la clasificación de pasajeros.
- `getRanking(tipo)`: selecciona la clasificación correspondiente.
- `getMisMedallas()`: consulta las medallas del usuario conectado.

### 2.4. Endpoints del ranking
| Método | Endpoint | Funcionalidad |
|---|---|---|
| GET | `/api/ranking/conductores` | Obtener el ranking de conductores. |
| GET | `/api/ranking/pasajeros` | Obtener el ranking de pasajeros. |

## 3. Sistema de medallas

### 3.1. Modelo de datos
Ubicación:

`src/app/models/ranking.ts`

El modelo contiene:

- `RankingTipo`: define las modalidades de clasificación.
- `RankingItemDto`: representa un usuario dentro del ranking.
- `MedallaDto`: representa una medalla y sus datos de presentación.

También incluye `MEDALLA_DESCRIPCIONES`, que centraliza las descripciones de los retos.

### 3.2. Catálogo de medallas
La vitrina contempla tres logros:

| Código | Nombre | Requisito |
|---|---|---|
| `SALVADOR_EXAMENES` | Salvador de Exámenes | Rescatar a un compañero mediante una alerta S.O.S. activa y completar el trayecto. |
| `PUNTUALIDAD_SUIZA` | Puntualidad Suiza | Recibir la etiqueta «Puntual» en tres trayectos finalizados como conductor. |
| `COCHE_ESCOBA` | Coche Escoba | Completar un trayecto con todas las plazas ocupadas tras promocionar a alguien desde la lista de espera. |

### 3.3. Integración en el perfil
La vitrina está integrada en:

`src/app/components/perfil-component/`

Archivos modificados:
- `perfil-component.ts`
- `perfil-component.html`
- `perfil-component.css`

La sección muestra:
- Número de medallas conseguidas respecto al total.
- Nombre y descripción de cada reto.
- Estado de la medalla: conseguida o bloqueada.
- Progreso visual.
- Fecha de obtención cuando está disponible.

La vitrina conserva el diseño y las funcionalidades anteriores del perfil, incluidas las valoraciones y opiniones.

### 3.4. Consulta de medallas
Endpoint utilizado:

`GET /api/medallas/me`

Este endpoint devuelve las medallas obtenidas por el usuario conectado.

La respuesta incluye los campos:

- `codigo`
- `nombre`
- `otorgadaUtc`

El backend devuelve únicamente las medallas conseguidas, no el catálogo completo.

Por este motivo, el frontend construye el catálogo de las tres medallas y lo compara con la respuesta de la API:

- Si una medalla aparece en la respuesta, se marca como conseguida.
- Si no aparece, se muestra como bloqueada.
- El contador se calcula sobre el catálogo completo de tres medallas.

**Nota sobre el progreso:** el endpoint no proporciona el progreso parcial de los retos. Por tanto, el frontend muestra un indicador simplificado de `0/1` o `1/1`, sin representar avances parciales que no están disponibles en la API.

## 4. Configuración e integración
La integración requiere:

- Registrar `RankingComponent` en `app-module.ts`.
- Registrar la ruta `/ranking` en `app-routing-module.ts`.
- Incorporar el acceso al ranking en `menu-component.html`.
- Utilizar `RankingService` para las peticiones HTTP.
- Mantener los modelos compartidos en `models/ranking.ts`.

Las peticiones utilizan la URL base configurada en los archivos de entorno del frontend.

## 5. Comprobaciones realizadas
Se han realizado pruebas funcionales de los siguientes elementos:

### Ranking
- Acceso a `/ranking`.
- Visualización del podio y del listado.
- Cambio entre conductores y pasajeros.
- Actualización de la clasificación y de la URL.
- Acceso desde el enlace del menú principal.

### Medallas
- Visualización de las tres medallas.
- Identificación de las medallas conseguidas.
- Identificación de las medallas bloqueadas.
- Actualización del contador según el usuario conectado.
- Visualización de la fecha de obtención.
- Comprobación con dos cuentas diferentes.

Resultados comprobados:

- Usuario con una medalla obtenida: `1/3`.
- Usuario sin medallas obtenidas: `0/3`.

### Compilación
La integración se ha comprobado mediante:

`npx ng build`

La compilación finalizó correctamente. Se mantiene una advertencia de presupuesto del paquete inicial, sin errores de compilación.

## 6. Resultado
El módulo de ranking y medallas queda integrado en el frontend de TajamarAPP.

La implementación incorpora las clasificaciones de conductores y pasajeros y permite visualizar los logros personales de cada usuario, manteniendo las funcionalidades anteriores del perfil.
