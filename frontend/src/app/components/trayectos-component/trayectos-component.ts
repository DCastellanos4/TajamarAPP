import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import {
  FiltroTrayectos,
  MODALIDAD_OPCIONES,
  TIPO_TRAYECTO_OPCIONES,
  TURNO_OPCIONES,
  TrayectoResumenDtoResultadoPaginadoDto,
} from '../../models/trayecto';
import { ServiceSignalR } from '../../services/service.signalr';
import { ServiceTrayectos } from '../../services/service.trayectos';
import { ToastService } from '../../services/service.toast';
import {
  extractApiErrorMessage,
  formatFechaHoraEs,
  getDiasSemanaLabels,
  getEstadoBadge,
  getModalidadLabel,
  getTurnoLabel,
} from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-trayectos-component',
  standalone: false,
  styleUrl: './trayectos-component.css',
  templateUrl: './trayectos-component.html',
})
export class TrayectosComponent implements OnInit, OnDestroy {
  private readonly _fb = inject(FormBuilder);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _signalr = inject(ServiceSignalR);
  private readonly _toast = inject(ToastService);

  private readonly _trayectosSuscritos = new Set<number>();
  private readonly _pulseTimers = new Map<number, ReturnType<typeof setTimeout>>();

  public readonly tipoTrayectoOpciones = TIPO_TRAYECTO_OPCIONES;
  public readonly modalidadOpciones = MODALIDAD_OPCIONES;
  public readonly turnoOpciones = TURNO_OPCIONES;
  public readonly skeletonPlaceholders = [1, 2, 3, 4, 5, 6];

  public readonly isLoading = signal(true);
  public readonly loadError = signal('');
  public readonly mostrarMasFiltros = signal(false);
  public readonly resultado = signal<TrayectoResumenDtoResultadoPaginadoDto | null>(null);
  public readonly paginaActual = signal(1);
  public readonly tamanoPagina = signal(9);
  public readonly failedImages = signal<Set<number>>(new Set());
  public readonly updatedTrayectoIds = signal<Set<number>>(new Set());

  public readonly filtrosForm = this._fb.group({
    Origen: [''],
    Destino: [''],
    Fecha: [''],
    SoloConPlazas: this._fb.nonNullable.control(false),
    TipoTrayecto: [''],
    Modalidad: [''],
    Turno: [''],
    EventoId: [''],
  });

  public readonly filtrosAvanzadosActivos = signal(0);

  public readonly trayectos = computed(() => this.resultado()?.elementos ?? []);

  private readonly _removeTimers = new Map<number, ReturnType<typeof setTimeout>>();

  public readonly removingTrayectoIds = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.filtrosForm.valueChanges.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
      this.actualizarContadorFiltrosAvanzados();
    });

    this._signalr.onPlazasActualizadas
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((evento) => {
        this.aplicarCambioPlazas(evento.trayectoId, evento.plazasDisponibles, evento.estadoTrayecto);
      });

    this._signalr.onTrayectoCancelado
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((notificacion) => {
        const rawId = notificacion.datos['trayectoId'];
        const trayectoId = typeof rawId === 'number' ? rawId : Number(rawId);
        if (Number.isInteger(trayectoId) && trayectoId > 0) {
          this.aplicarEstadoTrayecto(trayectoId, 'Cancelado');
        }
      });

    this._route.queryParamMap
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((params) => {
        this.hidratarDesdeQueryParams(params);
        void this.cargarTrayectos();
      });
  }

  ngOnDestroy(): void {
    this._pulseTimers.forEach((timer) => clearTimeout(timer));
    this._pulseTimers.clear();
    this._removeTimers.forEach((timer) => clearTimeout(timer));
    this._removeTimers.clear();
    this._trayectosSuscritos.forEach((id) => {
      void this._signalr.salirDeTrayecto(id);
    });
    this._trayectosSuscritos.clear();
  }

  aplicarFiltros(): void {
    this.navegarConFiltros(1);
  }

  toggleMasFiltros(): void {
    this.mostrarMasFiltros.update((open) => !open);
  }

  limpiarFiltros(): void {
    this.filtrosForm.reset({
      Origen: '',
      Destino: '',
      Fecha: '',
      SoloConPlazas: false,
      TipoTrayecto: '',
      Modalidad: '',
      Turno: '',
      EventoId: '',
    });
    this.actualizarContadorFiltrosAvanzados();
    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams: {},
    });
  }

  irAPagina(pagina: number): void {
    const total = this.resultado()?.totalPaginas ?? 1;
    if (pagina < 1 || pagina > total || pagina === this.paginaActual()) {
      return;
    }
    this.navegarConFiltros(pagina);
  }

  async cargarTrayectos(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set('');

    const raw = this.filtrosForm.getRawValue();
    const eventoIdNum = raw.EventoId?.toString().trim() ? Number(raw.EventoId) : null;

    const filtro: FiltroTrayectos = {
      Origen: raw.Origen?.trim() || undefined,
      Destino: raw.Destino?.trim() || undefined,
      Fecha: raw.Fecha?.trim() || undefined,
      TipoTrayecto: raw.TipoTrayecto?.trim() || undefined,
      Modalidad: raw.Modalidad?.trim() || undefined,
      Turno: raw.Turno?.trim() || undefined,
      EventoId: eventoIdNum != null && !Number.isNaN(eventoIdNum) ? eventoIdNum : null,
      SoloConPlazas: raw.SoloConPlazas ? true : undefined,
      Pagina: this.paginaActual(),
      TamanoPagina: this.tamanoPagina(),
    };

    try {
      const res = await this._serviceTrayectos.buscarTrayectos(filtro);
      this._removeTimers.forEach((timer) => clearTimeout(timer));
      this._removeTimers.clear();
      this.removingTrayectoIds.set(new Set());
      this.resultado.set(res);
      this.failedImages.set(new Set());
      this.sincronizarSuscripcionesTrayectos(res.elementos.map((t) => t.id));
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudieron cargar los trayectos.');
      this.loadError.set(msg);
      this._toast.error(msg, 'Error al cargar trayectos');
    } finally {
      this.isLoading.set(false);
    }
  }

  isRecentlyUpdated(idTrayecto: number): boolean {
    return this.updatedTrayectoIds().has(idTrayecto);
  }

  isRemoving(idTrayecto: number): boolean {
    return this.removingTrayectoIds().has(idTrayecto);
  }
  marcarImagenFallida(idTrayecto: number): void {
    this.failedImages.update((prev) => {
      const next = new Set(prev);
      next.add(idTrayecto);
      return next;
    });
  }

  hasFailedImage(idTrayecto: number): boolean {
    return this.failedImages().has(idTrayecto);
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

  getTurnoTexto(turno: string | null): string {
    return getTurnoLabel(turno);
  }

  private sincronizarSuscripcionesTrayectos(idsVisibles: number[]): void {
    const nextIds = new Set(idsVisibles);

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

  private aplicarCambioPlazas(
    trayectoId: number,
    plazasDisponibles: number,
    estadoTrayecto: string
  ): void {
    if (this.isRemoving(trayectoId)) {
      return;
    }

    const existeEnLista = this.resultado()?.elementos.some((item) => item.id === trayectoId);
    if (!existeEnLista) {
      return;
    }

    if (estadoTrayecto === 'Cancelado') {
      this.aplicarEstadoTrayecto(trayectoId, 'Cancelado');
      return;
    }

    void this.refrescarTrayectoSilencioso(trayectoId, plazasDisponibles, estadoTrayecto);
  }

  private async refrescarTrayectoSilencioso(
    trayectoId: number,
    fallbackDisponibles: number,
    fallbackEstado: string
  ): Promise<void> {
    if (this.isRemoving(trayectoId)) {
      return;
    }

    try {
      const detalle = await this._serviceTrayectos.getTrayectoPorId(trayectoId);

      if (this.isRemoving(trayectoId)) {
        return;
      }

      if (detalle.estado === 'Cancelado') {
        this.aplicarEstadoTrayecto(trayectoId, 'Cancelado');
        return;
      }

      let matched = false;

      this.resultado.update((actual) => {
        if (!actual) {
          return actual;
        }
        const elementos = actual.elementos.map((item) => {
          if (item.id !== trayectoId) {
            return item;
          }
          matched = true;
          return {
            ...item,
            origen: detalle.origen,
            destino: detalle.destino,
            fechaHoraSalida: detalle.fechaHoraSalida,
            plazasTotales: detalle.plazasTotales,
            plazasDisponibles: detalle.plazasDisponibles,
            modalidad: detalle.modalidad,
            diasSemana: detalle.diasSemana,
            turno: detalle.turno,
            estado: detalle.estado,
          };
        });
        return matched ? { ...actual, elementos } : actual;
      });

      if (matched) {
        this.activarPulso(trayectoId);
      }
    } catch {
      if (this.isRemoving(trayectoId)) {
        return;
      }

      if (fallbackEstado === 'Cancelado') {
        this.aplicarEstadoTrayecto(trayectoId, 'Cancelado');
        return;
      }

      let matched = false;

      this.resultado.update((actual) => {
        if (!actual) {
          return actual;
        }
        const elementos = actual.elementos.map((item) => {
          if (item.id !== trayectoId) {
            return item;
          }
          matched = true;
          return { ...item, plazasDisponibles: fallbackDisponibles, estado: fallbackEstado };
        });
        return matched ? { ...actual, elementos } : actual;
      });

      if (matched) {
        this.activarPulso(trayectoId);
      }
    }
  }

  private aplicarEstadoTrayecto(trayectoId: number, estado: string): void {
    if (estado === 'Cancelado') {
      this.iniciarEliminacionConFade(trayectoId);
      return;
    }

    if (this.isRemoving(trayectoId)) {
      return;
    }

    let matched = false;

    this.resultado.update((actual) => {
      if (!actual) {
        return actual;
      }
      const elementos = actual.elementos.map((item) => {
        if (item.id !== trayectoId) {
          return item;
        }
        matched = true;
        return { ...item, estado };
      });
      return matched ? { ...actual, elementos } : actual;
    });

    if (matched) {
      this.activarPulso(trayectoId);
    }
  }

  private iniciarEliminacionConFade(trayectoId: number): void {
    if (this._removeTimers.has(trayectoId)) {
      return;
    }

    let exists = false;
    this.resultado.update((actual) => {
      if (!actual) {
        return actual;
      }
      const elementos = actual.elementos.map((item) => {
        if (item.id !== trayectoId) {
          return item;
        }
        exists = true;
        return { ...item, estado: 'Cancelado', plazasDisponibles: 0 };
      });
      return exists ? { ...actual, elementos } : actual;
    });

    if (!exists) {
      return;
    }

    const pulseTimer = this._pulseTimers.get(trayectoId);
    if (pulseTimer) {
      clearTimeout(pulseTimer);
      this._pulseTimers.delete(trayectoId);
      this.updatedTrayectoIds.update((prev) => {
        const next = new Set(prev);
        next.delete(trayectoId);
        return next;
      });
    }

    if (this._trayectosSuscritos.has(trayectoId)) {
      this._trayectosSuscritos.delete(trayectoId);
      void this._signalr.salirDeTrayecto(trayectoId);
    }

    this.removingTrayectoIds.update((prev) => {
      const next = new Set(prev);
      next.add(trayectoId);
      return next;
    });

    const timer = setTimeout(() => {
      this._removeTimers.delete(trayectoId);
      this.removingTrayectoIds.update((prev) => {
        const next = new Set(prev);
        next.delete(trayectoId);
        return next;
      });

      this.resultado.update((actual) => {
        if (!actual) {
          return actual;
        }
        const elementos = actual.elementos.filter((item) => item.id !== trayectoId);
        if (elementos.length === actual.elementos.length) {
          return actual;
        }
        return {
          ...actual,
          elementos,
          totalRegistros: Math.max(0, actual.totalRegistros - 1),
        };
      });
    }, 300);

    this._removeTimers.set(trayectoId, timer);
  } 

  private activarPulso(trayectoId: number): void {
    const prevTimer = this._pulseTimers.get(trayectoId);
    if (prevTimer) {
      clearTimeout(prevTimer);
    }

    this.updatedTrayectoIds.update((prev) => {
      const next = new Set(prev);
      next.add(trayectoId);
      return next;
    });

    const timer = setTimeout(() => {
      this._pulseTimers.delete(trayectoId);
      this.updatedTrayectoIds.update((prev) => {
        const next = new Set(prev);
        next.delete(trayectoId);
        return next;
      });
    }, 1000);

    this._pulseTimers.set(trayectoId, timer);
  }

  private hidratarDesdeQueryParams(params: ParamMap): void {
    const paginaRaw = Number(params.get('Pagina'));
    const tamanoRaw = Number(params.get('TamanoPagina'));

    const pagina = Number.isInteger(paginaRaw) && paginaRaw >= 1 ? paginaRaw : 1;
    const tamano =
      Number.isInteger(tamanoRaw) && tamanoRaw >= 1 && tamanoRaw <= 100 ? tamanoRaw : 9;

    this.paginaActual.set(pagina);
    this.tamanoPagina.set(tamano);

    const tipo = params.get('TipoTrayecto') ?? '';
    const modalidad = params.get('Modalidad') ?? '';
    const turno = params.get('Turno') ?? '';
    const eventoId = params.get('EventoId') ?? '';

    this.filtrosForm.patchValue(
      {
        Origen: params.get('Origen') ?? '',
        Destino: params.get('Destino') ?? '',
        Fecha: params.get('Fecha') ?? '',
        SoloConPlazas: params.get('SoloConPlazas') === 'true',
        TipoTrayecto: tipo,
        Modalidad: modalidad,
        Turno: turno,
        EventoId: eventoId,
      },
      { emitEvent: false }
    );

    this.actualizarContadorFiltrosAvanzados();
    if (this.filtrosAvanzadosActivos() > 0) {
      this.mostrarMasFiltros.set(true);
    }
  }

  private actualizarContadorFiltrosAvanzados(): void {
    const raw = this.filtrosForm.getRawValue();
    let count = 0;
    if (raw.TipoTrayecto?.trim()) count++;
    if (raw.Modalidad?.trim()) count++;
    if (raw.Turno?.trim()) count++;
    if (raw.EventoId?.toString().trim()) count++;
    this.filtrosAvanzadosActivos.set(count);
  }

  private navegarConFiltros(pagina: number): void {
    const raw = this.filtrosForm.getRawValue();
    const queryParams: Params = {
      Origen: raw.Origen?.trim() || null,
      Destino: raw.Destino?.trim() || null,
      Fecha: raw.Fecha?.trim() || null,
      SoloConPlazas: raw.SoloConPlazas ? 'true' : null,
      TipoTrayecto: raw.TipoTrayecto?.trim() || null,
      Modalidad: raw.Modalidad?.trim() || null,
      Turno: raw.Turno?.trim() || null,
      EventoId: raw.EventoId?.toString().trim() || null,
      Pagina: pagina > 1 ? String(pagina) : null,
      TamanoPagina: this.tamanoPagina() !== 9 ? String(this.tamanoPagina()) : null,
    };

    void this._router.navigate([], {
      relativeTo: this._route,
      queryParams,
    });
  }
}