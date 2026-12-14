import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { TrayectosService } from '../../services/trayectos';
import { ReservasService } from '../../services/reserva';
import { ValoracionesService } from '../../services/valoraciones';
import { ServiceAuth } from '../../services/service.auth';
import { TrayectoResumen } from '../../models/trayecto';
import { MiReserva } from '../../models/reserva';
import { CrearValoracion } from '../../models/valoracion';
import { Resena } from '../../models/valoracion';

@Component({
  selector: 'app-mi-actividad-component',
  standalone: false,
  templateUrl: './mi-actividad-component.html',
  styleUrl: './mi-actividad-component.css'
})
export class MiActividadComponent implements OnInit {

  public misViajes: TrayectoResumen[] = [];
  public misReservas: MiReserva[] = [];

  public cargandoViajes = true;
  public cargandoReservas = true;

  public errorViajes = '';
  public errorReservas = '';

  public trayectosValorados = new Set<number>();

  public modalValoracionAbierto = false;
  public reservaSeleccionada: MiReserva | null = null;

  public puntuacionSeleccionada = 0;
  public comentarioValoracion = '';
  public etiquetasSeleccionadas: string[] = [];

  public etiquetasDisponibles = [
    'Puntual',
    'Majo',
    'Buen coche'
  ];

  public enviandoValoracion = false;
  public errorValoracion = '';
  public mensajeValoracion = '';

  constructor(
    private trayectosService: TrayectosService,
    private reservasService: ReservasService,
    private valoracionesService: ValoracionesService,
    private authService: ServiceAuth,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarMisViajes();
    this.cargarMisReservas();
  }

  cargarMisViajes(): void {
    this.cargandoViajes = true;
    this.errorViajes = '';

    this.trayectosService.getMisViajes().subscribe({
      next: (respuesta) => {
        this.misViajes = respuesta;
        this.cargandoViajes = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al cargar mis trayectos:', error);
        this.errorViajes = 'No se han podido cargar tus trayectos publicados.';
        this.cargandoViajes = false;
        this.cdr.detectChanges();
      }
    });
  }

  cargarMisReservas(): void {
    this.cargandoReservas = true;
    this.errorReservas = '';

    this.reservasService.getMisReservas().subscribe({
      next: (respuesta) => {
        this.misReservas = respuesta;
        this.cargandoReservas = false;
        this.comprobarValoracionesExistentes();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al cargar mis reservas:', error);
        this.errorReservas = 'No se han podido cargar tus reservas.';
        this.cargandoReservas = false;
        this.cdr.detectChanges();
      }
    });
  }

  comprobarValoracionesExistentes(): void {
    const usuarioId = this.authService.currentUser()?.idUsuario;

    if (!usuarioId) {
      return;
    }

    const conductores = [
      ...new Set(
        this.misReservas
          .filter(reserva =>
            reserva.estado === 'Confirmada' &&
            reserva.estadoTrayecto === 'Finalizado'
          )
          .map(reserva => reserva.conductorIdUsuario)
      )
    ];

    conductores.forEach(conductorId => {
      this.valoracionesService.getResenasConductor(conductorId).subscribe({
        next: (resumen) => {
          resumen.resenas.forEach(resena => {
            if (resena.pasajeroUsuarioId === usuarioId) {
              this.trayectosValorados.add(resena.trayectoId);
            }
          });

          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error(
            `No se pudieron consultar las opiniones del conductor ${conductorId}:`,
            error
          );
        }
      });
    });
  }

  puedeValorar(reserva: MiReserva): boolean {
    return reserva.estado === 'Confirmada' &&
      reserva.estadoTrayecto === 'Finalizado' &&
      !this.trayectosValorados.has(reserva.trayectoId);
  }

  abrirModalValoracion(reserva: MiReserva): void {
    if (!this.puedeValorar(reserva)) {
      return;
    }

    this.reservaSeleccionada = reserva;
    this.puntuacionSeleccionada = 0;
    this.comentarioValoracion = '';
    this.etiquetasSeleccionadas = [];
    this.errorValoracion = '';
    this.mensajeValoracion = '';
    this.modalValoracionAbierto = true;
  }

  cerrarModalValoracion(): void {
    if (this.enviandoValoracion) {
      return;
    }

    this.modalValoracionAbierto = false;
    this.reservaSeleccionada = null;
  }

  seleccionarPuntuacion(puntuacion: number): void {
    this.puntuacionSeleccionada = puntuacion;
  }

  toggleEtiqueta(etiqueta: string): void {
    if (this.etiquetasSeleccionadas.includes(etiqueta)) {
      this.etiquetasSeleccionadas =
        this.etiquetasSeleccionadas.filter(item => item !== etiqueta);
    } else {
      this.etiquetasSeleccionadas = [
        ...this.etiquetasSeleccionadas,
        etiqueta
      ];
    }
  }

  enviarValoracion(): void {
    if (!this.reservaSeleccionada || this.enviandoValoracion) {
      return;
    }

    if (this.puntuacionSeleccionada < 1 ||
        this.puntuacionSeleccionada > 5) {
      this.errorValoracion = 'Selecciona una puntuación de 1 a 5 estrellas.';
      return;
    }

    if (this.comentarioValoracion.length > 500) {
      this.errorValoracion = 'El comentario no puede superar los 500 caracteres.';
      return;
    }

    const datos: CrearValoracion = {
      trayectoId: this.reservaSeleccionada.trayectoId,
      puntuacion: this.puntuacionSeleccionada,
      comentario: this.comentarioValoracion.trim() || null,
      tags: this.etiquetasSeleccionadas.join(',') || null
    };

    this.enviandoValoracion = true;
    this.errorValoracion = '';

    this.valoracionesService.crearValoracion(datos).subscribe({
      next: (respuesta: Resena) => {
        this.trayectosValorados.add(respuesta.trayectoId);
        this.mensajeValoracion = '¡Gracias por compartir tu experiencia!';
        this.enviandoValoracion = false;
        this.modalValoracionAbierto = false;
        this.reservaSeleccionada = null;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al enviar la valoración:', error);

        this.errorValoracion =
          error.status === 400
            ? 'No se ha podido registrar la valoración. Comprueba que el viaje cumple los requisitos o que no lo hayas valorado anteriormente.'
            : 'Ha ocurrido un error al enviar tu valoración. Inténtalo de nuevo.';

        this.enviandoValoracion = false;
        this.cdr.detectChanges();
      }
    });
  }
}