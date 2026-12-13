import { Component, inject } from '@angular/core';
import { ServiceAuth } from '../../services/service.auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-menu-component',
  standalone: false,
  styleUrl: './menu-component.css',
  templateUrl: './menu-component.html',
})
export class MenuComponent {

  private _serviceAuth: ServiceAuth = inject(ServiceAuth);

  public logged = this._serviceAuth.logged;
  public usuario = this._serviceAuth.currentUser;
  public imageError = false;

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

  logOut(): void {
    this.imageError = false;
    this._serviceAuth.logOut();
    this._router.navigate(['/login']);
  }
}