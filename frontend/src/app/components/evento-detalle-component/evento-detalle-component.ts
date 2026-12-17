import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectorRef, DestroyRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EventoDetalle } from '../../models/evento-detalle';
import { TrayectoResumen } from '../../models/trayecto';
import { EventosService } from '../../services/eventos';
import { TrayectosService } from '../../services/trayectos';
import { ServiceAuth } from '../../services/service.auth';
import { ToastService } from '../../services/service.toast';

@Component({
  selector: 'app-evento-detalle-component',
  standalone: false,
  templateUrl: './evento-detalle-component.html',
  styleUrl: './evento-detalle-component.css',
})
export class EventoDetalleComponent implements OnInit {

  evento: EventoDetalle | null = null;
  cargando = true;
  error = '';
  imagenError = false;

  procesandoAsistencia = false;
  errorAsistencia = '';
  mensajeAsistencia = '';

  trayectos: TrayectoResumen[] = [];
  cargandoTrayectos = true;
  errorTrayectos = '';

  private eventoId = 0;

  constructor(
    private route: ActivatedRoute,
    private eventosService: EventosService,
    private trayectosService: TrayectosService,
    public auth: ServiceAuth,
    private toast: ToastService,
    private cdr: ChangeDetectorRef,
    private destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = Number(params.get('id'));

        if (!Number.isInteger(id) || id <= 0) {
          this.evento = null;
          this.error = 'El identificador del evento no es válido.';
          this.cargando = false;
          this.cdr.markForCheck();
          return;
        }

        this.eventoId = id;
        this.cargarEvento();
      });
  }

  get puedeApuntarse(): boolean {
    if (!this.evento || !this.evento.activo) {
      return false;
    }

    return new Date(this.evento.inicio).getTime() > Date.now();
  }

  cargarEvento(): void {
    this.cargando = true;
    this.error = '';
    this.imagenError = false;
    this.errorAsistencia = '';
    this.mensajeAsistencia = '';
    this.cdr.markForCheck();

    this.eventosService.getEventoPorId(this.eventoId).subscribe({
      next: (datos) => {
        this.evento = datos;
        this.cargando = false;
        this.cargarTrayectos();
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar el detalle del evento:', error);

        this.evento = null;
        this.error = 'No se ha podido cargar la información del evento.';
        this.cargando = false;

        this.toast.error(
          this.error,
          'Error al cargar el evento'
        );

        this.cdr.markForCheck();
      }
    });
  }

  cargarTrayectos(): void {
    this.cargandoTrayectos = true;
    this.errorTrayectos = '';
    this.cdr.markForCheck();

    this.trayectosService.getTrayectosDeEvento(this.eventoId).subscribe({
      next: (datos) => {
        this.trayectos = Array.isArray(datos.elementos)
          ? datos.elementos
          : [];

        this.cargandoTrayectos = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar los coches del evento:', error);

        this.trayectos = [];
        this.cargandoTrayectos = false;
        this.errorTrayectos =
          'No se han podido cargar los coches disponibles.';

        this.toast.error(
          this.errorTrayectos,
          'Error al cargar los trayectos'
        );

        this.cdr.markForCheck();
      }
    });
  }

  marcarImagenError(): void {
    this.imagenError = true;
    this.cdr.markForCheck();
  }

  apuntarse(): void {
    if (
      !this.evento ||
      !this.auth.logged() ||
      !this.puedeApuntarse ||
      this.procesandoAsistencia
    ) {
      return;
    }

    this.procesandoAsistencia = true;
    this.errorAsistencia = '';
    this.mensajeAsistencia = '';

    this.eventosService.asistirEvento(this.eventoId).subscribe({
      next: () => {
        if (this.evento) {
          this.evento.inscrito = true;
          this.evento.totalAsistentes++;
        }

        this.procesandoAsistencia = false;
        this.mensajeAsistencia =
          '¡Te has apuntado al evento correctamente!';

        this.toast.success(
          this.mensajeAsistencia,
          'Asistencia confirmada'
        );

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al apuntarse al evento:', error);

        this.procesandoAsistencia = false;

        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.errorAsistencia =
            'El evento puede estar cerrado o ya estás inscrito.';

          this.toast.warning(
            this.errorAsistencia,
            'No se pudo completar'
          );

          this.cargarEvento();
        } else {
          this.errorAsistencia =
            'No se ha podido registrar tu asistencia. Inténtalo de nuevo.';

          this.toast.error(
            this.errorAsistencia,
            'Error al apuntarse'
          );
        }

        this.cdr.markForCheck();
      }
    });
  }

  cancelarAsistencia(): void {
    if (
      !this.evento ||
      !this.auth.logged() ||
      !this.evento.inscrito ||
      this.procesandoAsistencia
    ) {
      return;
    }

    this.procesandoAsistencia = true;
    this.errorAsistencia = '';
    this.mensajeAsistencia = '';

    this.eventosService.cancelarAsistencia(this.eventoId).subscribe({
      next: () => {
        if (this.evento) {
          this.evento.inscrito = false;
          this.evento.totalAsistentes = Math.max(
            0,
            this.evento.totalAsistentes - 1
          );
        }

        this.procesandoAsistencia = false;
        this.mensajeAsistencia =
          'Has cancelado tu asistencia al evento.';

        this.toast.info(
          this.mensajeAsistencia,
          'Asistencia cancelada'
        );

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cancelar la asistencia:', error);

        this.procesandoAsistencia = false;
        this.errorAsistencia =
          'No se ha podido cancelar tu asistencia. Inténtalo de nuevo.';

        this.toast.error(
          this.errorAsistencia,
          'Error al cancelar'
        );

        this.cdr.markForCheck();
      }
    });
  }
}