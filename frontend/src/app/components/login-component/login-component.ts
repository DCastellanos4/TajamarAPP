import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, ViewChild, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from 'ngx-yet-another-toast-library';
import { Usuario } from '../../models/usuario';
import { ServiceLogin } from '../../services/service.login';

@Component({
  selector: 'app-login-component',
  standalone: false,
  styleUrl: './login-component.css',
  templateUrl: './login-component.html',
})
export class LoginComponent {
  @ViewChild('cajaUsuario') cajaUser!: ElementRef<HTMLInputElement>;
  @ViewChild('cajaContraseña') cajaContraseña!: ElementRef<HTMLInputElement>;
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
    const contraseña = this.cajaContraseña.nativeElement.value;

    if (!usuario || !contraseña) {
      const warningMsg = 'Introduce tu usuario y contraseña para continuar.';
      this.mensaje.set(warningMsg);
      this._toast.warning(warningMsg, 'Campos incompletos');
      return;
    }

    this.mensaje.set('');
    this.isLoading.set(true);

    try {
      const response = await this._service.logIn(new Usuario(usuario, contraseña));
      if (!response?.token) {
        const tokenErr = 'No se recibió un token válido del servidor.';
        this.mensaje.set(tokenErr);
        this._toast.error(tokenErr, 'Error de acceso');
        return;
      }

      const nombre = response.usuario?.nombre ?? usuario;
      this._toast.success(`Bienvenido/a, ${nombre}`, 'Sesión iniciada');

      const returnUrl = this._route.snapshot.queryParamMap.get('returnUrl') || '/';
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
        const serverMsg = body['mensaje'] ?? body['message'] ?? body['title'] ?? body['detail'];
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
