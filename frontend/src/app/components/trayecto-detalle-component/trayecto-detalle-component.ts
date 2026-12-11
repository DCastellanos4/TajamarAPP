import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from 'ngx-yet-another-toast-library';
import { TrayectoDetalleDto } from '../../models/trayecto';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceTrayectos } from '../../services/service.trayectos';
import {
  extractApiErrorMessage,
  formatFechaHoraEs,
  getDiasSemanaLabels,
  getEstadoBadge,
  getModalidadLabel,
} from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-trayecto-detalle-component',
  standalone: false,
  styleUrl: './trayecto-detalle-component.css',
  templateUrl: './trayecto-detalle-component.html',
})
export class TrayectoDetalleComponent implements OnInit {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _authState = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);

  public readonly logged = this._authState.logged;
  public readonly currentUser = this._authState.currentUser;

  public readonly trayectoId = signal<number | null>(null);
  public readonly isLoading = signal(true);
  public readonly notFound = signal(false);
  public readonly loadError = signal('');
  public readonly imageError = signal(false);
  public readonly trayecto = signal<TrayectoDetalleDto | null>(null);

  public readonly mostrarModalEliminar = signal(false);
  public readonly isDeleting = signal(false);

  public readonly esPropietario = computed(() => {
    const t = this.trayecto();
    const user = this.currentUser();
    return Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario);
  });

  public readonly currentUrl = computed(() => {
    const id = this.trayectoId();
    return id ? `/trayectos/${id}` : '/trayectos';
  });

  ngOnInit(): void {
    this._route.paramMap.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        this.trayectoId.set(null);
        this.trayecto.set(null);
        this.notFound.set(true);
        this.isLoading.set(false);
        return;
      }

      this.trayectoId.set(id);
      void this.cargarDetalle(id);
    });
  }

  async cargarDetalle(id: number): Promise<void> {
    this.isLoading.set(true);
    this.notFound.set(false);
    this.loadError.set('');
    this.imageError.set(false);

    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(id);
      this.trayecto.set(detalle);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.notFound.set(true);
        this.trayecto.set(null);
      } else {
        const msg = extractApiErrorMessage(error, 'No se pudo cargar el detalle del trayecto.');
        this.loadError.set(msg);
        this._toast.error(msg, 'Error al cargar trayecto');
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  reintentar(): void {
    const id = this.trayectoId();
    if (id) {
      void this.cargarDetalle(id);
    }
  }

  abrirModalEliminar(): void {
    this.mostrarModalEliminar.set(true);
  }

  cerrarModalEliminar(): void {
    if (this.isDeleting()) {
      return;
    }
    this.mostrarModalEliminar.set(false);
  }

  async confirmarEliminacion(): Promise<void> {
    const t = this.trayecto();
    if (!t || this.isDeleting()) {
      return;
    }

    this.isDeleting.set(true);

    try {
      await this._serviceTrayectos.eliminarTrayecto(t.id);
      this.mostrarModalEliminar.set(false);
      this._toast.success('El trayecto ha sido cancelado y eliminado de la oferta.', 'Trayecto eliminado');
      await this._router.navigate(['/trayectos']);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo eliminar el trayecto.');
      this._toast.error(msg, 'Error al eliminar');
    } finally {
      this.isDeleting.set(false);
    }
  }

  formatFecha(fechaIso: string): string {
    return formatFechaHoraEs(fechaIso);
  }

  getModalidadTexto(modalidad: string): string {
    return getModalidadLabel(modalidad);
  }

  getEstadoInfo(estado: string, plazasDisponibles: number): { label: string; classes: string } {
    return getEstadoBadge(estado, plazasDisponibles);
  }

  getDiasBadges(diasSemana: string | null): string[] {
    return getDiasSemanaLabels(diasSemana);
  }
}
