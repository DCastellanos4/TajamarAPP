# 🏆 FE-H07: Ranking con Podio y Vitrina de Medallas

## 📌 Resumen de la Tarea
- **Responsable:** Harry Floresca
- **Estado:** ✅ Completada *(posición personal fuera del Top 10 opcional en backend)*
- **Objetivo:** Mostrar la clasificación de **RutaTech** en `/ranking` con selector `Conductores` / `Pasajeros`, podio estilo videojuego (Oro, Plata y Bronce), tabla con scroll e indicador del usuario autenticado cuando figura en el Top 10, e incorporar la vitrina de medallas (`GET /api/medallas/me`) dentro de la vista de lectura de `/perfil`.

### Archivos principales
| Archivo | Responsabilidad |
| :--- | :--- |
| `frontend/src/app/models/ranking.ts` | Tipos y DTOs (`RankingTipo`, `RankingItemDto`, `MedallaDto`) y diccionario `MEDALLA_DESCRIPCIONES`. |
| `frontend/src/app/services/service.ranking.ts` | Cliente HTTP (`providedIn: 'root'`) para `GET api/ranking/conductores`, `GET api/ranking/pasajeros` y `GET api/medallas/me` mediante `firstValueFrom`. |
| `frontend/src/app/components/ranking-component/` (`.ts` / `.html` / `.css` / `.spec.ts`) | Pantalla pública `/ranking` (`standalone: false`) con selector `?tipo=conductores\|pasajeros`, podio Oro/Plata/Bronce, avatares con fallback a iniciales, tabla con scroll e indicador del alumno autenticado dentro del Top 10. |
| `frontend/src/app/components/perfil-component/` (`.ts` / `.html` / `.spec.ts`) | Incorpora la **Vitrina de medallas** dentro de la vista de lectura (`perfilCompletado === true`), con recarga tras guardar el perfil. |
| `frontend/src/app/components/menu-component/menu-component.html` | Añade el enlace `Ranking` (`/ranking`) justo después de `Mi actividad`. |
| `frontend/src/app/app-module.ts` | Declara `RankingComponent` en `AppModule` (14 componentes). |
| `frontend/src/app/app-routing-module.ts` | Registra la ruta pública `{ path: 'ranking', component: RankingComponent }`. |

---

## 🏗️ Arquitectura, Componentes y Servicios

### 1. Modelos y descripciones (`models/ranking.ts`)
- **`RankingTipo`:** `'conductores' | 'pasajeros'`.
- **`RankingItemDto`:** `{ usuarioId: number; nombre: string; imagen: string | null; total: number }`.
- **`MedallaDto`:** `{ codigo: string; nombre: string; conseguida: boolean; progreso: number; objetivo: number; otorgadaUtc: string | null }`.
- **`MEDALLA_DESCRIPCIONES`:** mapa en frontend con el texto explicativo para cada código emitido por `Rankings.cs`:
  - `SALVADOR_EXAMENES`: rescatar a un compañero con una alerta SOS activa y completar el trayecto.
  - `PUNTUALIDAD_SUIZA`: recibir la etiqueta «Puntual» en 3 trayectos finalizados como conductor.
  - `COCHE_ESCOBA`: completar un trayecto con todas las plazas ocupadas promocionando a alguien desde la lista de espera.

### 2. Servicio `ServiceRanking` (`services/service.ranking.ts`)
- `providedIn: 'root'`, consume `environment.apiPropia` con `HttpClient` y `firstValueFrom`.
- Métodos: `getRankingConductores()`, `getRankingPasajeros()`, `getRanking(tipo)` y `getMisMedallas()`.
- No pasa `SKIP_TOKEN` explícito en los endpoints de ranking: ambos son públicos en backend, y `authInterceptor` adjunta el JWT solo si hay sesión iniciada.

### 3. Pantalla de clasificaciones (`RankingComponent` en `/ranking`)
```mermaid
flowchart TD
  A["Ruta /ranking?tipo=conductores|pasajeros"] --> B["Normaliza query param (default: conductores)"]
  B --> C["GET /api/ranking/{tipo} (control _requestId)"]
  C --> D{"Estado de respuesta"}
  D -- "Cargando" --> E["Skeleton de podio y filas"]
  D -- "Error" --> F["Tarjeta de error + Reintentar"]
  D -- "Array vacío" --> G["Estado vacío: Aún no hay clasificados"]
  D -- "Lista (TOP 10)" --> H["Podio 1º Oro · 2º Plata · 3º Bronce"]
  H --> I["Tabla con scroll y cabecera sticky"]
  I --> J{"¿logged() && usuarioId en TOP 10?"}
  J -- "Sí" --> K["Banner: Estás en el puesto nº X + badge Tú en podio/tabla"]
  J -- "No" --> L["Muestra ranking limpio sin inventar posición"]
```

- **Selector sincronizado con la URL:** `cambiarTipo()` actualiza `tipoActivo`, lanza la carga y sincroniza `?tipo=` con `replaceUrl: true` y `queryParamsHandling: 'merge'`.
- **Protección contra condiciones de carrera:** `_requestId` descarta respuestas antiguas si el usuario alterna rápidamente entre `Conductores` y `Pasajeros`.
- **Podio y tabla:** `topTres` extrae los índices `0..2` (mostrando huecos vacantes en escritorio si hay menos de 3 clasificados). La tabla limita su altura (`max-h-[420px]`) con scroll vertical y `thead` `sticky`.
- **Avatares con fallback:** `imageErrors` registra por `usuarioId` los fallos `(error)` y sustituye la imagen por las iniciales (`getIniciales()`).
- **Métricas pluralizadas:** `formatMetrica()` muestra `pasajero` / `pasajeros` en conductores y `viaje` / `viajes` en pasajeros.

### 4. Vitrina de medallas en `PerfilComponent`
Documentada también en [FE-H03](FE-H03_PERFIL_ONBOARDING.md). Se renderiza únicamente dentro del `@else` de lectura (`perfilCompletado === true`):
- **Conseguidas (`conseguida === true`):** tarjeta blanca de alto contraste (`bg-white border-black`), icono en caja negra (`bg-black text-white`), badge verde `Conseguida` (`bg-emerald-50 border-emerald-200 text-emerald-800`) y fecha formateada con `Intl.DateTimeFormat('es-ES')` (evita depender de `DatePipe` en Vitest).
- **Pendientes (`conseguida === false`):** tarjeta atenuada (`bg-[#f3f3f3]/55 border-neutral-200 opacity-75`), icono gris neutro, badge `Pendiente`, contador `progreso / objetivo` y barra de progreso negra (`bg-black`, `getMedallaProgresoPct()`).
- **Fallback para nuevos códigos:** cualquier código no contemplado recibe texto descriptivo e icono por defecto.

---

## 🌐 Endpoints y Contratos Consumidos

| Método | Ruta | Autenticación | Entrada / Salida | Gestión de errores |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `api/ranking/conductores` | `Público` *(sin `SKIP_TOKEN` explícito)* | **Out:** `RankingItemDto[]` (`TOP 10`) | Tarjeta de error con botón *Reintentar*. |
| `GET` | `api/ranking/pasajeros` | `Público` *(sin `SKIP_TOKEN` explícito)* | **Out:** `RankingItemDto[]` (`TOP 10`) | Tarjeta de error con botón *Reintentar*. |
| `GET` | `api/medallas/me` | `Bearer JWT` | **Out:** `MedallaDto[]` | Aviso inline con botón *Reintentar* sin bloquear el resto del perfil. |

> **Mejora opcional en backend (puestos `#11+`):** `Rankings.cs` devuelve actualmente únicamente `TOP (10)`. Si se desea mostrar `"Estás en el puesto nº 14"` para usuarios fuera del Top 10 sin romper el contrato actual, pueden añadirse dos endpoints autenticados (`GET /api/ranking/conductores/me` y `GET /api/ranking/pasajeros/me`) que devuelvan `{ posicion, total } | null` usando `ROW_NUMBER()`.

---

## 🎛️ Reglas de Negocio, Validaciones y Estados de UI
- **Sin posiciones inventadas:** si el usuario autenticado no figura en el `TOP (10)`, el frontend no muestra ningún puesto estimado.
- **Visibilidad de la vitrina de medallas:** actualmente se muestra a cualquier usuario con `perfilCompletado === true` (conductores y pasajeros). Si se quisiera ocultar a pasajeros sin coche, bastaría añadir `&& perfilData()?.perfilApp?.esConductor` en el `@if` del bloque.
- **Acceso desde el menú:** se añadió el `<li>` de `Ranking` tras `Mi actividad` en `menu-component.html`. *(Si la rama activa mantiene un bloque independiente para menú móvil, verificar que también incluya el enlace.)*
- **Estados cubiertos:**
  - `/ranking`: skeleton de podio y tabla, error con *Reintentar*, estado vacío (`Aún no hay clasificados`) y vista completa.
  - Vitrina en `/perfil`: skeleton de 3 tarjetas, error con *Reintentar*, estado vacío y rejilla de medallas con contador `X / Y conseguidas`.
- **Tests unitarios (Vitest):** `ranking-component.spec.ts` (`2` tests: render de podio + usuario en `#2` y cambio a `pasajeros`) y nuevo test de vitrina en `perfil-component.spec.ts` (mock de `ServiceRanking`).

---

## 🧪 Checklist de Verificación Manual

| Escenario | Acción / Entrada | Resultado esperado |
| :--- | :--- | :--- |
| Acceso público a `/ranking` | Entrar a `/ranking` sin sesión iniciada | Carga la clasificación de conductores sin redirigir a `/login`, sin banner personal ni badge `Tú`. |
| Cambio de pestaña y recarga | Pulsar **Pasajeros** y recargar (`F5`) | La URL cambia a `/ranking?tipo=pasajeros` y al recargar conserva la pestaña y la métrica `viajes`. |
| Podio con menos de 3 alumnos o avatar roto | Probar con 1-2 resultados o `imagen` inválida | Muestra huecos vacantes en escritorio (sin romper diseño) y sustituye imágenes fallidas por las iniciales. |
| Usuario logueado dentro del Top 10 | Entrar a `/ranking` con un usuario clasificado entre `#1` y `#10` | Aparece el banner `Estás en el puesto nº X`, el badge `Tú` y el resaltado indigo en podio/tabla. |
| Usuario logueado fuera del Top 10 | Entrar con un usuario sin presencia en el `TOP (10)` | Muestra el ranking limpio sin banner ni puesto inventado. |
| Vitrina de medallas en `/perfil` | Abrir `/perfil` con `perfilCompletado === true` | Conseguidas con borde negro, badge verde `Conseguida` y fecha; pendientes atenuadas con barra negra `progreso / objetivo`; contador `X / Y conseguidas`. |
| Fallo de red en ranking o medallas | Simular caída al llamar a `/api/ranking/*` o `/api/medallas/me` | Muestra error inline con botón **Reintentar**; si falla `/api/medallas/me`, el resto del perfil sigue visible. |
| Compilación y tests | Ejecutar `npx ng test --watch=false` y `npx ng build` en `frontend/` | Pasan `ranking-component.spec.ts` (`2`) y `perfil-component.spec.ts` (`7`); build sin errores. |