import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { RankingItemDto, RankingTipo } from '../../models/ranking';
import { ServiceAuth } from '../../services/service.auth';
import { RankingService } from '../../services/ranking';

@Component({
  selector: 'app-ranking-component',
  standalone: false,
  styleUrls: ['./ranking-component.css'],
  templateUrl: './ranking-component.html',
})
export class RankingComponent implements OnInit {

  private readonly _rankingService = inject(RankingService);
  private readonly _authState = inject(ServiceAuth);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _destroyRef = inject(DestroyRef);

  private _initialized = false;
  private _requestId = 0;

  public readonly logged = this._authState.logged;
  public readonly currentUser = this._authState.currentUser;

  public readonly tipoActivo = signal<RankingTipo>('conductores');
  public readonly ranking = signal<RankingItemDto[]>([]);
  public readonly isLoading = signal(true);
  public readonly loadError = signal('');
  public readonly imageErrors = signal<Record<number, boolean>>({});

  public readonly topTres = computed(() => {
    const lista = this.ranking();

    return {
      primero: lista[0] ?? null,
      segundo: lista[1] ?? null,
      tercero: lista[2] ?? null,
    };
  });

  public readonly miEntrada = computed(() => {
    const user = this.currentUser();

    if (!this.logged() || !user) {
      return null;
    }

    const index = this.ranking().findIndex(
      (item) => item.usuarioId === user.idUsuario
    );

    if (index === -1) {
      return null;
    }

    return {
      posicion: index + 1,
      item: this.ranking()[index],
    };
  });

  ngOnInit(): void {
    this._route.queryParamMap
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((params) => {
        const param = params.get('tipo');

        const nuevoTipo: RankingTipo =
          param === 'pasajeros' ? 'pasajeros' : 'conductores';

        if (this._initialized && nuevoTipo === this.tipoActivo()) {
          return;
        }

        this._initialized = true;
        this.tipoActivo.set(nuevoTipo);

        void this.cargarRanking(nuevoTipo);
      });
  }

  cambiarTipo(tipo: RankingTipo): void {
    if (tipo === this.tipoActivo()) {
      return;
    }

    this.tipoActivo.set(tipo);
    void this.cargarRanking(tipo);

    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams: { tipo },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  async cargarRanking(
    tipo: RankingTipo = this.tipoActivo()
  ): Promise<void> {

    const currentRequest = ++this._requestId;

    this.isLoading.set(true);
    this.loadError.set('');
    this.imageErrors.set({});

    try {
      const data = await this._rankingService.getRanking(tipo);

      if (currentRequest !== this._requestId) {
        return;
      }

      this.ranking.set(Array.isArray(data) ? data : []);

    } catch (error: unknown) {

      if (currentRequest !== this._requestId) {
        return;
      }

      this.ranking.set([]);

      this.loadError.set(
        this.extractErrorMessage(
          error,
          'No se pudo cargar la clasificación.'
        )
      );

    } finally {

      if (currentRequest === this._requestId) {
        this.isLoading.set(false);
      }
    }
  }

  esUsuarioActual(usuarioId: number): boolean {
    return this.logged() &&
      this.currentUser()?.idUsuario === usuarioId;
  }

  tieneImagenValida(item: RankingItemDto): boolean {
    return Boolean(item.imagen?.trim()) &&
      !this.imageErrors()[item.usuarioId];
  }

  onImageError(usuarioId: number): void {
    this.imageErrors.update((prev) => ({
      ...prev,
      [usuarioId]: true
    }));
  }

  getIniciales(nombre: string): string {
    const partes = nombre.trim().split(/\s+/).filter(Boolean);

    if (partes.length === 0) {
      return 'U';
    }

    return partes
      .slice(0, 2)
      .map((p) => p.charAt(0))
      .join('')
      .toUpperCase();
  }

  formatMetrica(total: number): string {
    if (this.tipoActivo() === 'conductores') {
      return `${total} ${total === 1 ? 'pasajero' : 'pasajeros'}`;
    }

    return `${total} ${total === 1 ? 'viaje' : 'viajes'}`;
  }

  getColumnaLabel(): string {
    return this.tipoActivo() === 'conductores'
      ? 'Pasajeros llevados'
      : 'Viajes realizados';
  }

  private extractErrorMessage(
    error: unknown,
    fallback: string
  ): string {

    if (error instanceof HttpErrorResponse) {

      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }

      if (error.error && typeof error.error === 'object') {

        const body = error.error as Record<string, unknown>;

        const msg =
          body['mensaje'] ??
          body['message'] ??
          body['detail'] ??
          body['title'];

        if (typeof msg === 'string' && msg.trim()) {
          return msg;
        }
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Comprueba que la API esté activa.';
      }
    }

    return fallback;
  }
}