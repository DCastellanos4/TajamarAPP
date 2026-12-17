import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, ViewChild, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Usuario } from '../../models/usuario';
import { ServiceLogin } from '../../services/service.login';
import { ToastService } from '../../services/service.toast';

@Component({
  selector: 'app-login-component',
  standalone: false,
  styleUrl: './login-component.css',
  templateUrl: './login-component.html',
})
export class LoginComponent {
  @ViewChild('cajaUsuario') cajaUser!: ElementRef<HTMLInputElement>;
  @ViewChild('cajaContrasena') cajaContrasena!: ElementRef<HTMLInputElement>;

  public mensaje = signal('');
  public showPassword = signal(false);
  public isLoading = signal(false);

  constructor(
    private _service: ServiceLogin,
    private _router: Router,
    private _route: ActivatedRoute,
    private _toast: ToastService
  ) {}

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  async logIn(): Promise<void> {
    if (this.isLoading()) {
      return;
    }

    const usuario = this.cajaUser.nativeElement.value.trim();
    const contrasena = this.cajaContrasena.nativeElement.value;

    if (!usuario || !contrasena) {
      const warningMsg = 'Introduce tu usuario y contraseña para continuar.';
      this.mensaje.set(warningMsg);
      this._toast.warning(warningMsg, 'Campos incompletos');
      return;
    }

    this.mensaje.set('');
    this.isLoading.set(true);

    try {
      const response = await this._service.logIn(
        new Usuario(usuario, contrasena)
      );

      if (!response?.token) {
        const tokenError = 'No se recibió un token válido del servidor.';
        this.mensaje.set(tokenError);
        this._toast.error(tokenError, 'Error de acceso');
        return;
      }

      this._toast.success(
        'Has iniciado sesión correctamente.',
        '¡Bienvenido/a!'
      );

      // Si todavía no ha completado su perfil,
      // debe hacerlo antes de acceder al resto de secciones.
      if (!response.perfilCompletado) {
        await this._router.navigate(['/perfil']);
        return;
      }

      // Si ya tiene el perfil completo, recuperamos
      // la página a la que quería acceder inicialmente.
      const returnUrl =
        this._route.snapshot.queryParamMap.get('returnUrl') || '/';

      await this._router.navigateByUrl(returnUrl);

    } catch (error: unknown) {
      const errorMsg = this.extractErrorMessage(error);
      this.mensaje.set(errorMsg);
      this._toast.error(errorMsg, 'Error al iniciar sesión');

    } finally {
      this.isLoading.set(false);
    }
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }

      if (error.error && typeof error.error === 'object') {
        const body = error.error as Record<string, unknown>;

        const serverMsg =
          body['mensaje'] ??
          body['message'] ??
          body['title'] ??
          body['detail'];

        if (typeof serverMsg === 'string' && serverMsg.trim()) {
          return serverMsg;
        }
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Comprueba que la API esté activa.';
      }

      if (error.status === 401) {
        return 'Credenciales incorrectas. Revisa tu usuario y contraseña.';
      }

      if (error.status === 400) {
        return 'Los datos introducidos no son válidos.';
      }
    }

    return 'Ha ocurrido un error al iniciar sesión. Inténtalo de nuevo.';
  }
}