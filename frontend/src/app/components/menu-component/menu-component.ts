import { ChangeDetectorRef, Component, inject, Inject } from '@angular/core';
import { ServiceAuth } from '../../services/service.auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-menu-component',
  standalone: false,
  styleUrl: './menu-component.css',
  templateUrl: './menu-component.html',
})
export class MenuComponent {
  private _serviceAuth: ServiceAuth =
    inject(ServiceAuth)
  public logged = this._serviceAuth.logged
  public usuario = this._serviceAuth.currentUser
  public perfilCompletado = this._serviceAuth.perfilCompletado
  public imageError = false

  constructor(
    private _cdr: ChangeDetectorRef,
    private _router: Router
  ){}


  logOut(): void {
    this.imageError = false
    this._serviceAuth.logOut();
    this._router.navigate(['/login']);
  }
}
