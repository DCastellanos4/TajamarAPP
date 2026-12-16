import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MiReservaDto } from '../../models/reserva';
import { TrayectoDetalleDto } from '../../models/trayecto';
import { ResumenResenasConductor } from '../../models/valoracion';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceReservas } from '../../services/service.reservas';
import { ServiceSignalR } from '../../services/service.signalr';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ToastService } from '../../services/service.toast';
import { ServiceValoraciones } from '../../services/service.valoraciones';
import {
  extractApiErrorCode,
  extractApiErrorMessage,
  formatFechaHoraEs,
  getDiasSemanaLabels,
  getEstadoBadge,
  getModalidadLabel,
  getTurnoLabel,
} from '../../utils/trayecto.helpers';

type AccionModalDetalle =
  | 'ELIMINAR_TRAYECTO'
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
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _serviceReservas = inject(ServiceReservas);
  private readonly _serviceValoraciones = inject(ServiceValoraciones);
  private readonly _signalr = inject(ServiceSignalR);
  private readonly _authState = inject(ServiceAuth);
  private readonly _toast = inject(ToastService);

  private _trayectoSuscritoId: number | null = null;
  private _pulseTimer: ReturnType<typeof setTimeout> | null = null;

  public readonly logged = this._authState.logged;
  public readonly currentUser = this._authState.currentUser;

  public readonly trayectoId = signal<number | null>(null);
  public readonly isLoading = signal(true);
  public readonly notFound = signal(false);
  public readonly loadError = signal('');
  public readonly imageError = signal(false);
  public readonly trayecto = signal<TrayectoDetalleDto | null>(null);
  public readonly seatsJustUpdated = signal(false);

  public readonly resumenResenas = signal<ResumenResenasConductor | null>(null);
  public readonly isLoadingResenas = signal(false);
  public readonly resenasError = signal('');

  public readonly miReservaActiva = signal<MiReservaDto | null>(null);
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
    return t.estado === 'Activo' || t.estado === 'Completo';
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

    if (accion === 'RESERVAR_PLAZA') {
      const infoItems: string[] = [];
      if (t?.estimacionCoste) {
        const costeFormateado = new Intl.NumberFormat('es-ES', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(t.estimacionCoste.costePorPlaza);
        infoItems.push(
          `Aportación estimada por plaza: ${costeFormateado} € (acordada por Bizum con el conductor).`
        );
      }
      infoItems.push(
        'Se bloqueará 1 plaza a tu nombre y se actualizará el contador de plazas disponibles.'
      );
      infoItems.push(
        'Podrás consultar los datos de contacto o cancelar tu reserva en cualquier momento desde Mi actividad.'
      );

      return {
        title: '¿Confirmar tu reserva de plaza?',
        description: 'Revisa los detalles antes de reservar tu plaza en este trayecto:',
        highlightTitle,
        highlightSubtitle,
        infoItems,
        confirmText: 'Confirmar reserva',
        loadingText: 'Reservando...',
        variant: 'info' as const,
      };
    }

    if (accion === 'UNIRSE_COLA') {
      return {
        title: '¿Cómo funciona la lista de espera?',
        description: 'Este trayecto está completo ahora mismo. Así se asignan las plazas si se libera alguna:',
        highlightTitle,
        highlightSubtitle,
        infoItems: [
          'Entras en la lista de espera por estricto orden de llegada (FIFO).',
          'Si un pasajero con plaza confirmada cancela su reserva, la primera persona de la cola pasa a confirmada automáticamente.',
          'Puedes consultar tu posición o salir de la cola en cualquier momento desde Mi actividad.',
        ] as string[],
        confirmText: 'Entendido, unirme',
        loadingText: 'Uniéndome...',
        variant: 'info' as const,
      };
    }

    if (accion === 'CANCELAR_RESERVA') {
      return {
        title: '¿Cancelar tu reserva?',
        description: 'Liberarás tu plaza. Si hay alumnos en lista de espera, el primero pasará a confirmada.',
        highlightTitle,
        highlightSubtitle,
        infoItems: [] as string[],
        confirmText: 'Cancelar reserva',
        loadingText: 'Cancelando...',
        variant: 'warning' as const,
      };
    }

    if (accion === 'SALIR_COLA') {
      return {
        title: '¿Salir de la lista de espera?',
        description: 'Perderás tu posición actual en la cola FIFO para este trayecto.',
        highlightTitle,
        highlightSubtitle,
        infoItems: [] as string[],
        confirmText: 'Salir de la cola',
        loadingText: 'Saliendo...',
        variant: 'warning' as const,
      };
    }

    return {
      title: '¿Eliminar este trayecto?',
      description: 'Esta acción es irreversible y cancelará el viaje publicado para los pasajeros.',
      highlightTitle,
      highlightSubtitle,
      infoItems: [] as string[],
      confirmText: 'Eliminar trayecto',
      loadingText: 'Eliminando...',
      variant: 'danger' as const,
    };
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
          this.trayecto.update((actual) =>
            actual ? { ...actual, plazasDisponibles: 0, estado: 'Cancelado' } : actual
          );
          void this.refrescarEstado(id);
        }
      });

    this._route.paramMap.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((params) => {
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
    this.actualizarSuscripcionSignalR(null);
  }

  async cargarDetalle(id: number): Promise<void> {
    this.isLoading.set(true);
    this.notFound.set(false);
    this.loadError.set('');
    this.imageError.set(false);

    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(id);
      this.trayecto.set(detalle);
      await Promise.all([
        this.cargarEstadoReservaUsuario(id),
        this.cargarResenasConductor(detalle.conductor.idUsuario),
      ]);
    } catch (error: unknown) {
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
      this.isLoading.set(false);
    }
  }

  async cargarResenasConductor(conductorId: number): Promise<void> {
    this.isLoadingResenas.set(true);
    this.resenasError.set('');

    try {
      const resenas = await this._serviceValoraciones.getResenasConductor(conductorId);
      this.resumenResenas.set(resenas);
    } catch (error: unknown) {
      this.resenasError.set(
        extractApiErrorMessage(error, 'No se pudieron cargar las opiniones de este conductor.')
      );
    } finally {
      this.isLoadingResenas.set(false);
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
    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(id);
      if (this.trayectoId() === id) {
        this.trayecto.set(detalle);
        await this.cargarEstadoReservaUsuario(id);
      }
    } catch {
      await this.cargarDetalle(id);
    }
  }

  private async refrescarDetalleSilencioso(id: number): Promise<void> {
    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(id);
      if (this.trayectoId() === id) {
        this.trayecto.set({
          ...detalle,
          plazasDisponibles: detalle.estado === 'Cancelado' ? 0 : detalle.plazasDisponibles,
        });
        this.activarPulsoPlazas();
      }
    } catch {
      return;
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

  private async cargarEstadoReservaUsuario(trayectoId: number): Promise<void> {
    if (!this.logged()) {
      this.miReservaActiva.set(null);
      return;
    }

    try {
      const reservas = await this._serviceReservas.getMisReservas();
      const confirmada = reservas.find(
        (r) => r.trayectoId === trayectoId && r.estado === 'Confirmada'
      );
      const enCola = reservas.find(
        (r) => r.trayectoId === trayectoId && r.estado === 'EnEspera'
      );
      this.miReservaActiva.set(confirmada ?? enCola ?? null);
    } catch {
      this.miReservaActiva.set(null);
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
        await this._serviceReservas.reservarPlaza(t.id);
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
        const res = await this._serviceReservas.unirseACola(t.id);
        this.modalAccion.set(null);
        this._toast.success(
          `Has entrado en la lista de espera (posición #${res.posicion}).`,
          'Lista de espera'
        );
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'ELIMINAR_TRAYECTO') {
        await this._serviceTrayectos.eliminarTrayecto(t.id);
        this.modalAccion.set(null);
        this._toast.success(
          'El trayecto ha sido cancelado y eliminado de la oferta.',
          'Trayecto eliminado'
        );
        await this._router.navigate(['/trayectos']);
        return;
      }

      if (accion === 'CANCELAR_RESERVA' && reserva?.idReserva != null) {
        await this._serviceReservas.cancelarReserva(reserva.idReserva);
        this.modalAccion.set(null);
        this._toast.success('Tu reserva ha sido cancelada.', 'Reserva cancelada');
        await this.refrescarEstado(t.id);
        return;
      }

      if (accion === 'SALIR_COLA' && reserva?.idCola != null) {
        const res = await this._serviceReservas.salirDeCola(reserva.idCola);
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
        } else {
          this._toast.error(msg, 'Error al reservar');
        }
        return;
      }

      const fallbacks: Record<Exclude<AccionModalDetalle, null>, string> = {
        ELIMINAR_TRAYECTO: 'No se pudo eliminar el trayecto.',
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

  getEstadoInfo(estado: string, plazasDisponibles: number): { label: string; classes: string } {
    const label = getEstadoBadge(estado, plazasDisponibles).label;
    if (estado === 'Cancelado') {
      return {
        label,
        classes: 'bg-rose-50 border-rose-200 text-[#c81e1e]',
      };
    }
    if (estado === 'Finalizado') {
      return {
        label,
        classes: 'bg-[#f3f3f3] border-neutral-200 text-neutral-700',
      };
    }
    if (plazasDisponibles === 0 || estado === 'Completo') {
      return {
        label,
        classes: 'bg-amber-50 border-amber-200 text-amber-900',
      };
    }
    return {
      label,
      classes: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    };
  }

  getDiasBadges(diasSemana: string | null): string[] {
    return getDiasSemanaLabels(diasSemana);
  }
}