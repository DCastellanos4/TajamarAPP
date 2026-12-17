import {
  Component,
  DestroyRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { EstimacionCosteDto } from '../../models/trayecto';
import { ToastService } from '../../services/service.toast';
import {
  buildConceptoBizumCorto,
  copyTextToClipboard,
  formatEurosEs,
  formatImporteBizumCopia,
  formatNumeroEs,
  normalizeTelefonoBizum,
} from '../../utils/trayecto.helpers';

type CampoCopiadoBizum = 'telefono' | 'importe' | 'concepto' | null;

@Component({
  selector: 'app-coste-bizum-component',
  standalone: false,
  templateUrl: './coste-bizum-component.html',
})
export class CosteBizumComponent {
  private readonly _toast = inject(ToastService);
  private readonly _destroyRef = inject(DestroyRef);

  private _copyFeedbackTimer: ReturnType<typeof setTimeout> | null = null;
  private _ultimoImporteObservado: number | null = null;

  public readonly estimacionCoste = input<EstimacionCosteDto | null>(null);
  public readonly estadoTrayecto = input<string>('Activo');
  public readonly plazasTotales = input<number>(0);
  public readonly puedePagarBizum = input<boolean>(false);
  public readonly conductorNombre = input<string>('');
  public readonly destino = input<string>('');
  public readonly fechaHoraSalida = input<string | null>(null);

  public readonly modalAbierto = signal(false);
  public readonly telefonoCopiadoInicial = signal(false);
  public readonly campoCopiado = signal<CampoCopiadoBizum>(null);
  public readonly avisoCambioImporte = signal<string | null>(null);

  public readonly esCancelado = computed(() => this.estadoTrayecto() === 'Cancelado');

  public readonly mostrarBloqueBizum = computed(
    () => Boolean(this.estimacionCoste()) && this.puedePagarBizum() && !this.esCancelado()
  );

  public readonly telefonoLimpio = computed(() =>
    normalizeTelefonoBizum(this.estimacionCoste()?.telefonoBizum)
  );

  public readonly tieneTelefonoBizum = computed(() => this.telefonoLimpio().length > 0);

  public readonly personasReparto = computed(() =>
    Math.max(1, (this.estimacionCoste()?.plazasOcupadas ?? 0) + 1)
  );

  public readonly importeFormateado = computed(() =>
    formatEurosEs(this.estimacionCoste()?.costePorPlaza)
  );

  public readonly importeCopia = computed(() =>
    formatImporteBizumCopia(this.estimacionCoste()?.costePorPlaza)
  );

  public readonly totalFormateado = computed(() =>
    formatEurosEs(this.estimacionCoste()?.costeTotalTrayecto)
  );

  public readonly ahorroTaxiFormateado = computed(() =>
    formatEurosEs(this.estimacionCoste()?.ahorroEstimadoVsTaxi)
  );

  public readonly conceptoCorto = computed(() =>
    buildConceptoBizumCorto(
      this.estimacionCoste()?.conceptoBizum,
      this.destino(),
      this.fechaHoraSalida()
    )
  );

  public readonly escenarioCocheLleno = computed(() => {
    const coste = this.estimacionCoste();
    const plazas = this.plazasTotales();
    if (!coste || coste.plazasOcupadas > 0 || plazas <= 0 || coste.costeTotalTrayecto <= 0) {
      return null;
    }

    const estimado = coste.costeTotalTrayecto / (plazas + 1);
    if (estimado >= coste.costePorPlaza - 0.005) {
      return null;
    }

    return {
      importe: formatEurosEs(estimado),
      plazas,
    };
  });

  public readonly distanciaFormateada = computed(() =>
    formatNumeroEs(this.estimacionCoste()?.distanciaKm, 1)
  );

  public readonly co2Formateado = computed(() =>
    formatNumeroEs(this.estimacionCoste()?.co2AhorradoKg, 2)
  );

  constructor() {
    this._destroyRef.onDestroy(() => {
      if (this._copyFeedbackTimer) {
        clearTimeout(this._copyFeedbackTimer);
        this._copyFeedbackTimer = null;
      }
    });

    effect(() => {
      const estado = this.estadoTrayecto();
      const coste = this.estimacionCoste();
      const permitido = this.puedePagarBizum();
      const abierto = untracked(() => this.modalAbierto());

      if (!abierto) {
        this._ultimoImporteObservado = coste?.costePorPlaza ?? null;
        return;
      }

      if (estado === 'Cancelado') {
        this.modalAbierto.set(false);
        this.campoCopiado.set(null);
        this.avisoCambioImporte.set(null);
        this._toast.warning(
          'El viaje ha sido cancelado, no realices el envío.',
          'Trayecto cancelado'
        );
        return;
      }

      if (!permitido || !coste) {
        this.modalAbierto.set(false);
        this.campoCopiado.set(null);
        this.avisoCambioImporte.set(null);
        return;
      }

      const nuevoImporte = coste.costePorPlaza;
      const anterior = this._ultimoImporteObservado;
      if (anterior !== null && Math.abs(nuevoImporte - anterior) >= 0.005) {
        this.avisoCambioImporte.set(
          nuevoImporte < anterior
            ? 'Importe actualizado al unirse un compañero'
            : 'Importe actualizado al liberarse una plaza'
        );
      }
      this._ultimoImporteObservado = nuevoImporte;
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.modalAbierto()) {
      this.cerrarModal();
    }
  }

  async abrirPagoBizum(): Promise<void> {
    if (!this.mostrarBloqueBizum() || !this.tieneTelefonoBizum()) {
      return;
    }

    const copiado = await copyTextToClipboard(this.telefonoLimpio());
    if (!this.mostrarBloqueBizum() || this._destroyRef.destroyed) {
      return;
    }
    this.telefonoCopiadoInicial.set(copiado);
    this.campoCopiado.set(null);
    this.avisoCambioImporte.set(null);
    this._ultimoImporteObservado = this.estimacionCoste()?.costePorPlaza ?? null;
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.campoCopiado.set(null);
    this.avisoCambioImporte.set(null);
  }

  async copiarCampo(campo: Exclude<CampoCopiadoBizum, null>): Promise<void> {
    const mapaValores: Record<Exclude<CampoCopiadoBizum, null>, string> = {
      telefono: this.telefonoLimpio(),
      importe: this.importeCopia(),
      concepto: this.conceptoCorto(),
    };

    const ok = await copyTextToClipboard(mapaValores[campo]);
    if (!ok) {
      this._toast.warning('No se pudo copiar automáticamente. Cópialo manualmente.', 'Portapapeles');
      return;
    }

    if (campo === 'telefono') {
      this.telefonoCopiadoInicial.set(true);
    }

    this.campoCopiado.set(campo);
    if (this._copyFeedbackTimer) {
      clearTimeout(this._copyFeedbackTimer);
    }
    this._copyFeedbackTimer = setTimeout(() => {
      this._copyFeedbackTimer = null;
      this.campoCopiado.set(null);
    }, 2000);
  }
}
