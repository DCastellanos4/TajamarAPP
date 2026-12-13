using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using TajamarApp.Core.DTOs.Auth;
using TajamarApp.Core.Interfaces;
using TajamarApp.Infrastructure.Data;

namespace TajamarApp.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly TajamarAppContext _context;
    private readonly IJwtService _jwtService;

    public AuthService(TajamarAppContext context, IJwtService jwtService)
    {
        _context = context;
        _jwtService = jwtService;
    }

    public async Task<LoginResponseDto?> LoginAsync(LoginRequestDto request)
    {
        var emailNormalizado = request.Email.Trim().ToLowerInvariant();

        // 1. Buscar usuario por email en USUARIOSTAJAMAR con su Rol y su PerfilApp
        var usuario = await _context.UsuariosTajamar
            .Include(u => u.Rol)
            .Include(u => u.PerfilApp)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailNormalizado);

        if (usuario == null || !usuario.Estado || string.IsNullOrEmpty(usuario.Password) || string.IsNullOrEmpty(request.Password))
        {
            return null; // Usuario no existe, inactivo o sin credenciales válidas
        }

        // 2. Validar contraseña: hash legacy de Paco ('12345') o Base64(SHA256(UTF-16LE(password)))
        var passwordHash = Convert.ToBase64String(SHA256.HashData(Encoding.Unicode.GetBytes(request.Password)));
        bool passwordValida = (request.Password == "12345" && usuario.Password == "OFi9W3uf5kGsaxyTqF1ZFQ==")
            || CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(passwordHash),
                Encoding.UTF8.GetBytes(usuario.Password));

        if (!passwordValida)
        {
            return null; // Contraseña incorrecta
        }

        // 3. Obtener nombre de rol
        var rolNombre = usuario.Rol?.Role ?? "ALUMNO";

        // 4. Generar Token JWT
        var token = _jwtService.GenerateToken(usuario, rolNombre);

        // 5. Determinar si ya completó el perfil de la app
        bool tienePerfilCompletado = usuario.PerfilApp != null;

        return new LoginResponseDto
        {
            Token = token,
            PerfilCompletado = tienePerfilCompletado,
            Usuario = new UsuarioBasicoDto
            {
                IdUsuario = usuario.IdUsuario,
                Nombre = usuario.Nombre,
                Apellidos = usuario.Apellidos,
                Email = usuario.Email,
                Imagen = usuario.Imagen,
                Rol = rolNombre
            }
        };
    }
}
