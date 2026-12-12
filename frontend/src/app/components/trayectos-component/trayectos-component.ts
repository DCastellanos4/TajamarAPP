import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import { ToastService } from 'ngx-yet-another-toast-library';
import {
  FiltroTrayectos,
  MODALIDAD_OPCIONES,
  TIPO_TRAYECTO_OPCIONES,
  TURNO_OPCIONES,
  TrayectoResumenDtoResultadoPaginadoDto,
} from '../../models/trayecto';
import { ServiceTrayectos } from '../../services/service.trayectos';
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
export class TrayectosComponent implements OnInit {
  private readonly _fb = inject(FormBuilder);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _serviceTrayectos = inject(ServiceTrayectos);
  private readonly _toast = inject(ToastService);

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

  ngOnInit(): void {
    this.filtrosForm.valueChanges.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
      this.actualizarContadorFiltrosAvanzados();
    });

    this._route.queryParamMap
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((params) => {
        this.hidratarDesdeQueryParams(params);
        void this.cargarTrayectos();
      });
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
      this.resultado.set(res);
      this.failedImages.set(new Set());
    } catch (error: unknown) {
      const msg = extractApiErrorMessage(error, 'No se pudieron cargar los trayectos.');
      this.loadError.set(msg);
      this._toast.error(msg, 'Error al cargar trayectos');
    } finally {
      this.isLoading.set(false);
    }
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
