# 🛠️ Backend - Tajamar App (.NET 8/9 Web API)

## 📌 Responsables
- **David (Back)**
- **Mario (Back)**

## 🛠️ Tecnologías
- **Framework:** .NET 10 Web API
- **ORM / Datos:** Entity Framework Core + `Microsoft.Data.SqlClient`
- **Base de Datos:** SQL Server 2022 (Docker local/VPS) / Azure SQL Server
- **Autenticación:** JWT + compatibilidad con hash legacy de Tajamar (`12345`)
- **Documentación:** Swagger / OpenAPI + Markdown

## 🐳 Levantar con Docker
Desde la raíz del repositorio (`TajamarAPP/`):
```bash
docker compose up -d --build
```
- Levanta `sqlserver` (`1433`), ejecuta `db-init` (`sql/000-init-docker.sql`, `003-valoraciones-app.sql`, `004-mario-sprint2.sql`) y expone la API en `http://localhost:5050` (`/swagger`).
- En `appsettings.Development.json`, `ConnectionStrings:AzureSqlServer` apunta a `Server=localhost,1433;Initial Catalog=AZURETAJAMAR;...` para poder ejecutar también `dotnet run` en local contra el contenedor SQL Server.
- Para desplegar en VPS con Cloudflare Tunnel (`http://api:8080`), usa `docker compose --profile tunnel up -d --build` con `CLOUDFLARE_TUNNEL_TOKEN` y `CORS_ORIGINS`.

## 📁 Estructura Recomendada
```
backend/
├── src/
│   ├── TajamarApp.API/            # Controladores, Program.cs, Middleware
│   ├── TajamarApp.Core/           # Entidades de dominio, Interfaces, DTOs
│   └── TajamarApp.Infrastructure/ # DbContext, Repositorios, Migraciones EF Core
└── tests/
    └── TajamarApp.Tests/          # Pruebas unitarias y de integración
```

Consulta el backlog completo de tareas en [docs/KANBAN_TASKS.md](../docs/KANBAN_TASKS.md) y los scripts SQL incrementales en `backend/sql/` (incluyendo `004-mario-sprint2.sql` para Alertas S.O.S., Medallas y Ciclo de Vida).
