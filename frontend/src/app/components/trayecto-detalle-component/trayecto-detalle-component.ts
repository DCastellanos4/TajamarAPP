import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MiReserva } from '../../models/reserva';
import { TrayectoDetalleDto } from '../../models/trayecto';
import { ResumenResenasConductor } from '../../models/valoracion';
import { ServiceAuth } from '../../services/service.auth';
import { ReservasService } from '../../services/reserva';
import { ServiceSignalR } from '../../services/service.signalr';
import { TrayectosService } from '../../services/trayectos';
import { ToastService } from '../../services/service.toast';
import { ValoracionesService } from '../../services/valoraciones';
import {
  extractApiErrorCode,
  extractApiErrorMessage,
  formatFechaHoraEs,
  getDiasSemanaLabels,
  getModalidadLabel,
  getTurnoLabel,
} from '../../utils/trayecto.helpers';

type AccionModalDetalle =
  | 'ELIMINAR_TRAYECTO'
  | 'FINALIZAR_TRAYECTO'
  | 'CANCELAR_RESERVA'
  | 'SALIR_COLA'
  | 'UNIRSE_COLA'
  | 'RESERVAR_PLAZA'
  | null;

@Component({
  selector: 'app-trayecto-detalle-component',
  standalone: false,
  styleUrl: './trayecto-detalle-component.css',
  templateUrl: './trayecto-detalle-component.html',
})
export class TrayectoDetalleComponent implements OnInit, OnDestroy {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceTrayectos = inject(TrayectosService);
  private readonly _serviceReservas = inject(ReservasService);
  private readonly _serviceValoraciones = inject(ValoracionesService);
  private readonly _signalr = inject(ServiceSignalR);
  private readonly _authState = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);

  private revisionDetalle = 0;
  private revisionReserva = 0;
  private _trayectoSuscritoId: number | null = null;
  private _pulseTimer: ReturnType<typeof setTimeout> | null = null;

  public readonly logged = this._authState.logged;
  public readonly currentUser = this._authState.currentUser;

  public readonly trayectoId = signal<number | null>(null);
  public readonly isLoading = signal(true);
  public readonly notFound = signal(false);
  public readonly loadError = signal('');
  public readonly trayecto = signal<TrayectoDetalleDto | null>(null);
  public readonly seatsJustUpdated = signal(false);

  public readonly resumenResenas = signal<ResumenResenasConductor | null>(null);
  public readonly isLoadingResenas = signal(false);
  public readonly resenasError = signal('');

  public readonly miReservaActiva = signal<MiReserva | null>(null);
  public readonly errorReserva = signal('');
  public readonly isProcessingAction = signal(false);
  public readonly modalAccion = signal<AccionModalDetalle>(null);

  public readonly esPropietario = computed(() => {
    const t = this.trayecto();
    const user = this.currentUser();
    return Boolean(this.logged() && t && user && user.idUsuario === t.conductor.idUsuario);
  });

  public readonly trayectoDisponibleParaReservas = computed(() => {
    const t = this.trayecto();
    if (!t) {
      return false;
    }
    return (t.estado === 'Activo' || t.estado === 'Completo') && Date.parse(t.fechaHoraSalida) > Date.now();
  });

  public readonly estaConfirmado = computed(() => this.miReservaActiva()?.estado === 'Confirmada');
  public readonly estaEnCola = computed(() => this.miReservaActiva()?.estado === 'EnEspera');

  public readonly currentUrl = computed(() => {
    const id = this.trayectoId();
    return id ? `/trayectos/${id}` : '/trayectos';
  });

  public readonly modalConfig = computed(() => {
    const accion = this.modalAccion();
    const t = this.trayecto();
    const highlightTitle = t ? `${t.origen} → ${t.destino}` : '';
    const highlightSubtitle = t ? this.formatFecha(t.fechaHoraSalida) : '';

    const config = {
      RESERVAR_PLAZA: ['Confirmar reserva', 'Se reservará una plaza a tu nombre.', 'Reservar'],
      UNIRSE_COLA: ['Entrar en lista de espera', 'Si se libera una plaza, se asignará por orden de llegada.', 'Unirme'],
      CANCELAR_RESERVA: ['Cancelar reserva', 'Tu plaza volverá a estar disponible.', 'Cancelar reserva'],
      SALIR_COLA: ['Salir de la cola', 'Perderás tu posición en la lista de espera.', 'Salir de la cola'],
      ELIMINAR_TRAYECTO: ['Cancelar trayecto', 'Se cancelará el viaje para los pasajeros.', 'Cancelar trayecto'],
      FINALIZAR_TRAYECTO: ['Finalizar trayecto', 'El viaje pasará a Finalizado y los pasajeros podrán valorarte.', 'Finalizar trayecto']
    };
    const [title, description, confirmText] = config[accion ?? 'RESERVAR_PLAZA'];
    return { title, description, confirmText, highlightTitle, highlightSubtitle };
  });

  public readonly totalResenasConductor = computed(() => {
    const res = this.resumenResenas();
    if (!res) {
      return 0;
    }
    return res.totalResenas ?? res.resenas.length;
  });

  public readonly puntuacionMediaConductor = computed(() => {
    const res = this.resumenResenas();
    if (!res) {
      return 0;
    }
    if (typeof res.puntuacionMedia === 'number') {
      return res.puntuacionMedia;
    }
    if (res.resenas.length === 0) {
      return 0;
    }
    const suma = res.resenas.reduce((acc, item) => acc + item.puntuacion, 0);
    return suma / res.resenas.length;
  });

  ngOnInit(): void {
    this._signalr.onPlazasActualizadas
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((evento) => {
        if (evento.trayectoId !== this.trayectoId()) {
          return;
        }
        if (evento.estadoTrayecto === 'Cancelado') {
          this.revisionDetalle++;
          this.modalAccion.set(null);
          this.trayecto.update((actual) =>
            actual
              ? { ...actual, plazasDisponibles: 0, estado: 'Cancelado' }
              : actual
          );
          this.activarPulsoPlazas();
          return;
        }
        void this.refrescarDetalleSilencioso(evento.trayectoId);
      });

    this._signalr.onPromocionCola
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((notificacion) => {
        const rawId = notificacion.datos['trayectoId'];
        const id = typeof rawId === 'number' ? rawId : Number(rawId);
        if (id === this.trayectoId()) {
          void this.refrescarEstado(id);
        }
      });

    this._signalr.onTrayectoCancelado
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((notificacion) => {
        const rawId = notificacion.datos['trayectoId'];
        const id = typeof rawId === 'number' ? rawId : Number(rawId);
        if (id === this.trayectoId()) {
          this.modalAccion.set(null);
          this.trayecto.update((actual) =>
            actual ? { ...actual, plazasDisponibles: 0, estado: 'Cancelado' } : actual
          );
          void this.refrescarEstado(id);
        }
      });

    this._route.paramMap.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((params) => {
      this.modalAccion.set(null);
      this.trayecto.set(null);
      this.miReservaActiva.set(null);
      this.resumenResenas.set(null);
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id <= 0) {
        this.actualizarSuscripcionSignalR(null);
        this.trayectoId.set(null);
        this.trayecto.set(null);
        this.miReservaActiva.set(null);
        this.resumenResenas.set(null);
        this.notFound.set(true);
        this.isLoading.set(false);
        return;
      }

      this.trayectoId.set(id);
      this.actualizarSuscripcionSignalR(id);
      void this.cargarDetalle(id);
    });
  }

  ngOnDestroy(): void {
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = null;
    }
    this.trayectoId.set(null);
    this.actualizarSuscripcionSignalR(null);
  }

  async cargarDetalle(id: number): Promise<void> {
    this.isLoading.set(true);
    this.notFound.set(false);
    this.loadError.set('');

    try {
      const detalle = await firstValueFrom(this._serviceTrayectos.getTrayectoPorId(id));
      if (this.trayectoId() !== id) return;
      this.trayecto.set(detalle);
      await Promise.all([
        this.cargarEstadoReservaUsuario(id),
        this.cargarResenasConductor(detalle.conductor.idUsuario),
      ]);
    } catch (error: unknown) {
      if (this.trayectoId() !== id) return;
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.notFound.set(true);
        this.trayecto.set(null);
        this.miReservaActiva.set(null);
        this.resumenResenas.set(null);
      } else {
        const msg = extractApiErrorMessage(
          error,
          'No se pudo cargar el detalle del trayecto.',
          'No se ha encontrado el trayecto solicitado.'
        );
        this.loadError.set(msg);
        this._toast.error(msg, 'Error al cargar trayecto');
      }
    } finally {
      if (this.trayectoId() === id) this.isLoading.set(false);
    }
  }

  async cargarResenasConductor(conductorId: number): Promise<void> {
    this.isLoadingResenas.set(true);
    this.resenasError.set('');

    try {
      const resenas = await firstValueFrom(this._serviceValoraciones.getResenasConductor(conductorId));
      if (this.trayecto()?.conductor.idUsuario === conductorId) this.resumenResenas.set(resenas);
    } catch (error: unknown) {
      if (this.trayecto()?.conductor.idUsuario !== conductorId) return;
      this.resenasError.set(
        extractApiErrorMessage(error, 'No se pudieron cargar las opiniones de este conductor.')
      );
    } finally {
      if (this.trayecto()?.conductor.idUsuario === conductorId) this.isLoadingResenas.set(false);
    }
  }

  parseTags(tags: string | null): string[] {
    if (!tags) {
      return [];
    }
    return tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);
  }

  async refrescarEstado(id: number): Promise<void> {
    if (this.trayectoId() !== id) return;
    await Promise.all([this.refrescarDetalleSilencioso(id), this.cargarEstadoReservaUsuario(id)]);
  }

  private async refrescarDetalleSilencioso(id: number): Promise<void> {
    const revision = ++this.revisionDetalle;
    try {
      const detalle = await firstValueFrom(this._serviceTrayectos.getTrayectoPorId(id));
      if (revision !== this.revisionDetalle || this.trayectoId() !== id) return;
      this.trayecto.set(detalle);
      this.activarPulsoPlazas();
    } catch (error) {
      if (revision !== this.revisionDetalle || this.trayectoId() !== id) return;
      this.loadError.set(extractApiErrorMessage(error, 'No se pudo actualizar el trayecto.'));
    }
  }

  private actualizarSuscripcionSignalR(nuevoId: number | null): void {
    if (this._trayectoSuscritoId === nuevoId) {
      return;
    }
    if (this._trayectoSuscritoId !== null) {
      void this._signalr.salirDeTrayecto(this._trayectoSuscritoId);
    }
    this._trayectoSuscritoId = nuevoId;
    if (nuevoId !== null) {
      void this._signalr.unirseATrayecto(nuevoId);
    }
  }

  private activarPulsoPlazas(): void {
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
    }
    this.seatsJustUpdated.set(true);
    this._pulseTimer = setTimeout(() => {
      this._pulseTimer = null;
      this.seatsJustUpdated.set(false);
    }, 1000);
  }

  async cargarEstadoReservaUsuario(trayectoId: number): Promise<void> {
    const revision = ++this.revisionReserva;
    this.errorReserva.set('');
    if (!this.logged()) {
      this.miReservaActiva.set(null);
      return;
    }

    try {
      const reservas = await firstValueFrom(this._serviceReservas.getMisReservas());
      if (revision !== this.revisionReserva || this.trayectoId() !== trayectoId) return;
      const confirmada = reservas.find(
        (r) => r.trayectoId === trayectoId && r.estado === 'Confirmada'
      );
      const enCola = reservas.find(
        (r) => r.trayectoId === trayectoId && r.estado === 'EnEspera'
      );
      this.miReservaActiva.set(confirmada ?? enCola ?? null);
    } catch (error) {
      if (revision !== this.revisionReserva || this.trayectoId() !== trayectoId) return;
      this.miReservaActiva.set(null);
      this.errorReserva.set(extractApiErrorMessage(error, 'No se ha podido comprobar tu reserva.'));
    }
  }

  reintentar(): void {
    const id = this.trayectoId();
    if (id) {
      void this.cargarDetalle(id);
    }
  }

  abrirModal(accion: Exclude<AccionModalDetalle, null>): void {
    this.modalAccion.set(accion);
  }

  cerrarModal(): void {
    if (this.isProcessingAction()) {
      return;
    }
    this.modalAccion.set(null);
  }

  async confirmarModal(): Promise<void> {
    const accion = this.modalAccion();
    const t = this.trayecto();
    const reserva = this.miReservaActiva();
    if (!accion || !t || this.isProcessingAction()) {
      return;
    }

    this.isProcessingAction.set(true);

    try {
      if (accion === 'RESERVAR_PLAZA') {
        if (this.esPropietario()) {
          this.modalAccion.set(null);
          return;
        }
        await firstValueFrom(this._serviceReservas.reservarPlaza(t.id));
        this.modalAccion.set(null);
        this._toast.success('Tu plaza ha quedado confirmada en este trayecto.', 'Plaza reservada');
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'UNIRSE_COLA') {
        if (this.esPropietario()) {
          this.modalAccion.set(null);
          return;
        }
        const res = await firstValueFrom(this._serviceReservas.unirseACola(t.id));
        this.modalAccion.set(null);
        this._toast.success(
          `Has entrado en la lista de espera (posición #${res.posicion}).`,
          'Lista de espera'
        );
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'ELIMINAR_TRAYECTO') {
        await firstValueFrom(this._serviceTrayectos.eliminarTrayecto(t.id));
        this.modalAccion.set(null);
        this._toast.success(
          'El trayecto ha sido cancelado.',
          'Trayecto cancelado'
        );
        if (this.trayectoId() === t.id) await this._router.navigate(['/trayectos']);
        return;
      }

      if (accion === 'FINALIZAR_TRAYECTO') {
        await firstValueFrom(this._serviceTrayectos.finalizarTrayecto(t.id));
        this.modalAccion.set(null);
        this._toast.success(
          'El trayecto ha sido marcado como finalizado.',
          'Trayecto finalizado'
        );
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'CANCELAR_RESERVA' && reserva?.idReserva != null) {
        await firstValueFrom(this._serviceReservas.cancelarReserva(reserva.idReserva));
        this.modalAccion.set(null);
        this._toast.success('Tu reserva ha sido cancelada.', 'Reserva cancelada');
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'SALIR_COLA' && reserva?.idCola != null) {
        const res = await firstValueFrom(this._serviceReservas.salirDeCola(reserva.idCola));
        this.modalAccion.set(null);
        this._toast.success(
          res?.mensaje ?? 'Has salido de la lista de espera correctamente.',
          'Cola de espera'
        );
        await this.refrescarEstado(t.id);
      }
    } catch (error: unknown) {
      if (accion === 'RESERVAR_PLAZA') {
        const code = extractApiErrorCode(error);
        const msg = extractApiErrorMessage(error, 'No se pudo completar la reserva.');
        this.modalAccion.set(null);

        if (code === 'PLAZAS_AGOTADAS') {
          this._toast.warning(msg, 'Sin plazas disponibles');
          await this.refrescarEstado(t.id);
        } else if (code === 'RESERVA_DUPLICADA') {
          this._toast.warning(msg, 'Reserva existente');
          await this.refrescarEstado(t.id);
        } else if (code === 'TRAYECTO_PROPIO') {
          this._toast.warning(msg, 'Acción no permitida');
        } else if (error instanceof HttpErrorResponse && error.status === 409) {
          this._toast.warning(msg, 'Reserva no disponible');
          await this.refrescarEstado(t.id);
        } else {
          this._toast.error(msg, 'Error al reservar');
        }
        return;
      }

      const fallbacks: Record<Exclude<AccionModalDetalle, null>, string> = {
        ELIMINAR_TRAYECTO: 'No se pudo eliminar el trayecto.',
        FINALIZAR_TRAYECTO: 'No se pudo finalizar el trayecto.',
        CANCELAR_RESERVA: 'No se pudo cancelar tu reserva.',
        SALIR_COLA: 'No se pudo salir de la lista de espera.',
        UNIRSE_COLA: 'No se pudo entrar en la lista de espera.',
        RESERVAR_PLAZA: 'No se pudo completar la reserva.',
      };
      const msg = extractApiErrorMessage(error, fallbacks[accion]);
      this._toast.error(msg, 'Error');
      if (accion === 'UNIRSE_COLA') {
        this.modalAccion.set(null);
        await this.refrescarEstado(t.id);
      }
    } finally {
      this.isProcessingAction.set(false);
    }
  }

  formatFecha(fechaIso: string): string {
    return formatFechaHoraEs(fechaIso);
  }

  getModalidadTexto(modalidad: string): string {
    return getModalidadLabel(modalidad);
  }

  getTurnoTexto(turno: string | null): string {
    return getTurnoLabel(turno);
  }

  getDiasBadges(diasSemana: string | null): string[] {
    return getDiasSemanaLabels(diasSemana);
  }
}
