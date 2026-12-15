import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MiReservaDto, PasajerosTrayectoDto } from '../../models/reserva';
import { TrayectoResumenDto } from '../../models/trayecto';
import { CrearValoracion } from '../../models/valoracion';
import { ServiceAuth } from '../../services/service.auth';
import { ServiceReservas } from '../../services/service.reservas';
import { ServiceSignalR } from '../../services/service.signalr';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ToastService } from '../../services/service.toast';
import { ServiceValoraciones } from '../../services/service.valoraciones';
import {
  buildWhatsAppUrl,
  extractApiErrorMessage,
  formatFechaHoraEs,
  getDiasSemanaLabels,
  getModalidadLabel,
  getTurnoLabel,
} from '../../utils/trayecto.helpers';

type ActivityTab = 'reservas' | 'viajes';

interface ModalActividadState {
  tipo: 'CANCELAR_RESERVA' | 'SALIR_COLA' | 'ELIMINAR_VIAJE';
  idObjetivo: number;
  trayectoId?: number;
  tituloRuta: string;
  subtituloFecha: string;
}

@Component({
  selector: 'app-mi-actividad-component',
  standalone: false,
  templateUrl: './mi-actividad-component.html',
})
export class MiActividadComponent implements OnInit, OnDestroy {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceAuth = inject(ServiceAuth);
  private readonly _serviceReservas = inject(ServiceReservas);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _serviceValoraciones = inject(ServiceValoraciones);
  private readonly _signalr = inject(ServiceSignalR);
  private readonly _toast = inject(ToastService);

  private readonly _trayectosSuscritos = new Set<number>();

  public readonly activeTab = signal<ActivityTab>('reservas');
  public readonly mostrarHistoricoReservas = signal(false);
  public readonly mostrarHistoricoViajes = signal(false);

  public readonly isLoadingReservas = signal(true);
  public readonly isRefreshingReservas = signal(false);
  public readonly errorReservas = signal('');
  public readonly reservas = signal<MiReservaDto[]>([]);

  public readonly isLoadingViajes = signal(true);
  public readonly isRefreshingViajes = signal(false);
  public readonly errorViajes = signal('');
  public readonly viajes = signal<TrayectoResumenDto[]>([]);

  public readonly expandedViajeId = signal<number | null>(null);
  public readonly pasajerosCache = signal<Record<number, PasajerosTrayectoDto>>({});
  public readonly loadingPasajerosIds = signal<Set<number>>(new Set());
  public readonly errorPasajeros = signal<Record<number, string>>({});

  public readonly failedImages = signal<Set<string>>(new Set());

  public readonly modalState = signal<ModalActividadState | null>(null);
  public readonly isProcessingModal = signal(false);

  // Estado de valoraciones (integrado de la compañera)
  public readonly trayectosValorados = signal<Set<number>>(new Set());
  public readonly modalValoracionAbierto = signal(false);
  public readonly reservaSeleccionada = signal<MiReservaDto | null>(null);
  public readonly puntuacionSeleccionada = signal(0);
  public readonly comentarioValoracion = signal('');
  public readonly etiquetasSeleccionadas = signal<string[]>([]);
  public readonly etiquetasDisponibles = ['Puntual', 'Majo', 'Buen coche'] as const;
  public readonly enviandoValoracion = signal(false);
  public readonly errorValoracion = signal('');

  public readonly reservasActivas = computed(() =>
    this.reservas()
      .filter((r) => this.esReservaActiva(r))
      .sort((a, b) => new Date(a.fechaHoraSalida).getTime() - new Date(b.fechaHoraSalida).getTime())
  );

  public readonly reservasHistorico = computed(() =>
    this.reservas()
      .filter((r) => !this.esReservaActiva(r))
      .sort((a, b) => new Date(b.fechaHoraSalida).getTime() - new Date(a.fechaHoraSalida).getTime())
  );

  public readonly reservasMostradas = computed(() =>
    this.mostrarHistoricoReservas() ? this.reservasHistorico() : this.reservasActivas()
  );

  public readonly viajesActivos = computed(() =>
    this.viajes()
      .filter((v) => this.esViajeActivo(v))
      .sort((a, b) => new Date(a.fechaHoraSalida).getTime() - new Date(b.fechaHoraSalida).getTime())
  );

  public readonly viajesHistorico = computed(() =>
    this.viajes()
      .filter((v) => !this.esViajeActivo(v))
      .sort((a, b) => new Date(b.fechaHoraSalida).getTime() - new Date(a.fechaHoraSalida).getTime())
  );

  public readonly viajesMostrados = computed(() =>
    this.mostrarHistoricoViajes() ? this.viajesHistorico() : this.viajesActivos()
  );

  public readonly modalConfig = computed(() => {
    const state = this.modalState();
    if (!state) {
      return {
        title: '',
        description: '',
        confirmText: 'Confirmar',
        loadingText: 'Procesando...',
        variant: 'danger' as const,
      };
    }
    if (state.tipo === 'CANCELAR_RESERVA') {
      return {
        title: '¿Cancelar esta reserva?',
        description:
          'Liberarás tu plaza. Si hay lista de espera, el primero en la cola ocupará tu lugar automáticamente.',
        confirmText: 'Cancelar reserva',
        loadingText: 'Cancelando...',
        variant: 'warning' as const,
      };
    }
    if (state.tipo === 'SALIR_COLA') {
      return {
        title: '¿Salir de la lista de espera?',
        description: 'Renunciarás a tu turno actual en la cola FIFO para este viaje.',
        confirmText: 'Salir de la cola',
        loadingText: 'Saliendo...',
        variant: 'warning' as const,
      };
    }
    return {
      title: '¿Cancelar este trayecto?',
      description: 'Esta acción es irreversible y cambiará el estado del trayecto a Cancelado.',
      confirmText: 'Cancelar trayecto',
      loadingText: 'Cancelando...',
      variant: 'danger' as const,
    };
  });

  ngOnInit(): void {
    this._signalr.onPlazasActualizadas
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((evento) => {
        this.viajes.update((prev) =>
          prev.map((v) =>
            v.id === evento.trayectoId
              ? {
                  ...v,
                  plazasDisponibles: evento.plazasDisponibles,
                  estado: evento.estadoTrayecto,
                }
              : v
          )
        );
        this.reservas.update((prev) =>
          prev.map((r) =>
            r.trayectoId === evento.trayectoId
              ? {
                  ...r,
                  plazasDisponibles: evento.plazasDisponibles,
                  estadoTrayecto: evento.estadoTrayecto,
                }
              : r
          )
        );
      });

    this._signalr.onNuevaReserva
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        void this.cargarViajes(false);
      });

    this._signalr.onPromocionCola
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        void this.cargarReservas(false);
        void this.cargarViajes(false);
      });

    this._signalr.onTrayectoCancelado
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        void this.cargarReservas(false);
        void this.cargarViajes(false);
      });

    this._route.queryParamMap.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((params) => {
      const tab = params.get('tab');
      this.activeTab.set(tab === 'viajes' ? 'viajes' : 'reservas');
    });

    void this.cargarReservas();
    void this.cargarViajes();
  }

  ngOnDestroy(): void {
    this._trayectosSuscritos.forEach((id) => {
      void this._signalr.salirDeTrayecto(id);
    });
    this._trayectosSuscritos.clear();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.modalValoracionAbierto() && !this.enviandoValoracion()) {
      this.cerrarModalValoracion();
    }
  }

  cambiarTab(tab: ActivityTab): void {
    this.activeTab.set(tab);
    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams: { tab },
      queryParamsHandling: 'merge',
    });

    if (tab === 'reservas' && !this.isLoadingReservas()) {
      void this.cargarReservas(false);
    } else if (tab === 'viajes' && !this.isLoadingViajes()) {
      void this.cargarViajes(false);
    }
  }

  async cargarReservas(showLoader = true): Promise<void> {
    if (showLoader) {
      this.isLoadingReservas.set(true);
      this.errorReservas.set('');
    } else {
      this.isRefreshingReservas.set(true);
    }

    try {
      const data = await this._serviceReservas.getMisReservas();
      this.reservas.set(data);
      this.errorReservas.set('');
      this.sincronizarSuscripcionesSignalR();
      void this.comprobarValoracionesExistentes(data);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudieron cargar tus reservas.');
      if (showLoader || this.reservas().length === 0) {
        this.errorReservas.set(msg);
      }
      this._toast.error(msg, 'Error al cargar reservas');
    } finally {
      if (showLoader) {
        this.isLoadingReservas.set(false);
      } else {
        this.isRefreshingReservas.set(false);
      }
    }
  }

  async cargarViajes(showLoader = true): Promise<void> {
    if (showLoader) {
      this.isLoadingViajes.set(true);
      this.errorViajes.set('');
    } else {
      this.isRefreshingViajes.set(true);
    }

    try {
      const data = await this._serviceTrayectos.getMisViajes();
      const expandedId = this.expandedViajeId();

      this.viajes.set(data);
      this.errorViajes.set('');
      this.pasajerosCache.set({});
      this.errorPasajeros.set({});
      this.sincronizarSuscripcionesSignalR();

      if (expandedId !== null && data.some((v) => v.id === expandedId)) {
        void this.cargarPasajeros(expandedId);
      } else if (expandedId !== null) {
        this.expandedViajeId.set(null);
      }
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudieron cargar tus viajes publicados.');
      if (showLoader || this.viajes().length === 0) {
        this.errorViajes.set(msg);
      }
      this._toast.error(msg, 'Error al cargar viajes');
    } finally {
      if (showLoader) {
        this.isLoadingViajes.set(false);
      } else {
        this.isRefreshingViajes.set(false);
      }
    }
  }

  // --- VALORACIONES ---

  private async comprobarValoracionesExistentes(reservasList: MiReservaDto[]): Promise<void> {
    const usuarioId = this._serviceAuth.currentUser()?.idUsuario;
    if (!usuarioId) {
      return;
    }

    const conductoresIds = [
      ...new Set(
        reservasList
          .filter(
            (r) =>
              r.estado === 'Confirmada' &&
              r.estadoTrayecto === 'Finalizado' &&
              typeof r.conductorIdUsuario === 'number'
          )
          .map((r) => r.conductorIdUsuario as number)
      ),
    ];

    if (conductoresIds.length === 0) {
      return;
    }

    await Promise.all(
      conductoresIds.map(async (conductorId) => {
        try {
          const resumen = await this._serviceValoraciones.getResenasConductor(conductorId);
          const nuevosIds = (resumen?.resenas ?? [])
            .filter((resena) => resena.pasajeroUsuarioId === usuarioId)
            .map((resena) => resena.trayectoId);

          if (nuevosIds.length > 0) {
            this.trayectosValorados.update((prev) => {
              const next = new Set(prev);
              nuevosIds.forEach((id) => next.add(id));
              return next;
            });
          }
        } catch {
          // Consulta auxiliar silenciosa: no bloquea la vista si falla
        }
      })
    );
  }

  puedeValorar(reserva: MiReservaDto): boolean {
    return (
      reserva.estado === 'Confirmada' &&
      reserva.estadoTrayecto === 'Finalizado' &&
      !this.trayectosValorados().has(reserva.trayectoId)
    );
  }

  yaValorado(trayectoId: number): boolean {
    return this.trayectosValorados().has(trayectoId);
  }

  abrirModalValoracion(reserva: MiReservaDto): void {
    if (!this.puedeValorar(reserva)) {
      return;
    }

    this.reservaSeleccionada.set(reserva);
    this.puntuacionSeleccionada.set(0);
    this.comentarioValoracion.set('');
    this.etiquetasSeleccionadas.set([]);
    this.errorValoracion.set('');
    this.modalValoracionAbierto.set(true);
  }

  cerrarModalValoracion(): void {
    if (this.enviandoValoracion()) {
      return;
    }
    this.modalValoracionAbierto.set(false);
    this.reservaSeleccionada.set(null);
    this.errorValoracion.set('');
  }

  seleccionarPuntuacion(puntuacion: number): void {
    this.puntuacionSeleccionada.set(puntuacion);
    if (this.errorValoracion()) {
      this.errorValoracion.set('');
    }
  }

  getTextoPuntuacion(puntuacion: number): string {
    switch (puntuacion) {
      case 1:
        return 'Muy mejorable';
      case 2:
        return 'Podría mejorar';
      case 3:
        return 'Bien';
      case 4:
        return 'Muy bien';
      case 5:
        return 'Excelente';
      default:
        return 'Selecciona de 1 a 5 estrellas';
    }
  }

  toggleEtiqueta(etiqueta: string): void {
    this.etiquetasSeleccionadas.update((prev) =>
      prev.includes(etiqueta) ? prev.filter((item) => item !== etiqueta) : [...prev, etiqueta]
    );
  }

  isEtiquetaSeleccionada(etiqueta: string): boolean {
    return this.etiquetasSeleccionadas().includes(etiqueta);
  }

  onComentarioInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement | null;
    this.comentarioValoracion.set(target?.value ?? '');
  }

  async enviarValoracion(): Promise<void> {
    const reserva = this.reservaSeleccionada();
    if (!reserva || this.enviandoValoracion()) {
      return;
    }

    const puntuacion = this.puntuacionSeleccionada();
    if (puntuacion < 1 || puntuacion > 5) {
      this.errorValoracion.set('Selecciona una puntuación de 1 a 5 estrellas.');
      return;
    }

    const comentario = this.comentarioValoracion().trim();
    if (comentario.length > 500) {
      this.errorValoracion.set('El comentario no puede superar los 500 caracteres.');
      return;
    }

    const payload: CrearValoracion = {
      trayectoId: reserva.trayectoId,
      puntuacion,
      comentario: comentario || null,
      tags: this.etiquetasSeleccionadas().join(',') || null,
    };

    this.enviandoValoracion.set(true);
    this.errorValoracion.set('');

    try {
      const resena = await this._serviceValoraciones.crearValoracion(payload);
      this.trayectosValorados.update((prev) => {
        const next = new Set(prev);
        next.add(resena?.trayectoId ?? reserva.trayectoId);
        return next;
      });
      this.modalValoracionAbierto.set(false);
      this.reservaSeleccionada.set(null);
      this._toast.success('Gracias por valorar tu viaje.', 'Valoración enviada');
    } catch (error: unknown) {
      const msg =
        error instanceof HttpErrorResponse && error.status === 400
          ? 'No se pudo registrar la valoración. Comprueba que el viaje esté finalizado o que no lo hayas valorado antes.'
          : extractApiErrorMessage(error, 'No se pudo enviar tu valoración. Inténtalo de nuevo.');
      this.errorValoracion.set(msg);
    } finally {
      this.enviandoValoracion.set(false);
    }
  }

  // --- PASAJEROS Y COLA (CONDUCTOR) ---

  async togglePasajeros(trayectoId: number): Promise<void> {
    if (this.expandedViajeId() === trayectoId) {
      this.expandedViajeId.set(null);
      return;
    }

    this.expandedViajeId.set(trayectoId);
    await this.cargarPasajeros(trayectoId);
  }

  async cargarPasajeros(trayectoId: number): Promise<void> {
    if (this.loadingPasajerosIds().has(trayectoId)) {
      return;
    }

    this.loadingPasajerosIds.update((prev) => {
      const next = new Set(prev);
      next.add(trayectoId);
      return next;
    });
    this.errorPasajeros.update((prev) => {
      const next = { ...prev };
      delete next[trayectoId];
      return next;
    });

    try {
      const data = await this._serviceTrayectos.getPasajerosTrayecto(trayectoId);
      this.pasajerosCache.update((prev) => ({
        ...prev,
        [trayectoId]: data,
      }));
      this.viajes.update((prev) =>
        prev.map((v) =>
          v.id === trayectoId
            ? {
                ...v,
                plazasTotales: data.plazasTotales,
                plazasDisponibles: data.plazasDisponibles,
                estado: data.estado,
              }
            : v
        )
      );
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(
        error,
        'No se pudo cargar la lista de pasajeros.',
        'No se ha encontrado el trayecto solicitado.'
      );
      this.errorPasajeros.update((prev) => ({
        ...prev,
        [trayectoId]: msg,
      }));
      this._toast.error(msg, 'Error al cargar pasajeros');
    } finally {
      this.loadingPasajerosIds.update((prev) => {
        const next = new Set(prev);
        next.delete(trayectoId);
        return next;
      });
    }
  }

  isLoadingPasajeros(trayectoId: number): boolean {
    return this.loadingPasajerosIds().has(trayectoId);
  }

  // --- MODALES DE ACCIÓN (CANCELAR RESERVA / SALIR COLA / CANCELAR VIAJE) ---

  abrirModalCancelarReserva(item: MiReservaDto): void {
    if (item.idReserva == null) {
      return;
    }
    this.modalState.set({
      tipo: 'CANCELAR_RESERVA',
      idObjetivo: item.idReserva,
      tituloRuta: `${item.origen} → ${item.destino}`,
      subtituloFecha: this.formatFecha(item.fechaHoraSalida),
    });
  }

  abrirModalSalirCola(item: MiReservaDto): void {
    if (item.idCola == null) {
      return;
    }
    this.modalState.set({
      tipo: 'SALIR_COLA',
      idObjetivo: item.idCola,
      tituloRuta: `${item.origen} → ${item.destino}`,
      subtituloFecha: this.formatFecha(item.fechaHoraSalida),
    });
  }

  abrirModalEliminarViaje(viaje: TrayectoResumenDto): void {
    this.modalState.set({
      tipo: 'ELIMINAR_VIAJE',
      idObjetivo: viaje.id,
      trayectoId: viaje.id,
      tituloRuta: `${viaje.origen} → ${viaje.destino}`,
      subtituloFecha: this.formatFecha(viaje.fechaHoraSalida),
    });
  }

  cerrarModal(): void {
    if (this.isProcessingModal()) {
      return;
    }
    this.modalState.set(null);
  }

  async confirmarModal(): Promise<void> {
    const state = this.modalState();
    if (!state || this.isProcessingModal()) {
      return;
    }

    this.isProcessingModal.set(true);

    try {
      if (state.tipo === 'CANCELAR_RESERVA') {
        await this._serviceReservas.cancelarReserva(state.idObjetivo);
        this.modalState.set(null);
        this._toast.success('Tu reserva ha sido cancelada.', 'Reserva cancelada');
        this.pasajerosCache.set({});
        this.errorPasajeros.set({});
        await Promise.all([this.cargarReservas(false), this.cargarViajes(false)]);
        return;
      }

      if (state.tipo === 'SALIR_COLA') {
        const res = await this._serviceReservas.salirDeCola(state.idObjetivo);
        this.modalState.set(null);
        this._toast.success(
          res?.mensaje ?? 'Has salido de la lista de espera correctamente.',
          'Lista de espera'
        );
        this.pasajerosCache.set({});
        this.errorPasajeros.set({});
        await Promise.all([this.cargarReservas(false), this.cargarViajes(false)]);
        return;
      }

      await this._serviceTrayectos.eliminarTrayecto(state.idObjetivo);
      this.modalState.set(null);
      if (this.expandedViajeId() === state.idObjetivo) {
        this.expandedViajeId.set(null);
      }
      this.pasajerosCache.update((prev) => {
        const next = { ...prev };
        delete next[state.idObjetivo];
        return next;
      });
      this._toast.success('El trayecto ha sido cancelado.', 'Trayecto cancelado');
      await Promise.all([this.cargarViajes(false), this.cargarReservas(false)]);
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudo completar la operación.');
      this._toast.error(msg, 'Error');
    } finally {
      this.isProcessingModal.set(false);
    }
  }

  // --- HELPERS VISUALES (ESTILO CLARO T-LLEVO) ---

  esReservaActiva(item: MiReservaDto): boolean {
    const estadoOk = item.estado === 'Confirmada' || item.estado === 'EnEspera';
    const trayectoOk = item.estadoTrayecto !== 'Finalizado' && item.estadoTrayecto !== 'Cancelado';
    return estadoOk && trayectoOk;
  }

  esViajeActivo(viaje: TrayectoResumenDto): boolean {
    return viaje.estado !== 'Finalizado' && viaje.estado !== 'Cancelado';
  }

  getReservaTrackKey(item: MiReservaDto): string {
    return `${item.tipoEntrada}-${item.id}`;
  }

  marcarImagenFallida(key: string): void {
    this.failedImages.update((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }

  hasFailedImage(key: string): boolean {
    return this.failedImages().has(key);
  }

  getWhatsAppLink(telefono: string | null | undefined, origen: string, destino: string): string | null {
    return buildWhatsAppUrl(telefono, `Hola, te escribo por el trayecto ${origen} → ${destino} en T-Llevo.`);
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

  getEstadoTrayectoInfo(
    estado: string,
    plazasDisponibles?: number
  ): { label: string; classes: string } {
    if (estado === 'Cancelado') {
      return {
        label: 'Cancelado',
        classes: 'bg-rose-50 border-rose-200 text-[#c81e1e]',
      };
    }
    if (estado === 'Finalizado') {
      return {
        label: 'Finalizado',
        classes: 'bg-neutral-100 border-neutral-200 text-neutral-600',
      };
    }
    if (estado === 'Completo' || plazasDisponibles === 0) {
      return {
        label: 'Completo',
        classes: 'bg-amber-50 border-amber-200 text-amber-800',
      };
    }
    return {
      label: 'Activo',
      classes: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    };
  }

  getEstadoReservaInfo(estado: string): { label: string; classes: string } {
    switch (estado) {
      case 'Confirmada':
        return {
          label: 'Confirmada',
          classes: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        };
      case 'EnEspera':
        return {
          label: 'En espera',
          classes: 'bg-amber-50 border-amber-200 text-amber-800',
        };
      case 'Promocionado':
        return {
          label: 'Promocionado',
          classes: 'bg-neutral-900 border-neutral-900 text-white',
        };
      case 'Cancelada':
        return {
          label: 'Cancelada',
          classes: 'bg-rose-50 border-rose-200 text-[#c81e1e]',
        };
      default:
        return {
          label: estado,
          classes: 'bg-neutral-100 border-neutral-200 text-neutral-700',
        };
    }
  }

  getDiasBadges(diasSemana: string | null): string[] {
    return getDiasSemanaLabels(diasSemana);
  }

  private sincronizarSuscripcionesSignalR(): void {
    const nextIds = new Set<number>();

    this.reservas().forEach((r) => {
      if (this.esReservaActiva(r)) {
        nextIds.add(r.trayectoId);
      }
    });

    this.viajes().forEach((v) => {
      if (this.esViajeActivo(v)) {
        nextIds.add(v.id);
      }
    });

    this._trayectosSuscritos.forEach((id) => {
      if (!nextIds.has(id)) {
        this._trayectosSuscritos.delete(id);
        void this._signalr.salirDeTrayecto(id);
      }
    });

    nextIds.forEach((id) => {
      if (!this._trayectosSuscritos.has(id)) {
        this._trayectosSuscritos.add(id);
        void this._signalr.unirseATrayecto(id);
      }
    });
  }
}