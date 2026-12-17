import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ServiceAuth } from '../../services/service.auth';
import { ActivatedRoute, Router } from '@angular/router';

type TipoPublicacion = 'trayecto' | 'evento';

@Component({
  selector: 'app-publicar-component',
  standalone: false,
  templateUrl: './publicar-component.html',
})
export class PublicarComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _destroyRef = inject(DestroyRef);

  public readonly tipoActivo = signal<TipoPublicacion>('trayecto');

  readonly puedeCrearEventos = inject(ServiceAuth).puedeCrearEventos;

  ngOnInit(): void {
    if (!this.puedeCrearEventos()) {
      void this._router.navigate(['/trayectos/nuevo'], { replaceUrl: true });
      return;
    }

    this._route.queryParamMap
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((params) => {
        const tipo = params.get('tipo');
        this.tipoActivo.set(tipo === 'evento' && this.puedeCrearEventos() ? 'evento' : 'trayecto');
      });
  }

  seleccionarTipo(tipo: TipoPublicacion): void {
    if (this.tipoActivo() === tipo) {
      return;
    }
    this.tipoActivo.set(tipo);
    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams: tipo === 'evento' ? { tipo: 'evento' } : { tipo: null },
      queryParamsHandling: 'merge',
    });
  }
}
