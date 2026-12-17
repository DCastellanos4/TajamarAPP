import { Component, ElementRef, HostListener, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';

import { ServiceAuth } from '../../services/service.auth';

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

  readonly menuAbierto = signal(false);
  readonly perfilCompletado = this._serviceAuth.perfilCompletado;
  @ViewChild('botonMenu') botonMenu?: ElementRef<HTMLButtonElement>;

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.menuAbierto()) {
      this.menuAbierto.set(false);
      this.botonMenu?.nativeElement.focus();
    }
  }

  public mostrarModalSos = false;

  constructor(
    private _router: Router
  ) {
    this._router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) this.menuAbierto.set(false);
    });
  }

  abrirModalSos(): void {
    this.menuAbierto.set(false);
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