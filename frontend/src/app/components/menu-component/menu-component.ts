import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ServiceAuth } from '../../services/service.auth';

@Component({
  selector: 'app-menu-component',
  standalone: false,
  styleUrl: './menu-component.css',
  templateUrl: './menu-component.html',
})
export class MenuComponent {
  private readonly _serviceAuth = inject(ServiceAuth);
  private readonly _router = inject(Router);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _elementRef = inject(ElementRef<HTMLElement>);

  public readonly logged = this._serviceAuth.logged;
  public readonly usuario = this._serviceAuth.currentUser;
  public readonly perfilCompletado = this._serviceAuth.perfilCompletado;
  public readonly menuMobileOpen = signal(false);
  public readonly userMenuOpen = signal(false);
  public readonly isLoginRoute = signal(false);
  public readonly isScrolled = signal(false);
    public readonly rescateModalOpen = signal(false);
  public imageError = false;

  constructor() {
    this.actualizarEstadoRuta(this._router.url);
    this.isScrolled.set(window.scrollY > 8);

    this._router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this._destroyRef)
      )
      .subscribe((event) => {
        this.actualizarEstadoRuta(event.urlAfterRedirects);
        this.isScrolled.set(window.scrollY > 8);
        this.cerrarMenuMobile();
        this.cerrarUserMenu();
      });
  }

  toggleMenuMobile(): void {
    this.cerrarUserMenu();
    this.menuMobileOpen.update((open) => !open);
  }

  cerrarMenuMobile(): void {
    this.menuMobileOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  cerrarUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.isScrolled.set(window.scrollY > 8);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this._elementRef.nativeElement.contains(target)) {
      this.cerrarUserMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.userMenuOpen()) {
      this.cerrarUserMenu();
    }
    if (this.menuMobileOpen()) {
      this.cerrarMenuMobile();
    }
  }

  logOut(): void {
    this.imageError = false;
    this.cerrarUserMenu();
    this.cerrarMenuMobile();
    this._serviceAuth.logOut();
    void this._router.navigate(['/login']);
  }

  private actualizarEstadoRuta(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.isLoginRoute.set(path === '/login');
  }

  abrirModalRescate(): void {
    this.cerrarUserMenu();
    this.cerrarMenuMobile();
    this.rescateModalOpen.set(true);
  }

  cerrarModalRescate(): void {
    this.rescateModalOpen.set(false);
  }
}