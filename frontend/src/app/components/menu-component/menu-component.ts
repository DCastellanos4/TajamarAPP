import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ServiceAuth } from '../../services/service.auth';
import { NotificacionesService } from '../../services/notificaciones';

@Component({
  selector: 'app-menu-component',
  standalone: false,
  styleUrl: './menu-component.css',
  templateUrl: './menu-component.html',
})
export class MenuComponent {

  private _serviceAuth: ServiceAuth = inject(ServiceAuth);
  private _notificaciones: NotificacionesService = inject(NotificacionesService);

  public logged = this._serviceAuth.logged;
  public usuario = this._serviceAuth.currentUser;
  public imageError = false;

  // Última alerta SOS recibida mediante SignalR.
  public alertaSos = this._notificaciones.alertaSos;

  // Control de apertura y cierre del modal S.O.S.
  public mostrarModalSos = false;

  constructor(
    private _router: Router
  ) {}

  abrirModalSos(): void {
    this.mostrarModalSos = true;
  }

  cerrarModalSos(): void {
    this.mostrarModalSos = false;
  }

  // Cierra el aviso de notificación.
  cerrarAvisoSos(): void {
    this._notificaciones.alertaSos.set(null);
  }

  // Abre el apartado de alertas SOS.
  verAlertasSos(): void {
    this.cerrarAvisoSos();
    void this._router.navigate(['/alertas-sos']);
  }

  logOut(): void {
    this.imageError = false;
    this._serviceAuth.logOut();
    this._router.navigate(['/login']);
  }
}