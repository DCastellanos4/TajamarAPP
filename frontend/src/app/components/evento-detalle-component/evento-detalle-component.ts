import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EventoDetalle } from '../../models/evento-detalle';
import { TrayectoResumen } from '../../models/trayecto';
import { EventosService } from '../../services/eventos';
import { TrayectosService } from '../../services/trayectos';
import { ServiceAuth } from '../../services/service.auth';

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
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.eventoId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.eventoId || isNaN(this.eventoId)) {
      this.error = 'El identificador del evento no es válido.';
      this.cargando = false;
      this.cdr.markForCheck();
      return;
    }

    this.cargarEvento();
  }

  get puedeApuntarse(): boolean {
    if (!this.evento || !this.evento.activo) {
      return false;
    }

    return new Date(this.evento.inicio).getTime() > Date.now();
  }

  cargarEvento(): void {
    this.eventosService.getEventoPorId(this.eventoId).subscribe({
      next: (datos) => {
        this.evento = datos;
        this.cargando = false;

        this.cargarTrayectos();

        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar el detalle del evento:', error);
        this.error = 'No se ha podido cargar la información del evento.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
  }

  cargarTrayectos(): void {
    this.cargandoTrayectos = true;
    this.errorTrayectos = '';

    this.trayectosService.getTrayectosDeEvento(this.eventoId).subscribe({
      next: (datos) => {
        this.trayectos = datos.elementos ?? [];
        this.cargandoTrayectos = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cargar los coches del evento:', error);
        this.trayectos = [];
        this.cargandoTrayectos = false;
        this.errorTrayectos = 'No se han podido cargar los coches disponibles.';
        this.cdr.markForCheck();
      }
    });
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
        this.mensajeAsistencia = '¡Te has apuntado al evento correctamente!';
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al apuntarse al evento:', error);

        this.procesandoAsistencia = false;

        if (error.status === 409) {
          this.errorAsistencia =
            'No se ha podido completar la inscripción. El evento puede estar cerrado o ya estás apuntada.';
          this.cargarEvento();
        } else {
          this.errorAsistencia =
            'No se ha podido registrar tu asistencia. Inténtalo de nuevo.';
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
        this.mensajeAsistencia = 'Has cancelado tu asistencia al evento.';
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error al cancelar la asistencia:', error);

        this.procesandoAsistencia = false;
        this.errorAsistencia =
          'No se ha podido cancelar tu asistencia. Inténtalo de nuevo.';

        this.cdr.markForCheck();
      }
    });
  }
}