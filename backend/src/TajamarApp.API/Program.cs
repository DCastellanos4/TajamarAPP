using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using TajamarApp.API.Auth;
using TajamarApp.API.Features.Alerts;
using TajamarApp.API.Features.Demo;
using TajamarApp.API.Features.Rankings;
using TajamarApp.API.Features.Events;
using TajamarApp.API.Features.Reservations;
using TajamarApp.API.Hubs;
using TajamarApp.API.Infrastructure;
using TajamarApp.API.Services;
using TajamarApp.Core.Interfaces;
using TajamarApp.Infrastructure.Data;
using TajamarApp.Infrastructure.Services;

await TajamarApplication.Build(args).RunAsync();

public static class TajamarApplication
{
    public static WebApplication Build(string[] args, Action<WebApplicationBuilder>? configure = null)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            Args = args,
            ApplicationName = typeof(TajamarApplication).Assembly.GetName().Name
        });
        configure?.Invoke(builder);

        // 1. Cadena de conexión y DbContext (Azure SQL Server)
        var connectionString = builder.Configuration.GetConnectionString(Database.ConnectionName)
            ?? throw new InvalidOperationException($"Configura ConnectionStrings:{Database.ConnectionName}.");

        builder.Services.AddDbContext<TajamarAppContext>(options =>
            options.UseSqlServer(connectionString, sqlOptions =>
            {
                sqlOptions.EnableRetryOnFailure(
                    maxRetryCount: 5,
                    maxRetryDelay: TimeSpan.FromSeconds(30),
                    errorNumbersToAdd: null);
            }));

        // 2. Servicios de Utilidad e Infraestructura
        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddSingleton<Database>();
        builder.Services.AddHostedService<TrayectoLifeCycleBackgroundService>();
        builder.Services.AddProblemDetails();

        // 3. Inyección de Dependencias de Servicios de Negocio
        builder.Services.AddScoped<IJwtService, JwtService>();
        builder.Services.AddScoped<IAuthService, AuthService>();
        builder.Services.AddScoped<IPerfilService, PerfilService>();
        builder.Services.AddScoped<ITrayectoService, TrayectoService>();
        builder.Services.AddScoped<IReservaService, ReservaService>();
        builder.Services.AddScoped<INotificacionService, NotificacionService>();
        builder.Services.AddScoped<IValoracionService, ValoracionService>();
        builder.Services.AddScoped<ICalculadoraGastosService, CalculadoraGastosService>();

        // 3.1. SignalR y Mapeo de Usuario
        builder.Services.AddSignalR();
        builder.Services.AddSingleton<IUserIdProvider, CustomUserIdProvider>();

        // 4. Autenticación JWT Bearer
        var jwtSecret = builder.Configuration["JwtSettings:Secret"] 
            ?? builder.Configuration["Jwt:SigningKey"]
            ?? throw new InvalidOperationException("Clave JWT no configurada (JwtSettings:Secret o Jwt:SigningKey).");
        var jwtIssuer = builder.Configuration["JwtSettings:Issuer"] 
            ?? builder.Configuration["Jwt:Issuer"] 
            ?? "TajamarAppAPI";
        var jwtAudience = builder.Configuration["JwtSettings:Audience"] 
            ?? builder.Configuration["Jwt:Audience"] 
            ?? "TajamarAppClients";

        builder.Services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtIssuer,
                ValidAudience = jwtAudience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                ClockSkew = TimeSpan.Zero
            };

            // Soporte para autenticación JWT en WebSockets de SignalR
            options.Events = new JwtBearerEvents
            {
                OnMessageReceived = context =>
                {
                    var accessToken = context.Request.Query["access_token"];
                    var path = context.HttpContext.Request.Path;
                    if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                    {
                        context.Token = accessToken;
                    }
                    return Task.CompletedTask;
                }
            };
        });

        // 5. Políticas de Autorización
        builder.Services.AddAuthorization(options =>
        {
            options.AddPolicy("DemoAdmin", policy => policy.RequireAssertion(ctx => TeamJwt.IsAdmin(ctx.User)));
            options.AddPolicy("GestionEventos", policy =>
                policy.RequireAssertion(ctx => TeamJwt.CanManageEvents(ctx.User)));
        });

        // 6. Controladores y Enrutamiento (URLs en minúsculas estándar para frontend)
        builder.Services.AddControllers();
        builder.Services.Configure<RouteOptions>(options =>
        {
            options.LowercaseUrls = true;
        });

        // 7. CORS para Angular
        var corsOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? "http://localhost:4200")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        builder.Services.AddCors(options =>
        {
            options.AddPolicy("AllowAngular", policy =>
            {
                policy.WithOrigins(corsOrigins)
                      .AllowAnyHeader()
                      .AllowAnyMethod()
                      .AllowCredentials();
            });
        });

        // 8. Swagger / OpenAPI con soporte para Token Bearer
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen(options =>
        {
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Description = "Autenticación JWT. Introduce 'Bearer {token}'",
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Scheme = "Bearer",
                BearerFormat = "JWT"
            });

            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecuritySchemeReference("Bearer", document),
                    new List<string>()
                }
            });
        });

        var app = builder.Build();

        // 9. Pipeline HTTP
        app.UseExceptionHandler();
        app.UseStatusCodePages();

        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
            app.MapPost("/api/demo/seed", DemoSeed.Run).RequireAuthorization("DemoAdmin").WithTags("Demo");
        }

        app.UseCors("AllowAngular");
        app.UseAuthentication();
        app.UseAuthorization();

        // Mapeo de Controladores, Minimal API y SignalR Hubs
        app.MapControllers();
        var publicApi = app.MapGroup("/api");
        publicApi.MapEvents();
        publicApi.MapRankings();
        var authenticatedApi = app.MapGroup("/api").RequireAuthorization();
        authenticatedApi.MapReservations();
        authenticatedApi.MapAlerts();
        app.MapHub<NotificacionesHub>("/hubs/notificaciones");

        return app;
    }
}
