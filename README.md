# 🚗 Plataforma de Movilidad Compartida (Tajamar App)

Proyecto de aplicación de coche compartido (estilo BlaBlaCar) para la comunidad de Tajamar. Conecta a conductores y pasajeros tanto para trayectos habituales de clase como para eventos puntuales organizados en el centro.

- **Presentación del proyecto (GitHub Pages):** [https://dcastellanos4.github.io/TajamarAPP/](https://dcastellanos4.github.io/TajamarAPP/)

---

## 👥 Integrantes del Equipo
- **David (Back)** - Setup de arquitectura, Autenticación/Perfil extendido, Trayectos y Búsqueda.
- **Mario (Back)** - Módulo CRUD de Eventos, Asistencia, Reservas y Motor de Cola de Espera (FIFO).
- **Mónica (Front)** - Setup Angular, Autenticación/Onboarding, Módulo de Eventos y Panel de Actividad.
- **Harry (Front)** - Design System, Buscador de Trayectos, Publicar Trayecto y Cola de Espera UI.

---

## 📁 Estructura del Repositorio
```
tajamarAPP/
├── backend/               # Proyecto .NET 10 Web API + SQL Server
├── frontend/              # Proyecto Angular 18+ (Standalone Components)
├── docker-compose.yml     # Stack completo: SQL Server 2022 + db-init + API + Cloudflare Tunnel
└── docs/                  # Documentación técnica obligatoria (.md)
    ├── ARQUITECTURA_BACKEND.md # Arquitectura, capas, seguridad y modelo BBDD
    ├── CONTRATOS_API.md        # Especificación de endpoints y payloads JSON
    ├── swagger.json            # Contrato OpenAPI exportado para Frontend
    ├── KANBAN_TASKS.md         # Backlog detallado con criterios de aceptación
    ├── import-issues.ps1       # Script para importar todas las tareas a GitHub Issues
    └── back/                   # Documentación paso a paso por tarea backend
```

---

## 🐳 Despliegue Rápido con Docker (Local y VPS)

El repositorio incluye un [docker-compose.yml](docker-compose.yml) que levanta **SQL Server 2022**, inicializa la base de datos `AZURETAJAMAR` con los scripts de `backend/sql/` (`000-init-docker.sql`, `003-valoraciones-app.sql`, `004-mario-sprint2.sql`) y arranca la **API .NET 10** en el puerto `5050`.

### 1. En local (desarrollo / pruebas)
```bash
docker compose up -d --build
```
- **API:** `http://localhost:5050`
- **Swagger UI:** `http://localhost:5050/swagger`
- **SQL Server:** `localhost,1433` (usuario `sa`, base de datos `AZURETAJAMAR`; configurado en `backend/src/TajamarApp.API/appsettings.Development.json`).
- **Usuarios de prueba creados por defecto** (contraseña `12345`): `david.castellanos@tajamar365.com` (`ADMINISTRADOR`), `monica.carmena@tajamar365.com`, `harry.floresca@tajamar365.com`, `mario.mingorance@tajamar365.com`, `sara.ulgazi@tajamar365.com`.
- Para poblar 12 trayectos de demostración: inicia sesión como `david.castellanos@tajamar365.com` y llama a `POST /api/demo/seed`.

### 2. En VPS con Túnel de Cloudflare
En Cloudflare Zero Trust configura el Public Hostname del túnel apuntando al servicio interno `http://api:8080`, y levanta el stack con el perfil `tunnel`:
```bash
CLOUDFLARE_TUNNEL_TOKEN="tu_token_de_cloudflare" \
CORS_ORIGINS="https://tu-frontend.tudominio.com,http://localhost:4200" \
docker compose --profile tunnel up -d --build
```

Variables opcionales soportadas por `docker-compose.yml`:
- `SA_PASSWORD` (por defecto `Tajamar2026!`)
- `JWT_SECRET`
- `CORS_ORIGINS` (lista separada por comas, por defecto `http://localhost:4200`)
- `ASPNETCORE_ENVIRONMENT` (por defecto `Development` para mantener Swagger y `/api/demo/seed` disponibles en la demo)
- `CLOUDFLARE_TUNNEL_TOKEN` (necesario solo con `--profile tunnel`)

---

## ⚡ Inicio Rápido (Importar tareas a GitHub Projects)
1. Instala GitHub CLI si no lo tienes: `winget install --id GitHub.cli`
2. Autentica tu cuenta: `gh auth login`
3. Ejecuta desde este directorio:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\docs\import-issues.ps1
   ```
