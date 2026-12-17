import { ChangeDetectorRef, Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import {TrayectosService} from '../../services/trayectos';
import {ReservasService} from '../../services/reserva';
import {ValoracionesService} from '../../services/valoraciones';
import {ServiceAuth} from '../../services/service.auth';
import {ServiceSignalR} from '../../services/service.signalr';
import {ToastService} from '../../services/service.toast';
import {TrayectoResumen} from '../../models/trayecto';
import {MiReserva, PasajerosTrayectoDto} from '../../models/reserva';
import {CrearValoracion,Resena} from '../../models/valoracion';

type PestañaActividad = 'reservas' | 'viajes';
type TipoAccion = 'cancelar-reserva' | 'salir-cola' | 'cancelar-viaje' | 'finalizar-viaje';

@Component({
  selector: 'app-mi-actividad-component',
  standalone: false,
  templateUrl: './mi-actividad-component.html',
  styleUrl: './mi-actividad-component.css'
})
export class MiActividadComponent implements OnInit, OnDestroy {

  // DATOS PRINCIPALES

  public misViajes: TrayectoResumen[] = [];
  public misReservas: MiReserva[] = [];

  public cargandoViajes = true;
  public cargandoReservas = true;

  public errorViajes = '';
  public errorReservas = '';

  // PESTAÑAS E HISTORIAL

  public pestanaActiva: PestañaActividad = 'reservas';
  public mostrarHistoricoReservas = false;
  public mostrarHistoricoViajes = false;

  // PASAJEROS DE LOS VIAJES

  public viajeExpandidoId: number | null = null;

  public pasajerosCache: Record<number, PasajerosTrayectoDto> = {};
  public cargandoPasajeros = new Set<number>();
  public erroresPasajeros: Record<number, string> = {};

  // ACCIONES Y CONFIRMACIONES

  public modalAccionAbierto = false;
  public tipoAccion: TipoAccion | null = null;
  public reservaSeleccionadaAccion: MiReserva | null = null;
  public viajeSeleccionadoAccion: TrayectoResumen | null = null;
  public procesandoAccion = false;
  public errorAccion = '';

  // VALORACIONES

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

  // SIGNALR

  private readonly subscriptions = new Subscription();
  private readonly trayectosSuscritos = new Set<number>();
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor(
    private trayectosService: TrayectosService,
    private reservasService: ReservasService,
    private valoracionesService: ValoracionesService,
    private authService: ServiceAuth,
    private signalR: ServiceSignalR,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(this.route.queryParamMap.subscribe(params => {
      this.pestanaActiva = params.get('tab') === 'viajes' ? 'viajes' : 'reservas';
      this.cdr.markForCheck();
    }));
    this.escucharEventosSignalR();
    this.cargarMisViajes();
    this.cargarMisReservas();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();

    this.trayectosSuscritos.forEach(id => {
      void this.signalR.salirDeTrayecto(id);
    });

    this.trayectosSuscritos.clear();
  }

  // --------------------------------------------------
  // PESTAÑAS E HISTORIAL
  // --------------------------------------------------

  cambiarPestana(pestana: PestañaActividad): void {
    void this.router.navigate([], {
      relativeTo: this.route, queryParams: { tab: pestana }, queryParamsHandling: 'merge'
    });
  }

  cambiarHistoricoReservas(): void {
    this.mostrarHistoricoReservas = !this.mostrarHistoricoReservas;
  }

  cambiarHistoricoViajes(): void {
    this.mostrarHistoricoViajes = !this.mostrarHistoricoViajes;
  }

  get reservasVisibles(): MiReserva[] {
    return this.misReservas.filter(reserva =>
      this.mostrarHistoricoReservas
        ? !this.esReservaActiva(reserva)
        : this.esReservaActiva(reserva)
    );
  }

  get viajesVisibles(): TrayectoResumen[] {
    return this.misViajes.filter(viaje =>
      this.mostrarHistoricoViajes
        ? !this.esViajeActivo(viaje)
        : this.esViajeActivo(viaje)
    );
  }

  get reservasActivasCount(): number {
    return this.misReservas.filter(reserva => this.esReservaActiva(reserva)).length;
  }

  get viajesActivosCount(): number {
    return this.misViajes.filter(viaje => this.esViajeActivo(viaje)).length;
  }

  get pendientesValorarCount(): number {
    return this.misReservas.filter(reserva => this.puedeValorar(reserva)).length;
  }

  esReservaActiva(reserva: MiReserva): boolean {
    const reservaActiva =
      reserva.estado === 'Confirmada' ||
      reserva.estado === 'EnEspera' ||
      reserva.estado === 'Promocionado';

    const trayectoActivo =
      reserva.estadoTrayecto !== 'Finalizado' &&
      reserva.estadoTrayecto !== 'Cancelado';

    return reservaActiva && trayectoActivo;
  }

  esViajeActivo(viaje: TrayectoResumen): boolean {
    return viaje.estado !== 'Finalizado' &&
      viaje.estado !== 'Cancelado';
  }

  // --------------------------------------------------
  // CARGA DE VIAJES
  // --------------------------------------------------

  cargarMisViajes(): void {
    this.cargandoViajes = true;
    this.errorViajes = '';

    this.trayectosService.getMisViajes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        this.cdr.markForCheck();
        this.misViajes = respuesta;
        this.cargandoViajes = false;
        this.sincronizarSuscripcionesTrayectos();
      },
      error: error => {
        this.cdr.markForCheck();
        console.error('Error al cargar mis trayectos:', error);
        this.errorViajes =
          'No se han podido cargar tus trayectos publicados.';
        this.cargandoViajes = false;
      }
    });
  }

  // --------------------------------------------------
  // CARGA DE RESERVAS
  // --------------------------------------------------

  cargarMisReservas(): void {
    this.cargandoReservas = true;
    this.errorReservas = '';

    this.reservasService.getMisReservas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: respuesta => {
        this.cdr.markForCheck();
        this.misReservas = respuesta;
        this.sincronizarSuscripcionesTrayectos();
        this.cargandoReservas = false;
        this.comprobarValoracionesExistentes();
      },
      error: error => {
        this.cdr.markForCheck();
        console.error('Error al cargar mis reservas:', error);
        this.errorReservas = 'No se han podido cargar tus reservas.';
        this.cargandoReservas = false;
      }
    });
  }

  // --------------------------------------------------
  // ACTUALIZACIONES EN DIRECTO
  // --------------------------------------------------

  private escucharEventosSignalR(): void {

    this.subscriptions.add(
      this.signalR.onPlazasActualizadas.subscribe(evento => {
        this.cdr.markForCheck();
        this.misViajes = this.misViajes.map(viaje =>
          viaje.id === evento.trayectoId
            ? {
                ...viaje,
                plazasDisponibles: evento.plazasDisponibles,
                estado: evento.estadoTrayecto
              }
            : viaje
        );

        this.misReservas = this.misReservas.map(reserva =>
          reserva.trayectoId === evento.trayectoId
            ? {
                ...reserva,
                plazasDisponibles: evento.plazasDisponibles,
                estadoTrayecto: evento.estadoTrayecto
              }
            : reserva
        );

        const pasajeros = this.pasajerosCache[evento.trayectoId];

        if (pasajeros) {
          this.pasajerosCache[evento.trayectoId] = {
            ...pasajeros,
            plazasDisponibles: evento.plazasDisponibles,
            estado: evento.estadoTrayecto,
            plazasOcupadas:
              pasajeros.plazasTotales - evento.plazasDisponibles
          };
        }
      })
    );

    this.subscriptions.add(
      this.signalR.onNuevaReserva.subscribe(notificacion => {
        const id = Number(notificacion.datos['trayectoId']);
        if (this.viajeExpandidoId === id) this.cargarPasajeros(id);
        else delete this.pasajerosCache[id];
        this.cargarMisViajes();
      })
    );

    this.subscriptions.add(
      this.signalR.onPromocionCola.subscribe(() => {
        this.cargarMisReservas();
        this.cargarMisViajes();
      })
    );

    this.subscriptions.add(
      this.signalR.onTrayectoCancelado.subscribe(() => {
        this.cargarMisReservas();
        this.cargarMisViajes();
      })
    );
  }

  private sincronizarSuscripcionesTrayectos(): void {
    const idsActuales = new Set([
      ...this.misViajes.filter(viaje => this.esViajeActivo(viaje)).map(viaje => viaje.id),
      ...this.misReservas.filter(reserva => this.esReservaActiva(reserva)).map(reserva => reserva.trayectoId)
    ]);

    this.trayectosSuscritos.forEach(id => {
      if (!idsActuales.has(id)) {
        void this.signalR.salirDeTrayecto(id);
        this.trayectosSuscritos.delete(id);
      }
    });

    idsActuales.forEach(id => {
      if (!this.trayectosSuscritos.has(id)) {
        this.trayectosSuscritos.add(id);
        void this.signalR.unirseATrayecto(id);
      }
    });
  }

  // --------------------------------------------------
  // CONSULTA DE PASAJEROS
  // --------------------------------------------------

  togglePasajeros(viaje: TrayectoResumen): void {
    if (this.viajeExpandidoId === viaje.id) {
      this.viajeExpandidoId = null;
      return;
    }

    this.viajeExpandidoId = viaje.id;

    if (!this.pasajerosCache[viaje.id]) {
      this.cargarPasajeros(viaje.id);
    }
  }

  cargarPasajeros(trayectoId: number): void {
    if (this.cargandoPasajeros.has(trayectoId)) {
      return;
    }

    this.cargandoPasajeros.add(trayectoId);
    delete this.erroresPasajeros[trayectoId];

    this.trayectosService.getPasajerosTrayecto(trayectoId).subscribe({
      next: respuesta => {
        this.cdr.markForCheck();
        this.pasajerosCache[trayectoId] = respuesta;
        this.cargandoPasajeros.delete(trayectoId);
      },
      error: error => {
        this.cdr.markForCheck();
        console.error('Error al consultar pasajeros:', error);

        this.erroresPasajeros[trayectoId] =
          'No se ha podido cargar la información de los pasajeros.';

        this.cargandoPasajeros.delete(trayectoId);
      }
    });
  }

  // --------------------------------------------------
  // MODALES DE ACCIONES
  // --------------------------------------------------

  abrirModalCancelarReserva(reserva: MiReserva): void {
    this.reservaSeleccionadaAccion = reserva;
    this.viajeSeleccionadoAccion = null;

    this.tipoAccion =
      reserva.tipoEntrada === 'ColaEspera'
        ? 'salir-cola'
        : 'cancelar-reserva';

    this.errorAccion = '';
    this.modalAccionAbierto = true;
  }

  abrirModalCancelarViaje(viaje: TrayectoResumen): void {
    this.viajeSeleccionadoAccion = viaje;
    this.reservaSeleccionadaAccion = null;
    this.tipoAccion = 'cancelar-viaje';
    this.errorAccion = '';
    this.modalAccionAbierto = true;
  }

  abrirModalFinalizarViaje(viaje: TrayectoResumen): void {
    this.viajeSeleccionadoAccion = viaje;
    this.reservaSeleccionadaAccion = null;
    this.tipoAccion = 'finalizar-viaje';
    this.errorAccion = '';
    this.modalAccionAbierto = true;
  }

  cerrarModalAccion(): void {
    if (this.procesandoAccion) {
      return;
    }

    this.modalAccionAbierto = false;
    this.tipoAccion = null;
    this.reservaSeleccionadaAccion = null;
    this.viajeSeleccionadoAccion = null;
    this.errorAccion = '';
  }

  get tituloModalAccion(): string {
    switch (this.tipoAccion) {
      case 'cancelar-reserva':
        return 'Cancelar reserva';
      case 'salir-cola':
        return 'Abandonar lista de espera';
      case 'cancelar-viaje':
        return 'Cancelar trayecto';
      case 'finalizar-viaje':
        return 'Finalizar trayecto';
      default:
        return 'Confirmar acción';
    }
  }

  get mensajeModalAccion(): string {
    switch (this.tipoAccion) {
      case 'cancelar-reserva':
        return '¿Seguro que quieres cancelar tu reserva?';
      case 'salir-cola':
        return '¿Seguro que quieres abandonar la lista de espera?';
      case 'cancelar-viaje':
        return '¿Seguro que quieres cancelar este trayecto publicado?';
      case 'finalizar-viaje':
        return '¿Confirmas que el trayecto ha terminado? Los pasajeros podrán valorarte y contará para el ranking.';
      default:
        return '¿Quieres continuar?';
    }
  }

  confirmarAccion(): void {
    if (this.procesandoAccion || !this.tipoAccion) {
      return;
    }

    this.procesandoAccion = true;
    this.errorAccion = '';

    switch (this.tipoAccion) {

      case 'cancelar-reserva': {
        const idReserva = this.reservaSeleccionadaAccion?.idReserva;

        if (!idReserva) {
          this.errorAccion = 'No se ha encontrado el identificador de la reserva.';
          this.procesandoAccion = false;
          return;
        }

        this.reservasService.cancelarReserva(idReserva).subscribe({
          next: () => {
            this.cdr.markForCheck();
            this.procesandoAccion = false;
            this.modalAccionAbierto = false;
            this.toast.success('Tu reserva se ha cancelado correctamente.');
            this.cargarMisReservas();
            this.cargarMisViajes();
          },
          error: error => this.errorAccionAccion(error)
        });

        break;
      }

      case 'salir-cola': {
        const idCola = this.reservaSeleccionadaAccion?.idCola;

        if (!idCola) {
          this.errorAccion = 'No se ha encontrado el identificador de la lista de espera.';
          this.procesandoAccion = false;
          return;
        }

        this.reservasService.salirDeCola(idCola).subscribe({
          next: () => {
            this.cdr.markForCheck();
            this.procesandoAccion = false;
            this.modalAccionAbierto = false;
            this.toast.success('Has abandonado la lista de espera.');
            this.cargarMisReservas();
            this.cargarMisViajes();
          },
          error: error => this.errorAccionAccion(error)
        });

        break;
      }

      case 'cancelar-viaje': {
        const trayectoId = this.viajeSeleccionadoAccion?.id;

        if (!trayectoId) {
          this.errorAccion = 'No se ha encontrado el identificador del trayecto.';
          this.procesandoAccion = false;
          return;
        }

        this.trayectosService.eliminarTrayecto(trayectoId).subscribe({
          next: () => {
            this.cdr.markForCheck();
            this.procesandoAccion = false;
            this.modalAccionAbierto = false;
            this.toast.success('Tu trayecto se ha cancelado correctamente.');
            this.cargarMisViajes();
            this.cargarMisReservas();
          },
          error: error => this.errorAccionAccion(error)
        });

        break;
      }

      case 'finalizar-viaje': {
        const trayectoId = this.viajeSeleccionadoAccion?.id;

        if (!trayectoId) {
          this.errorAccion = 'No se ha encontrado el identificador del trayecto.';
          this.procesandoAccion = false;
          return;
        }

        this.trayectosService.finalizarTrayecto(trayectoId).subscribe({
          next: () => {
            this.cdr.markForCheck();
            this.procesandoAccion = false;
            this.modalAccionAbierto = false;
            this.toast.success('Trayecto marcado como finalizado.');
            this.cargarMisViajes();
            this.cargarMisReservas();
          },
          error: error => this.errorAccionAccion(error)
        });

        break;
      }
    }
  }

  private errorAccionAccion(error: any): void {
    this.cdr.markForCheck();
    console.error('Error al realizar la acción:', error);

    this.errorAccion =
      error?.error?.message ||
      error?.error?.mensaje ||
      'No se ha podido completar la operación. Inténtalo de nuevo.';

    this.procesandoAccion = false;
  }

  // --------------------------------------------------
  // VALORACIONES
  // --------------------------------------------------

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
      this.subscriptions.add(
        this.valoracionesService.getResenasConductor(conductorId).subscribe({
          next: resumen => {
            this.cdr.markForCheck();
            resumen.resenas.forEach(resena => {
              if (resena.pasajeroUsuarioId === usuarioId) {
                this.trayectosValorados.add(resena.trayectoId);
              }
            });
          },
          error: error => {
            this.cdr.markForCheck();
            console.error(
              `No se pudieron consultar las opiniones del conductor ${conductorId}:`,
              error
            );
          }
        })
      );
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

  getTextoPuntuacion(): string {
    switch (this.puntuacionSeleccionada) {
      case 1: return 'Muy mejorable';
      case 2: return 'Podría mejorar';
      case 3: return 'Bien';
      case 4: return '¡Muy bien!';
      case 5: return '¡Excelente!';
      default: return 'Selecciona de 1 a 5 estrellas.';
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
        this.cdr.markForCheck();
        this.trayectosValorados.add(respuesta.trayectoId);
        this.mensajeValoracion = '¡Gracias por compartir tu experiencia!';
        this.enviandoValoracion = false;
        this.modalValoracionAbierto = false;
        this.reservaSeleccionada = null;

        this.toast.success('¡Gracias por compartir tu experiencia!');
      },
      error: error => {
        this.cdr.markForCheck();
        console.error('Error al enviar la valoración:', error);

        this.errorValoracion =
          error.status === 400
            ? 'No se ha podido registrar la valoración. Comprueba que el viaje cumple los requisitos o que no lo hayas valorado anteriormente.'
            : 'Ha ocurrido un error al enviar tu valoración. Inténtalo de nuevo.';

        this.enviandoValoracion = false;
      }
    });
  }

  // --------------------------------------------------
  // UTILIDADES
  // --------------------------------------------------

  getWhatsAppUrl(telefono: string | null): string | null {
    if (!telefono) {
      return null;
    }

    const numero = telefono.replace(/\D/g, '');

    return numero ? `https://wa.me/${numero}` : null;
  }

  getNombreCompleto(nombre: string, apellidos: string): string {
    return `${nombre} ${apellidos}`.trim();
  }
}