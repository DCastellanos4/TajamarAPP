import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EventoDetalle } from '../../models/evento';
import { TrayectoResumenDto } from '../../models/trayecto';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceEventos } from '../../services/service.eventos';
import { ToastService } from '../../services/service.toast';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { extractApiErrorMessage } from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-evento-detalle-component',
  standalone: false,
  templateUrl: './evento-detalle-component.html',
})
export class EventoDetalleComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _serviceEventos = inject(ServiceEventos);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _toast = inject(ToastService);
  public readonly auth = inject(ServiceAuth);

  public readonly evento = signal<EventoDetalle | null>(null);
  public readonly cargando = signal(true);
  public readonly error = signal('');
  public readonly imagenError = signal(false);

  public readonly procesandoAsistencia = signal(false);

  public readonly trayectos = signal<TrayectoResumenDto[]>([]);
  public readonly cargandoTrayectos = signal(true);
  public readonly errorTrayectos = signal('');

  public readonly puedeApuntarse = computed(() => {
    const ev = this.evento();
    if (!ev || !ev.activo) {
      return false;
    }
    return new Date(ev.inicio).getTime() > Date.now();
  });

  private _eventoId = 0;

  ngOnInit(): void {
    this._route.paramMap
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));
        if (!Number.isInteger(id) || id <= 0) {
          this.error.set('El identificador del evento no es válido.');
          this.cargando.set(false);
          return;
        }
        this._eventoId = id;
        void this.cargarEvento();
      });
  }

  async cargarEvento(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    this.imagenError.set(false);

    try {
      const datos = await this._serviceEventos.getEventoPorId(this._eventoId);
      this.evento.set(datos);
      void this.cargarTrayectos();
    } catch (err: unknown) {
      this.error.set(
        extractApiErrorMessage(err, 'No se ha podido cargar la información del evento.')
      );
    } finally {
      this.cargando.set(false);
    }
  }

  async cargarTrayectos(): Promise<void> {
    this.cargandoTrayectos.set(true);
    this.errorTrayectos.set('');

    try {
      const res = await this._serviceTrayectos.buscarTrayectos({
        EventoId: this._eventoId,
        SoloConPlazas: true,
        Pagina: 1,
        TamanoPagina: 50,
      });
      this.trayectos.set(Array.isArray(res.elementos) ? res.elementos : []);
    } catch (err: unknown) {
      this.trayectos.set([]);
      this.errorTrayectos.set(
        extractApiErrorMessage(err, 'No se han podido cargar los coches disponibles.')
      );
    } finally {
      this.cargandoTrayectos.set(false);
    }
  }

  async apuntarse(): Promise<void> {
    const ev = this.evento();
    if (!ev || !this.auth.logged() || !this.puedeApuntarse() || this.procesandoAsistencia()) {
      return;
    }

    this.procesandoAsistencia.set(true);

    try {
      await this._serviceEventos.asistirEvento(this._eventoId);
      this.evento.set({
        ...ev,
        inscrito: true,
        totalAsistentes: ev.totalAsistentes + 1,
      });
      this._toast.success('Te has apuntado al evento correctamente.', 'Asistencia confirmada');
    } catch (err: unknown) {
      if (err instanceof HttpErrorResponse && err.status === 409) {
        this._toast.warning(
          'El evento puede estar cerrado o ya estás inscrito.',
          'No se pudo completar'
        );
        void this.cargarEvento();
      } else {
        this._toast.error(
          extractApiErrorMessage(err, 'No se ha podido registrar tu asistencia.'),
          'Error al apuntarse'
        );
      }
    } finally {
      this.procesandoAsistencia.set(false);
    }
  }

  async cancelarAsistencia(): Promise<void> {
    const ev = this.evento();
    if (!ev || !this.auth.logged() || !ev.inscrito || this.procesandoAsistencia()) {
      return;
    }

    this.procesandoAsistencia.set(true);

    try {
      await this._serviceEventos.cancelarAsistencia(this._eventoId);
      this.evento.set({
        ...ev,
        inscrito: false,
        totalAsistentes: Math.max(0, ev.totalAsistentes - 1),
      });
      this._toast.info('Has cancelado tu asistencia al evento.', 'Asistencia cancelada');
    } catch (err: unknown) {
      this._toast.error(
        extractApiErrorMessage(err, 'No se ha podido cancelar tu asistencia.'),
        'Error'
      );
    } finally {
      this.procesandoAsistencia.set(false);
    }
  }
}