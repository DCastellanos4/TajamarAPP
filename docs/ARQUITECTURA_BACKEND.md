# 🏗️ Arquitectura Técnica del Backend - Tajamar App

Este documento describe la arquitectura, patrones de diseño, modelo de datos y mecanismos de seguridad implementados en el backend de la plataforma de movilidad compartida **Tajamar App**, desarrollado con **.NET 10**, **C#**, **Entity Framework Core 10** y **Azure SQL Server**.

---

## 🏛️ 1. Arquitectura en Capas (Clean Architecture)

El backend sigue los principios de Clean Architecture y separación de responsabilidades, dividiendo el código en tres proyectos desacoplados organizados en `backend/src/`:

```
backend/
├── TajamarApp.slnx
└── src/
    ├── TajamarApp.Core/             # Núcleo de Dominio (Sin dependencias externas)
    │   ├── Domain/                  # Entidades de dominio avanzadas (ValoracionApp)
    │   ├── Entities/                # Entidades de base de datos
    │   ├── DTOs/                    # Data Transfer Objects agrupados por módulo
    │   │   ├── Auth/
    │   │   ├── Perfil/
    │   │   ├── Trayectos/           # CRUD, Filtros, Detalle, EstimacionCosteDto
    │   │   ├── Valoraciones/        # CrearValoracionDto, ResenaDto, ResumenResenasConductorDto
    │   │   ├── Notificaciones/      # NotificacionDto
    │   │   └── Common/
    │   └── Interfaces/              # Contratos de servicios, clientes e interfaces
    │       ├── IAuthService.cs, IJwtService.cs, ITrayectoService.cs, IReservaService.cs
    │       ├── IValoracionService.cs, ICalculadoraGastosService.cs
    │       ├── INotificacionService.cs
    │       └── INotificacionClient.cs
    │
    ├── TajamarApp.Infrastructure/   # Acceso a datos y lógica de infraestructura
    │   ├── Data/                    # DbContext y configuración Fluent API
    │   ├── Migrations/              # Migraciones de EF Core
    │   └── Services/                # Implementación de la lógica de negocio (ValoracionService, CalculadoraGastosService)
    │
    └── TajamarApp.API/              # Capa de presentación y servicios REST / WebSockets
        ├── Controllers/             # Controladores REST API (incluye ValoracionesController)
        ├── Features/                # Minimal API Route Groups (Events, Reservations)
        ├── Hubs/                    # Hubs de SignalR y Providers (NotificacionesHub, CustomUserIdProvider)
        ├── Services/                # Servicios API (NotificacionService con IHubContext)
        ├── Properties/              # launchSettings.json y perfiles
        └── Program.cs               # Pipeline HTTP, WebSockets, DI, CORS, JWT y Swagger
```

### 1.1. `TajamarApp.Core`
Es la capa central independiente de frameworks externos o librerías de persistencia.
- **`Entities/` y `Domain/`**:
  - Tablas oficiales de Tajamar: `UsuarioTajamar`, `CursoTajamar`, `CursoUsuarioTajamar`, `RolCharlaTajamar`.
  - Tablas de la aplicación: `PerfilApp`, `Trayecto`, `Evento`, `ReservaTrayecto`, `ListaEspera`, `ValoracionApp` (`VALORACIONES_APP`).
- **`DTOs/`**:
  - `Auth/`: `LoginRequestDto`, `LoginResponseDto`.
  - `Perfil/`: `PerfilDto`, `ActualizarPerfilDto`.
  - `Trayectos/`: `CrearTrayectoDto`, `EditarTrayectoDto`, `FiltroTrayectosDto`, `TrayectoDetalleDto`, `TrayectoResumenDto`, `ConductorResumenDto`, `PasajerosTrayectoDto`, `EstimacionCosteDto`.
  - `Valoraciones/`: `CrearValoracionDto`, `ResenaDto`, `ResumenResenasConductorDto`.
  - `Notificaciones/`: `NotificacionDto`.
  - `Common/`: `ResultadoPaginadoDto<T>`.
- **`Interfaces/`**:
  - `IAuthService`, `IJwtService`, `ITrayectoService`, `IReservaService`.
  - `IValoracionService`: Contrato para registro y consulta de reseñas y puntuación media de conductores.
  - `ICalculadoraGastosService`: Contrato para cálculo de consumo, reparto Bizum, ahorro y emisiones de CO2.
  - `INotificacionService`: Contrato de emisión de notificaciones desacoplado de la tecnología de transporte.
  - `INotificacionClient`: Contrato fuertemente tipado para los clientes del Hub de SignalR.

### 1.2. `TajamarApp.Infrastructure`
Implementa el acceso a datos y la interacción con Azure SQL Database.
- **`TajamarAppContext`**: Hereda de `DbContext`. Mapea tanto las tablas preexistentes del ecosistema Tajamar como las nuevas entidades de la aplicación (`VALORACIONES_APP`, `TRAYECTOS`, etc.) mediante Fluent API.
- **`Services/`**:
  - `AuthService`: Autenticación con verificación de contraseña hash contra `USUARIOSTAJAMAR` y detección de perfil completado (`PERFIL_APP`).
  - `JwtService`: Generación de tokens JWT Bearer firmados con clave simétrica `HMAC-SHA256`.
  - `TrayectoService`: Lógica CRUD, validaciones de conductor, capacidad de vehículo, estados, motor de búsqueda con filtros dinámicos, consulta de pasajeros, integración de estimación de costes e inyección de medias de valoración.
  - `ReservaService`: Gestión de reservas del pasajero y cancelación en cola FIFO.
  - `ValoracionService`: Gestión de reseñas, validación de reserva confirmada, control de duplicados y cálculo de estadísticas de estrellas.
  - `CalculadoraGastosService`: Algoritmo de distancias relativas a Tajamar, consumo de combustible, ahorro económico y CO2 evitado.

### 1.3. `TajamarApp.API`
Punto de entrada Web API y servidor de WebSockets en tiempo real.
- **Controllers**: Controladores REST API (`AuthController`, `PerfilController`, `TrayectosController`, `ValoracionesController`, `CursosController`, `UsuariosController`, `ReservasController`, `HealthController`).
- **Features**: Grupos de rutas Minimal API estandarizados (`Events`, `Reservations`) con transacciones optimizadas y concurrencia pesimista.
- **Hubs**: Hubs de comunicación bidireccional (`NotificacionesHub`) y mapeador de identificador de usuario (`CustomUserIdProvider`).
- **Services**: Servicios propios de la capa API como `NotificacionService` (que inyecta `IHubContext<NotificacionesHub, INotificacionClient>`).
- **Program.cs**: Configuración centralizada de:
  - Base de datos (`AddDbContext<TajamarAppContext>`).
  - Autenticación JWT Bearer con soporte para WebSockets (`JwtBearerEvents.OnMessageReceived` interceptando `?access_token=`).
  - SignalR con Hub fuertemente tipado y `IUserIdProvider` personalizado.
  - Swagger / OpenAPI con soporte para el botón `Authorize` (Bearer token) y URLs en minúsculas (`LowercaseUrls = true`).
  - CORS habilitado para el cliente Angular (`http://localhost:4200`).

---

## 🗄️ 2. Modelo de Datos y Persistencia

### 2.1. Conexión a Base de Datos
- **Servidor:** Azure SQL Server (`sqldavidc3597.database.windows.net`).
- **Base de Datos:** `AZURETAJAMAR`.
- **Autenticación:** SQL Authentication vía cadena de conexión protegida en `appsettings.json`.
- **Modo:** Resiliente (reintenta automáticamente ante pausas por inactividad de Azure SQL Serverless).

### 2.2. Diagrama Entidad-Relación y Tablas

```mermaid
erDiagram
    ROLESCHARLASTAJAMAR ||--o{ USUARIOSTAJAMAR : "IdRol"
    CURSOSTAJAMAR ||--o{ CURSOSUSUARIOSTAJAMAR : "IdCurso"
    USUARIOSTAJAMAR ||--o{ CURSOSUSUARIOSTAJAMAR : "IdUsuario"
    USUARIOSTAJAMAR ||--o| PERFIL_APP : "IdUsuarioTajamar"
    PERFIL_APP ||--o{ TRAYECTOS : "ConductorPerfilId"
    EVENTOS ||--o{ TRAYECTOS : "EventoId (Opcional)"
    TRAYECTOS ||--o{ RESERVAS_TRAYECTO : "TrayectoId"
    USUARIOSTAJAMAR ||--o{ RESERVAS_TRAYECTO : "PasajeroId"
    TRAYECTOS ||--o{ LISTA_ESPERA : "TrayectoId"
    USUARIOSTAJAMAR ||--o{ LISTA_ESPERA : "PasajeroId"
    TRAYECTOS ||--o{ VALORACIONES_APP : "TrayectoId"
    PERFIL_APP ||--o{ VALORACIONES_APP : "ConductorPerfilId"
    USUARIOSTAJAMAR ||--o{ VALORACIONES_APP : "PasajeroUsuarioId"

    USUARIOSTAJAMAR {
        int IDUSUARIO PK
        string NOMBRE
        string APELLIDOS
        string EMAIL
        string PASS
        int IDROL FK
        string IMAGEN
    }

    PERFIL_APP {
        int Id PK
        int IdUsuarioTajamar FK
        string Telefono
        string Bio
        bool EsConductor
        string MarcaCoche
        string ModeloCoche
        string ColorCoche
        string Matricula
        int PlazasCoche
        DateTime FechaRegistro
    }

    TRAYECTOS {
        int Id PK
        int ConductorPerfilId FK
        string Origen
        string Destino
        datetime FechaHoraSalida
        int PlazasTotales
        int PlazasDisponibles
        string TipoTrayecto
        string Modalidad
        string DiasSemana
        string Turno
        string Estado
        int EventoId FK
        datetime FechaCreacion
    }

    EVENTOS {
        int Id PK
        string Titulo
        string Descripcion
        datetime FechaHora
        string Ubicacion
        string Ponente
        string Imagen
        bool Activo
    }

    VALORACIONES_APP {
        int Id PK
        int TrayectoId FK
        int ConductorPerfilId FK
        int PasajeroUsuarioId FK
        int Puntuacion
        string Comentario
        string Tags
        datetime FechaCreacion
    }
```

---

## 🔐 3. Seguridad y Autenticación

### 3.1. Algoritmo de Verificación de Contraseñas
Tajamar almacena las contraseñas como un hash SHA-256 codificado en Base64.
La verificación en `AuthService` se realiza mediante:

$$\text{Hash} = \text{Base64}(\text{SHA256}(\text{Encoding.Unicode.GetBytes}(\text{password})))$$

*Ejemplo de verificación:* La contraseña por defecto de los 29 alumnos y profesores de prueba es `12345`, cuyo hash resultante es exactamente `OFi9W3uf5kGsaxyTqF1ZFQ==`.

### 3.2. Formato del Token JWT
Al iniciar sesión exitosamente en `POST /api/auth/login`, el servidor devuelve un token firmado con los siguientes Claims estándar:
- `ClaimTypes.NameIdentifier`: `IdUsuario` (entero).
- `idUsuarioTajamar`: `IdUsuario` (entero, compatibilidad cruzada de módulos).
- `ClaimTypes.Email`: Correo institucional (`@tajamar365.com`).
- `ClaimTypes.Name`: Nombre completo del usuario.
- `ClaimTypes.Role`: Rol del usuario en Tajamar (`Alumno`, `Profesor`, etc.).

### 3.3. Flags de Control de Acceso
- `perfilCompletado`: Indica si el usuario ya ha rellenado su ficha en `PERFIL_APP`. Si es `false`, el cliente de Angular redirige al flujo de onboarding.
- `esConductor`: Determina si el usuario tiene permiso para crear trayectos en `POST /api/trayectos`.

---

## ⚙️ 4. Inyección de Dependencias y Ciclo de Vida

En `Program.cs`, los servicios están registrados con ciclo de vida **Scoped** (`AddScoped`), garantizando que cada petición HTTP tenga su propia instancia aislada compartiendo el mismo contexto transaccional de base de datos:

| Servicio / Contrato | Implementación | Ciclo de Vida | Propósito |
| :--- | :--- | :--- | :--- |
| `TajamarAppContext` | `TajamarAppContext` | Scoped | Contexto EF Core y persistencia en Azure SQL |
| `IJwtService` | `JwtService` | Scoped | Generación y firma de tokens JWT |
| `IAuthService` | `AuthService` | Scoped | Validación de credenciales y perfiles |
| `IPerfilService` | `PerfilService` | Scoped | Lógica de negocio de perfiles extendidos de conductor y pasajero |
| `ITrayectoService` | `TrayectoService` | Scoped | Lógica CRUD, filtrado dinámico, gestión de pasajeros y avisos de cancelación |
| `IReservaService` | `ReservaService` | Scoped | Consultas de reservas del usuario y bajas de lista de espera FIFO |
| `INotificacionService` | `NotificacionService` | Scoped | Emisión de notificaciones push en tiempo real hacia el Hub de SignalR |
| `IValoracionService` | `ValoracionService` | Scoped | Lógica de valoraciones, verificación de pasajero confirmado, anti-duplicados y cálculo de medias |
| `ICalculadoraGastosService` | `CalculadoraGastosService` | Scoped | Algoritmo de consumo (6.5 L/100km, 1.55 €/L), reparto equitativo Bizum, ahorro taxi y CO2 |
| `IUserIdProvider` | `CustomUserIdProvider` | Singleton | Mapeo de identidad en WebSockets extrayendo el claim `idUsuarioTajamar` |
| `Database` | `Database` | Singleton | Helper de concurrencia y transacciones ADO.NET para reservas |
| `TimeProvider` | `TimeProvider.System` | Singleton | Abstracción de reloj para pruebas y cálculo de fechas |

---

## 🚀 5. Reglas de Negocio Implementadas

1. **Restricción de Publicación:** Solo los usuarios que hayan marcado `EsConductor == true` en su `PerfilApp` pueden dar de alta trayectos.
2. **Control de Capacidad del Vehículo:** Un conductor con un coche de 4 plazas (`PlazasCoche: 4`) no puede ofertar 5 o más plazas (`PlazasTotales <= PlazasCoche`).
3. **Control de Edición de Plazas:** Al modificar un trayecto, el nuevo cupo de `PlazasTotales` no puede ser inferior a las plazas que ya han sido reservadas por otros alumnos.
4. **Autoría y Propietario:** Únicamente el conductor que creó el trayecto puede editarlo (`PUT`) o cancelarlo (`DELETE`).
5. **Búsqueda Eficiente:** El buscador aplica `AsNoTracking()` para minimizar la huella de memoria y realiza un `CountAsync()` antes de paginar con `.Skip()` y `.Take()`.
6. **Bloqueo Concurrente Anti-Carreras:** En `POST /api/trayectos/{id}/reservar`, la fila se bloquea con `WITH (UPDLOCK, HOLDLOCK)`. Si se agota la última plaza, el estado cambia automáticamente a `Completo` y las solicitudes posteriores reciben `409 PLAZAS_AGOTADAS` invitando a la cola.
7. **Motor de Cola FIFO y Auto-Promoción:** Cuando un pasajero cancela su reserva (`DELETE /api/reservas/{id}`), el sistema examina `COLA_ESPERA`. El primer alumno según FIFO se promociona inmediatamente a reserva `Confirmada` y se reasignan las posiciones de los demás.
8. **Reputación y Feedback Verificado (BE-D09):** Solo los pasajeros que hayan completado un viaje con reserva confirmada pueden valorar al conductor de 1 a 5 estrellas y añadir tags. Se bloquea la autovaloración del conductor y se impone restricción de valoración única por trayecto (`UQ_Valoracion_Trayecto_Pasajero`).
9. **Cálculo Transparente de Gastos y Sostenibilidad (BE-D10):** Estimación automática de combustible basada en la matriz de distancias relativas al Campus Tajamar, reparto equitativo entre conductor y ocupantes `(PlazasOcupadas + 1)`, concepto Bizum con fecha y métricas de ahorro económico y reducción de emisiones de CO2 (120 g/km por plaza compartida).

---

## 📡 6. Comunicación en Tiempo Real (SignalR)

Para eliminar la sobrecarga de consultas recurrentes (polling) y ofrecer una experiencia reactiva instantánea a pasajeros y conductores, el backend implementa una capa de comunicación basada en **WebSockets** mediante **ASP.NET Core SignalR**:

### 6.1. Hub Fuertemente Tipado (`Hub<INotificacionClient>`)
En lugar de invocar cadenas mágicas de métodos, el Hub `NotificacionesHub` hereda de `Hub<INotificacionClient>`. Esto garantiza seguridad en tiempo de compilación para todos los eventos del cliente:
- `RecibirNotificacion(NotificacionDto)`
- `NuevaReserva(NotificacionDto)`
- `PromocionCola(NotificacionDto)`
- `TrayectoCancelado(NotificacionDto)`

### 6.2. Mapeo de Identidad con `CustomUserIdProvider`
Dado que el identificador relacional del alumno en `USUARIOSTAJAMAR` viaja en el claim personalizado `idUsuarioTajamar`, se implementó un `IUserIdProvider` que prioriza este claim sobre el estándar `NameIdentifier`. Esto permite que el servicio emisor invoque directamente:
```csharp
_hubContext.Clients.User(idUsuario.ToString()).NuevaReserva(notificacion);
```
impactando de forma unívoca a todas las pestañas o dispositivos abiertos por dicho alumno.

### 6.3. Autenticación JWT en Handshake WebSocket
Los navegadores web no permiten configurar cabeceras HTTP personalizadas al instanciar un WebSocket (`new WebSocket(...)`). Por ello, se configuró el middleware de autenticación (`JwtBearerEvents.OnMessageReceived`) para interceptar el token JWT pasado como query parameter:
```csharp
var accessToken = context.Request.Query["access_token"];
var path = context.HttpContext.Request.Path;
if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
{
    context.Token = accessToken;
}
```
Esto habilita la protección del Hub con el atributo estándar `[Authorize]`, rechazando con `401 Unauthorized` cualquier intento de conexión anónima o con token expirado.

### 6.4. Servicio Orquestador `INotificacionService`
La lógica de negocio de la aplicación (en `Features/Reservations/Reservations.cs` y `Services/TrayectoService.cs`) nunca interactúa directamente con WebSockets ni con sockets de bajo nivel. En su lugar, inyecta `INotificacionService`:
- Desacopla completamente el dominio de los detalles de transporte.
- Centraliza la construcción del DTO enriquecido `NotificacionDto` con sus metadatos (`trayectoId`, `origen`, `destino`, `nombrePasajero`).
- Emite en paralelo (`Task.WhenAll`) hacia el canal específico y hacia el canal general `RecibirNotificacion`.
- Facilita la creación de mocks en pruebas unitarias e integración continua.

---

## 🌟 7. Reputación, Valoraciones y Sostenibilidad (Sprint 2)

Durante la fase final de consolidación de Sprint 2, se incorporaron dos nuevos módulos estratégicos desacoplados en la solución:

### 7.1. Sistema de Valoraciones y Reseñas (BE-D09)
Provee un mecanismo transparente de reputación entre pares escolares mediante la entidad `VALORACIONES_APP` y el servicio `ValoracionService`.
- **Control de Acceso Auditado:** Se garantiza mediante comprobación en `RESERVAS_TRAYECTO` que solo aquellos usuarios con plaza `Confirmada` puedan emitir valoraciones.
- **Seguridad e Integridad:** Bloqueo de autovaloración del conductor y clave única `UQ_Valoracion_Trayecto_Pasajero` contra duplicidades.
- **Rendimiento Frontend:** Los endpoints `GET /api/trayectos` y `GET /api/trayectos/{id}` agregan de forma precalculada `conductorPuntuacionMedia` y `conductorTotalResenas`, evitando sobrecarga de peticiones secundarias en el feed de búsqueda.
- Documento técnico específico: [BE-D09: Módulo de Valoraciones, Puntuación Media y Reseñas](back/BE-D09_VALORACIONES.md).

### 7.2. Calculadora Automática de Costes y Sostenibilidad (BE-D10)
Permite a la comunidad de Tajamar compartir gastos de viaje de manera justa y cuantificar el impacto ecológico mediante `CalculadoraGastosService`.
- **Algoritmo de Consumo y Reparto:** Basado en consumo medio de $6.5\text{ L/100km}$ y precio de $1.55\text{ €/L}$, divide el gasto total entre el total de ocupantes (`PlazasOcupadas + 1`).
- **Integración Bizum:** Formatea el concepto automático (`"TajamarApp [Origen] - [Fecha]"`) y expone el teléfono del conductor para agilizar pagos inmediatos.
- **Métricas Verdes y Ahorro Colectivo:** Cuantifica la reducción de emisiones ($120\text{ g CO}_2/\text{km}$ por plaza compartida) y el ahorro frente a la tarifa de taxi de Madrid ($4.00\text{ €} + 1.25\text{ €/km}$).
- Documento técnico específico: [BE-D10: Calculadora Automática de Coste de Combustible, Bizum y Ahorro](back/BE-D10_CALCULADORA_COSTE.md).

### 7.3. Ciclo de Vida, Alertas S.O.S., Rankings y Seeder Demo (BE-M06 a BE-M09)
- **Ciclo de Vida (`TrayectoLifeCycleBackgroundService`):** `BackgroundService` registrado como `IHostedService` con `PeriodicTimer` configurable (`TrayectoLifeCycle:IntervaloMinutos`, 5 min por defecto). Marca como `Finalizado` los trayectos `Activo`/`Completo` pasados y desactiva (`Activo = 0`) los eventos caducados.
- **Alertas S.O.S. (`Features/Alerts/Alerts.cs`):** Permite crear alertas por zona/hora límite, consultar alertas compatibles con trayectos propios del conductor y rescatar atómicamente al alumno (`UPDLOCK, HOLDLOCK`) emitiendo `NotificarPlazasActualizadasAsync`.
- **Rankings y Medallas (`Features/Rankings/Rankings.cs`):** Clasificación de conductores (mensual, zona horaria `Europe/Madrid`) y pasajeros sobre trayectos `Finalizado` reales (`ClaveDemo IS NULL`), más adjudicación automática de medallas (`SALVADOR_EXAMENES`, `PUNTUALIDAD_SUIZA`, `COCHE_ESCOBA`).
- **Seeder Demo (`Features/Demo/DemoSeed.cs`):** Endpoint `POST /api/demo/seed` habilitado únicamente en `Development` bajo política `DemoAdmin` e idempotente mediante `sys.sp_getapplock` y `TRAYECTOS.ClaveDemo`.
- **Migración SQL asociada:** [backend/sql/004-mario-sprint2.sql](../backend/sql/004-mario-sprint2.sql).

---

## 🐳 8. Despliegue con Docker y Túnel de Cloudflare

Para desarrollo local y presentación en VPS sin depender de cuotas externas, la solución incluye [backend/Dockerfile](../backend/Dockerfile) y [docker-compose.yml](../docker-compose.yml):
- **Servicios:** `sqlserver` (`mcr.microsoft.com/mssql/server:2022-latest`, puerto `1433`, volumen `sql_data`), `db-init` (ejecuta `000-init-docker.sql`, `003-valoraciones-app.sql` y `004-mario-sprint2.sql` con `sqlcmd -b -I`), `api` (build multi-stage `.NET 10` en puerto `5050:8080`) y `cloudflared` (perfil `tunnel`, enruta tráfico externo a `http://api:8080`).
- **Configuración por entorno:** `appsettings.Development.json` apunta al SQL Server local de Docker (`localhost,1433`), mientras que en Compose el contenedor `api` recibe `ConnectionStrings__AzureSqlServer` hacia `sqlserver,1433` y `Cors__AllowedOrigins` vía `CORS_ORIGINS`.
