using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TajamarApp.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddValoracionesApp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "VALORACIONES_APP",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TrayectoId = table.Column<int>(type: "int", nullable: false),
                    ConductorPerfilId = table.Column<int>(type: "int", nullable: false),
                    PasajeroUsuarioId = table.Column<int>(type: "int", nullable: false),
                    Puntuacion = table.Column<int>(type: "int", nullable: false),
                    Comentario = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Tags = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: true),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VALORACIONES_APP", x => x.Id);
                    table.CheckConstraint("CK_VALORACIONES_APP_Puntuacion", "Puntuacion BETWEEN 1 AND 5");
                    table.ForeignKey(
                        name: "FK_VALORACIONES_CONDUCTOR",
                        column: x => x.ConductorPerfilId,
                        principalTable: "PERFIL_APP",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_VALORACIONES_PASAJERO",
                        column: x => x.PasajeroUsuarioId,
                        principalTable: "USUARIOSTAJAMAR",
                        principalColumn: "IDUSUARIO",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_VALORACIONES_TRAYECTO",
                        column: x => x.TrayectoId,
                        principalTable: "TRAYECTOS",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_VALORACIONES_APP_ConductorPerfilId",
                table: "VALORACIONES_APP",
                column: "ConductorPerfilId");

            migrationBuilder.CreateIndex(
                name: "IX_VALORACIONES_APP_PasajeroUsuarioId",
                table: "VALORACIONES_APP",
                column: "PasajeroUsuarioId");

            migrationBuilder.CreateIndex(
                name: "UQ_Valoracion_Trayecto_Pasajero",
                table: "VALORACIONES_APP",
                columns: new[] { "TrayectoId", "PasajeroUsuarioId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "VALORACIONES_APP");
        }
    }
}
